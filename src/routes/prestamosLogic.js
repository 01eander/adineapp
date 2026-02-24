import fs from 'fs/promises';
import { mkdirSync } from 'fs';
import path from 'path';
import multer from 'multer';

// Configurar multer para las fotos de los items
const uploadPrestamoItem = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = path.join(process.cwd(), 'uploads', 'prestamos_material');
            try {
                mkdirSync(dir, { recursive: true });
            } catch (err) { }
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const ext = file.originalname.split('.').pop();
            cb(null, `item_${Date.now()}_${Math.floor(Math.random() * 1000)}.${ext}`);
        }
    }),
    fileFilter: (req, file, cb) => {
        // Aceptar imagenes y PDFs
        if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
            cb(null, true);
        } else {
            cb(new Error("Solo se permiten imágenes (PNG, JPG, WebP) o PDFs."));
        }
    },
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    }
});

export const setupPrestamosRoutes = (app, pool) => {

    // Helper: Validar Rol
    const checkRole = (res, userRol, allowedRoles) => {
        if (!allowedRoles.includes(userRol)) {
            res.status(403).json({ error: 'No autorizado. Se requiere un nivel de acceso superior.' });
            return false;
        }
        return true;
    };

    // GET /api/prestamos - Listar todos
    app.get('/api/prestamos', async (req, res) => {
        try {
            const { user_rol, user_id } = req.query;
            let query = `
                SELECT id, padre_clave, padre_desc, cliente, asesor_nombre, 
                       DATE_FORMAT(fecha_prestamo, '%Y-%m-%d') as fecha_prestamo, 
                       DATE_FORMAT(fecha_retorno_prevista, '%Y-%m-%d') as fecha_retorno_prevista, 
                       DATE_FORMAT(fecha_retorno_real, '%Y-%m-%d') as fecha_retorno_real, 
                       estatus 
                FROM prestamos_material
            `;
            const params = [];

            // Regla de negocio: Si es Asesor o Normal, solo ve los suyos.
            if (user_rol === 'normal' || user_rol === 'asesor') {
                if (!user_id) return res.status(400).json({ error: 'ID de usuario requerido para este rol.' });
                query += ` WHERE asesor_id = ?`;
                params.push(user_id);
            }

            query += ` ORDER BY created_at DESC`;

            const [rows] = await pool.query(query, params);
            res.json(rows);
        } catch (error) {
            console.error('Error fetching prestamos:', error);
            res.status(500).json({ error: 'Error al obtener la lista de préstamos.' });
        }
    });

    // GET /api/prestamos/:id - Detalle de uno
    app.get('/api/prestamos/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { user_rol, user_id } = req.query;

            // Header
            const [prestamoRows] = await pool.query(
                `SELECT *, 
                 DATE_FORMAT(fecha_prestamo, '%Y-%m-%d') as fecha_prestamo,
                 DATE_FORMAT(fecha_retorno_prevista, '%Y-%m-%d') as fecha_retorno_prevista,
                 DATE_FORMAT(fecha_retorno_real, '%Y-%m-%d') as fecha_retorno_real 
                 FROM prestamos_material WHERE id = ?`,
                [id]
            );

            if (prestamoRows.length === 0) {
                return res.status(404).json({ error: 'Préstamo no encontrado.' });
            }

            const prestamo = prestamoRows[0];

            // Validar acceso si es asesor
            if ((user_rol === 'normal' || user_rol === 'asesor') && parseInt(prestamo.asesor_id) !== parseInt(user_id)) {
                return res.status(403).json({ error: 'No tienes permiso para ver este préstamo que le pertenece a otro asesor.' });
            }

            // Items
            const [itemsRows] = await pool.query(`SELECT * FROM prestamos_material_items WHERE prestamo_id = ?`, [id]);

            res.json({
                ...prestamo,
                items: itemsRows
            });

        } catch (error) {
            console.error('Error fetching prestamo detalle:', error);
            res.status(500).json({ error: 'Error al obtener el detalle del préstamo.' });
        }
    });

    // POST /api/prestamos - Nuevo
    app.post('/api/prestamos', uploadPrestamoItem.any(), async (req, res) => {
        let connection;
        try {
            const body = req.body;

            if (!checkRole(res, body.user_rol, ['manager', 'admin', 'coordinador'])) return;

            // Parse items list that came as JSON string in FormData
            const items = JSON.parse(body.items || '[]');

            connection = await pool.getConnection();
            await connection.beginTransaction();

            // Insertar Cabecera
            const [resultHeader] = await connection.query(
                `INSERT INTO prestamos_material 
                (padre_clave, padre_desc, cliente, asesor_id, asesor_nombre, fecha_prestamo, fecha_retorno_prevista, estatus, observaciones, creado_por) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    body.padre_clave || '',
                    body.padre_desc || '',
                    body.cliente,
                    body.asesor_id,
                    body.asesor_nombre,
                    body.fecha_prestamo,
                    body.fecha_retorno_prevista || null,
                    'Prestado', // Estatus inicial
                    body.observaciones || '',
                    body.creado_por || 'Sistema'
                ]
            );

            const prestamoId = resultHeader.insertId;

            // Map files to the items. Files are expected to have fieldnames like "foto_0", "foto_1"
            if (items.length > 0) {
                const valuesToInsert = [];
                for (let i = 0; i < items.length; i++) {
                    const item = items[i];

                    // Buscar si hay archivo subido para este index
                    const uploadedFile = req.files.find(f => f.fieldname === `foto_${i}`);
                    const fotoPath = uploadedFile ? `/uploads/prestamos_material/${uploadedFile.filename}` : null;

                    valuesToInsert.push([
                        prestamoId,
                        item.hijo_clave || '',
                        item.hijo_desc || '',
                        item.modelo || '',
                        item.cantidad || 1,
                        fotoPath,
                        item.observaciones || ''
                    ]);
                }

                await connection.query(
                    `INSERT INTO prestamos_material_items 
                    (prestamo_id, hijo_clave, hijo_desc, modelo, cantidad, fotografia, observaciones) 
                    VALUES ?`,
                    [valuesToInsert]
                );
            }

            await connection.commit();
            res.json({ success: true, message: 'Préstamo registrado correctamente.', id: prestamoId });

        } catch (error) {
            console.error('Error creando prestamo:', error);
            if (connection) await connection.rollback();

            // Borrar archivos si falló la DB
            if (req.files) {
                for (const file of req.files) {
                    await fs.unlink(file.path).catch(() => null);
                }
            }
            res.status(500).json({ error: error.message || 'Error interno al registrar el préstamo.' });
        } finally {
            if (connection) connection.release();
        }
    });

    // PUT /api/prestamos/:id - Actualizar (Ej. Retorno)
    app.put('/api/prestamos/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const body = req.body;

            if (!checkRole(res, body.user_rol, ['manager', 'admin', 'coordinador'])) return;

            const [result] = await pool.query(
                `UPDATE prestamos_material 
                 SET estatus = ?, fecha_retorno_real = ?, obs_retorno = ? 
                 WHERE id = ?`,
                [
                    body.estatus,
                    body.fecha_retorno_real || null,
                    body.obs_retorno || '',
                    id
                ]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({ error: 'Préstamo no encontrado.' });
            }

            res.json({ success: true, message: 'Préstamo actualizado exitosamente.' });
        } catch (error) {
            console.error('Error actualizando prestamo:', error);
            res.status(500).json({ error: 'Error al actualizar el préstamo.' });
        }
    });

    // DELETE /api/prestamos/:id
    app.delete('/api/prestamos/:id', async (req, res) => {
        let connection;
        try {
            const { id } = req.params;
            const { user_rol } = req.body; // via DELETE body (opcional, puede ir en auth header en prod)

            if (!checkRole(res, user_rol, ['manager', 'admin'])) return; // Mas estricto para borrar

            connection = await pool.getConnection();
            await connection.beginTransaction();

            // Buscar fotos antes de borrar para limpiar el HD
            const [items] = await connection.query(`SELECT fotografia FROM prestamos_material_items WHERE prestamo_id = ?`, [id]);

            await connection.query(`DELETE FROM prestamos_material_items WHERE prestamo_id = ?`, [id]);
            const [result] = await connection.query(`DELETE FROM prestamos_material WHERE id = ?`, [id]);

            if (result.affectedRows === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Préstamo no encontrado.' });
            }

            await connection.commit();

            // Limpieza fisica
            for (const item of items) {
                if (item.fotografia) {
                    const filePath = path.join(process.cwd(), item.fotografia);
                    await fs.unlink(filePath).catch(() => null);
                }
            }

            res.json({ success: true, message: 'Préstamo y sus artículos eliminados físicamente.' });

        } catch (error) {
            console.error('Error borrando prestamo:', error);
            if (connection) await connection.rollback();
            res.status(500).json({ error: 'Error al eliminar el préstamo.' });
        } finally {
            if (connection) connection.release();
        }
    });

};
