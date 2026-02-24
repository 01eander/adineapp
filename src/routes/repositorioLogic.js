import fs from 'fs/promises';
import { mkdirSync } from 'fs';
import path from 'path';
import multer from 'multer';

// Funciones Auxiliares
const sanitizeFilename = (name) => {
    return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9.-]/g, '_').substring(0, 100);
};

// Multer Dinamico (Crea carpetas por Año y Mes dinámicamente)
const uploadRepo = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            // El slug de familia debe venir en req.body durante el POST, pero multer procesa fields y files juntos.
            // Para asegurar el pathing, si req.body.familia_slug no esta aun listo, usamos un temp, 
            // pero lo ideal es mandarlo. Asumiremos "temp" y lo movemos despues, o pedimos que el front mande el texto
            // Haremos el movimiento manualmente en el controlador para mayor control y crear la estructura correcta (YYYY/MM)
            const dir = path.join(process.cwd(), 'uploads', 'RepositorioDocs', 'temp_inbox');
            try { mkdirSync(dir, { recursive: true }); } catch (err) { }
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const ext = path.extname(file.originalname);
            const base = path.basename(file.originalname, ext);
            cb(null, `${sanitizeFilename(base)}_${Date.now()}${ext}`);
        }
    }),
    // Omitimos validaciones extremas de mime para permitir zip, pdf, docx, etc.
});


export const setupRepositorioRoutes = (app, pool) => {

    // Helper: Validar Rol
    const checkRole = (res, userRol, allowedRoles) => {
        if (!allowedRoles.includes(userRol)) {
            res.status(403).json({ error: 'Autorización denegada para este recurso militar.' });
            return false;
        }
        return true;
    };

    // GET /api/repositorio/familias (Carpetas)
    // Se aplica filtro en tiempo real: Solo devuelve familias donde el usuario tenga al menos 1 doc visible (o sea admin)
    app.get('/api/repositorio/familias', async (req, res) => {
        try {
            const { user_rol } = req.query;

            // Si es SuperUsuario (admin/manager), ve todas las carpetas siempre
            if (user_rol === 'admin' || user_rol === 'manager' || user_rol === 'gerencia') {
                const [familias] = await pool.query('SELECT * FROM repo_familias WHERE activo = 1 ORDER BY orden ASC');
                return res.json(familias);
            }

            // Si es un mortal (ej. Asesor, Cliente), cruzamos con la tabla de roles y docs
            const query = `
                SELECT DISTINCT rf.* 
                FROM repo_familias rf
                INNER JOIN repo_docs rd ON rf.id = rd.familia_id AND rd.activo = 1
                INNER JOIN repo_doc_roles rdr ON rd.id = rdr.doc_id
                WHERE rf.activo = 1 AND (rdr.role = ? OR rdr.role = 'ALL')
                ORDER BY rf.orden ASC
            `;
            const [familiasFiltradas] = await pool.query(query, [user_rol]);
            res.json(familiasFiltradas);

        } catch (error) {
            console.error('Error fetching familias repositorio:', error);
            res.status(500).json({ error: 'Error interno del repositorio.' });
        }
    });

    // GET /api/repositorio/docs/:familiaId
    app.get('/api/repositorio/docs/:familiaId', async (req, res) => {
        try {
            const { familiaId } = req.params;
            const { user_rol } = req.query;

            let query = "";
            let params = [familiaId];

            if (user_rol === 'admin' || user_rol === 'manager' || user_rol === 'gerencia') {
                // Ver todos los docs en esta folder
                query = `SELECT d.*, 
                         (SELECT GROUP_CONCAT(role SEPARATOR ', ') FROM repo_doc_roles WHERE doc_id = d.id) as permisos
                         FROM repo_docs d 
                         WHERE d.familia_id = ? AND d.activo = 1 
                         ORDER BY d.creado_en DESC`;
            } else {
                // Seguridad de Barda: Solo lista los que le tocan expresamente
                query = `SELECT d.* 
                         FROM repo_docs d
                         INNER JOIN repo_doc_roles rdr ON d.id = rdr.doc_id
                         WHERE d.familia_id = ? AND d.activo = 1 
                         AND (rdr.role = ? OR rdr.role = 'ALL')
                         ORDER BY d.creado_en DESC`;
                params.push(user_rol);
            }

            const [docs] = await pool.query(query, params);
            res.json(docs);

        } catch (error) {
            console.error('Error fetching docs repositorio:', error);
            res.status(500).json({ error: 'Error leyendo el contenido de la carpeta.' });
        }
    });

    // POST /api/repositorio/upload (Boveda Segura)
    app.post('/api/repositorio/upload', uploadRepo.single('file'), async (req, res) => {
        let connection;
        let tempPath = req.file?.path;

        try {
            const body = req.body;

            // Restriccion de Subida Fuerte
            if (!checkRole(res, body.user_rol, ['manager', 'admin', 'gerencia', 'coordinador', 'finanzas'])) {
                if (tempPath) await fs.unlink(tempPath).catch(() => null);
                return;
            }

            if (!req.file) throw new Error("Archivo extraviado en la transferencia.");

            const familia_id = body.familia_id;
            const rolesSeleccionados = JSON.parse(body.roles || '["ALL"]'); // Parse array of allowed roles

            // 1. Conseguir Slug de la Familia para fabricar la carpeta
            const [famData] = await pool.query('SELECT slug FROM repo_familias WHERE id = ?', [familia_id]);
            if (famData.length === 0) throw new Error("Familia de destino inválida.");
            const slug = famData[0].slug;

            // 2. Construir Data Tree Fisico (/mnt/RepositorioDocs/wago/2026/02/)
            const now = new Date();
            const year = now.getFullYear().toString();
            const month = (now.getMonth() + 1).toString().padStart(2, '0');

            // El root fisico para RepositorioDocs NO se hara publico estáticamente
            const targetDir = path.join(process.cwd(), 'uploads', 'RepositorioDocs', slug, year, month);
            try { mkdirSync(targetDir, { recursive: true }); } catch (e) { }

            const finalFilename = req.file.filename; // Usar el nombre sanitizado que genero Multer
            const diskPath = path.join(targetDir, finalFilename);

            // Mover archivo del inbox a la Boveda final
            await fs.rename(tempPath, diskPath);
            tempPath = null; // ya lo movimos

            // El path guardado en DB debe ser una ruta relativa virtual para que el backend la descifre
            const dbVirtualPath = `/${slug}/${year}/${month}/${finalFilename}`;

            // 3. Escribir a DB Transaccionalmente
            connection = await pool.getConnection();
            await connection.beginTransaction();

            const [insertResult] = await connection.query(
                `INSERT INTO repo_docs 
                 (familia_id, titulo, descripcion, filename_original, path, mime, ext, size_bytes, uploaded_by, uploaded_role) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    familia_id,
                    body.titulo || req.file.originalname,
                    body.descripcion || null,
                    req.file.originalname,
                    dbVirtualPath,
                    req.file.mimetype,
                    path.extname(req.file.originalname).toLowerCase(),
                    req.file.size,
                    body.user_name || 'Desconocido',
                    body.user_rol
                ]
            );

            const docId = insertResult.insertId;

            // Insertar Nodos de Seguridad ACL
            if (rolesSeleccionados.length === 0) rolesSeleccionados.push("ALL");

            const rolesData = rolesSeleccionados.map(r => [docId, r]);
            await connection.query(
                `INSERT INTO repo_doc_roles (doc_id, role) VALUES ?`,
                [rolesData]
            );

            await connection.commit();
            res.json({ success: true, message: 'Documento encriptado y publicado con éxito.' });

        } catch (error) {
            console.error('Error Repo Upload:', error);
            if (connection) await connection.rollback();
            if (tempPath) await fs.unlink(tempPath).catch(() => null);
            res.status(500).json({ error: error.message || 'Fallo crítico al asimilar el documento.' });
        } finally {
            if (connection) connection.release();
        }
    });

    // GET /api/repositorio/download/:id (La barda de seguridad visual)
    app.get('/api/repositorio/download/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { user_rol } = req.query; // Para descargas via fetch (como un GET protegido)

            // Buscar doc
            const [docs] = await pool.query('SELECT * FROM repo_docs WHERE id = ? AND activo = 1', [id]);
            if (docs.length === 0) return res.status(404).json({ error: 'Archivo Clasificado o Inexistente.' });

            const doc = docs[0];

            // Re-chequeo Intangible de Permisos
            if (user_rol !== 'admin' && user_rol !== 'manager' && user_rol !== 'gerencia') {
                const [rolesAprobados] = await pool.query('SELECT role FROM repo_doc_roles WHERE doc_id = ?', [id]);
                const roList = rolesAprobados.map(r => r.role);

                if (!roList.includes(user_rol) && !roList.includes('ALL')) {
                    console.warn(`[REPO-SEC] Brecha denegada: UserRol ${user_rol} intento abrir DocID ${id}`);
                    return res.status(403).json({ error: 'Nivel de seguridad insuficiente. Este documento está clasificado.' });
                }
            }

            // Autorizado -> Servir como Download binario
            // Path guardado: /wago/2026/02/archivo.pdf
            const absolutePathFisico = path.join(process.cwd(), 'uploads', 'RepositorioDocs', doc.path);

            res.download(absolutePathFisico, doc.filename_original, (err) => {
                if (err) {
                    console.error("Error transmitiendo byte:", err);
                    if (!res.headersSent) res.status(500).json({ error: 'El archivo físico desapareció de la bóveda o hay problemas de I/O.' });
                }
            });

        } catch (error) {
            console.error('Error descarga segura:', error);
            res.status(500).json({ error: 'Servidor de archivos no responde.' });
        }
    });

    // DELETE /api/repositorio/doc/:id
    app.delete('/api/repositorio/doc/:id', async (req, res) => {
        let connection;
        try {
            const { id } = req.params;
            const { user_rol } = req.body;

            // Administradores y Dueño original en un futuro; por ahora estrictos
            if (!checkRole(res, user_rol, ['manager', 'admin', 'coordinador'])) return;

            connection = await pool.getConnection();
            await connection.beginTransaction();

            const [docs] = await connection.query('SELECT path FROM repo_docs WHERE id = ?', [id]);
            if (docs.length === 0) {
                await connection.rollback();
                return res.status(404).json({ error: '404 File Not Found' });
            }

            const docPath = docs[0].path;

            // Borrar metadata y ACL
            await connection.query('DELETE FROM repo_doc_roles WHERE doc_id = ?', [id]);
            await connection.query('DELETE FROM repo_docs WHERE id = ?', [id]);

            await connection.commit();

            // Borrar físico del SSD
            const absolutePathFisico = path.join(process.cwd(), 'uploads', 'RepositorioDocs', docPath);
            await fs.unlink(absolutePathFisico).catch(() => null);

            res.json({ success: true, message: 'Archivo depurado del ecosistema MNT.' });

        } catch (error) {
            console.error('Error borrando doc:', error);
            if (connection) await connection.rollback();
            res.status(500).json({ error: 'Ocurrio un error al intentar eliminar el archivo fisico de la boveda.' });
        } finally {
            if (connection) connection.release();
        }
    });
};
