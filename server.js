import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs/promises';
import { mkdirSync } from 'fs';
import multer from 'multer';
import * as xlsx from 'xlsx';
import { setupRegistroClientes } from './src/routes/registroClientesLogic.js';
import { setupPreciosEstrategicos } from './src/routes/catalogosPreciosEstrategicosLogic.js';
import { setupPrestamosRoutes } from './src/routes/prestamosLogic.js';
import { setupRepositorioRoutes } from './src/routes/repositorioLogic.js';
import { setupRhAsistencias } from './src/routes/rhAsistenciasLogic.js';
import { setupVacacionesRoutes } from './src/routes/vacacionesLogic.js';
import { setupAlexRoutes } from './src/routes/alexLogic.js';
import { setupHanaRoutes } from './src/routes/hanaLogic.js';
import { setupReportesRoutes } from './src/routes/reportesLogic.js';

dotenv.config();

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'test',
    port: Number(process.env.DB_PORT) || 3306
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// set up multer for catalog upload
const uploadCatalogo = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = join(__dirname, 'uploads');
            try {
                mkdirSync(dir, { recursive: true });
            } catch (err) { }
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const ext = file.originalname.split('.').pop();
            cb(null, `catalogo_actual.${ext}`);
        }
    })
});

// Create a connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
app.get('/api/health', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        res.json({ status: 'connected', message: 'Database connection successful' });
    } catch (error) {
        console.error('Database connection failed:', error);
        res.status(500).json({ status: 'error', message: 'Database connection failed', error: error.message });
    }
});

app.get('/api/vendedores', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT id, nombre, tipo FROM usuarios WHERE tipo IN ('asesor', 'vendedor')");
        res.json(rows);
    } catch (error) {
        console.error('Error fetching vendors:', error);
        res.status(500).json({ error: 'Failed to fetch vendors' });
    }
});

app.get('/api/clientes', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT c.*, u.nombre as vendedor_nombre FROM clientes c LEFT JOIN usuarios u ON c.vendedor_asignado = u.id');
        const formatted = rows.map(r => ({
            id: r.id,
            nombre: r.nombre || r.razon_social || 'Sin nombre',
            vendedor_asignado: r.vendedor_asignado,
            vendedor_nombre: r.vendedor_nombre || 'Sin Asignar',
            actualizado_en: r.actualizado_en
        }));
        res.json(formatted);
    } catch (error) {
        console.error('Error fetching clients:', error);
        res.status(500).json({ error: 'Failed to fetch clients' });
    }
});

app.put('/api/clientes/:id/vendedor', async (req, res) => {
    const { id } = req.params;
    const { vendedor_id } = req.body;
    try {
        // If vendedor_id is empty/null, we let it be NULL
        const val = vendedor_id ? vendedor_id : null;
        await pool.query("UPDATE clientes SET vendedor_asignado = ? WHERE id = ?", [val, id]);
        res.json({ success: true, message: 'Vendedor asignado' });
    } catch (error) {
        console.error('Error assigning vendor:', error);
        res.status(500).json({ error: 'Failed to assign vendor' });
    }
});

app.post('/api/clientes', async (req, res) => {
    try {
        const { nombre, tipo_persona, rfc, telefono, gerente_correo, vendedor_asignado } = req.body;

        const query = `
            INSERT INTO clientes (nombre, tipo_persona, rfc, telefono, gerente_correo, vendedor_asignado) 
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const values = [
            nombre || null,
            tipo_persona || null,
            rfc || null,
            telefono || null,
            gerente_correo || null,
            vendedor_asignado || null
        ];

        const [result] = await pool.query(query, values);
        res.status(201).json({ success: true, id: result.insertId, message: 'Cliente guardado' });
    } catch (error) {
        console.error('Error creating client:', error);
        res.status(500).json({ error: 'Failed to create client' });
    }
});

// --- BITACORA TAREAS ENDPOINTS ---

app.get('/api/bitacora', async (req, res) => {
    try {
        const { responsable, estatus, prioridad } = req.query;
        let query = 'SELECT * FROM bitacora_tareas WHERE 1=1';
        const queryParams = [];

        if (responsable) {
            query += ' AND responsable LIKE ?';
            queryParams.push(`%${responsable}%`);
        }
        if (estatus) {
            query += ' AND estatus = ?';
            queryParams.push(estatus);
        }
        if (prioridad) {
            query += ' AND prioridad = ?';
            queryParams.push(prioridad);
        }

        query += ' ORDER BY created_at DESC';

        const [rows] = await pool.query(query, queryParams);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching bitacora:', error);
        res.status(500).json({ error: 'Failed to fetch bitacora logs' });
    }
});

app.post('/api/bitacora', async (req, res) => {
    try {
        const { actividad, responsable, fecha_inicio, fecha_termino, estatus, prioridad, observaciones, id_usuario } = req.body;

        const query = `
            INSERT INTO bitacora_tareas 
            (actividad, responsable, fecha_inicio, fecha_termino, estatus, prioridad, observaciones, id_usuario) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            actividad,
            responsable,
            fecha_inicio || null,
            fecha_termino || null,
            estatus || 'en_progreso',
            prioridad || 'B',
            observaciones || null,
            id_usuario || null
        ];

        const [result] = await pool.query(query, values);
        res.status(201).json({ success: true, id: result.insertId, message: 'Tarea creada exitosamente' });
    } catch (error) {
        console.error('Error creating bitacora entry:', error);
        res.status(500).json({ error: 'Failed to create bitacora entry' });
    }
});

app.put('/api/bitacora/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { actividad, responsable, fecha_inicio, fecha_termino, estatus, prioridad, observaciones } = req.body;

        const query = `
            UPDATE bitacora_tareas 
            SET actividad = COALESCE(?, actividad),
                responsable = COALESCE(?, responsable),
                fecha_inicio = ?,
                fecha_termino = ?,
                estatus = COALESCE(?, estatus),
                prioridad = COALESCE(?, prioridad),
                observaciones = ?
            WHERE id = ?
        `;

        const values = [
            actividad,
            responsable,
            fecha_inicio || null,
            fecha_termino || null,
            estatus,
            prioridad,
            observaciones || null,
            id
        ];

        const [result] = await pool.query(query, values);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Tarea no encontrada' });
        }
        res.json({ success: true, message: 'Tarea actualizada exitosamente' });
    } catch (error) {
        console.error('Error updating bitacora entry:', error);
        res.status(500).json({ error: 'Failed to update bitacora entry' });
    }
});

app.delete('/api/bitacora/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM bitacora_tareas WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Tarea no encontrada' });
        }
        res.json({ success: true, message: 'Tarea eliminada exitosamente' });
    } catch (error) {
        console.error('Error deleting bitacora entry:', error);
        res.status(500).json({ error: 'Failed to delete bitacora entry' });
    }
});


// --- CANCELACIONES ENDPOINTS ---

// 1. Obtener listado
app.get('/api/cancelaciones', async (req, res) => {
    try {
        const { user_id, is_manager } = req.query;

        let query = 'SELECT c.*, u.nombre as solicitante_nombre FROM cn_solicitudes c LEFT JOIN usuarios u ON c.solicitante_user_id = u.id WHERE 1=1';
        const queryParams = [];

        // Si no es manager, filtrar solo por su user_id
        if (is_manager !== 'true' && user_id) {
            query += ' AND c.solicitante_user_id = ?';
            queryParams.push(user_id);
        }

        query += ' ORDER BY c.creado_en DESC LIMIT 500';

        const [rows] = await pool.query(query, queryParams);
        res.json(rows);
    } catch (error) {
        console.error('Error fetching cancelaciones:', error);
        res.status(500).json({ error: 'Failed to fetch cancelaciones' });
    }
});

// 2. Obtener detalle individual
app.get('/api/cancelaciones/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(`
            SELECT c.*, u.nombre as solicitante_nombre 
            FROM cn_solicitudes c 
            LEFT JOIN usuarios u ON c.solicitante_user_id = u.id 
            WHERE c.id = ?
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Solicitud no encontrada' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error('Error fetching cancelacion detalle:', error);
        res.status(500).json({ error: 'Failed to fetch cancelacion detalle' });
    }
});

// 3. Crear solicitud
app.post('/api/cancelaciones', async (req, res) => {
    try {
        const data = req.body;

        // Generar prefijo de Folio dinámico (último ID)
        const [lastIdResult] = await pool.query('SELECT id FROM cn_solicitudes ORDER BY id DESC LIMIT 1');
        const nextNumber = lastIdResult.length > 0 ? lastIdResult[0].id + 1 : 1;
        const folio = `CN-${String(nextNumber).padStart(5, '0')}`;

        const query = `
            INSERT INTO cn_solicitudes (
                folio, fecha_solicitud, tipo_solicitud, sistema, 
                numero_factura, pedido, cotizacion, nombre_cliente, 
                devolucion_tipo, cargo_cliente, cargo_asesor, 
                causas_json, causa_otro, obs_asesor, solicitante_user_id, estatus
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAPTURADA')
        `;

        const values = [
            folio, data.fecha_solicitud, data.tipo_solicitud, data.sistema,
            data.numero_factura || null, data.pedido || null, data.cotizacion || null, data.nombre_cliente || null,
            data.devolucion_tipo || null, data.cargo_cliente ? 1 : 0, data.cargo_asesor ? 1 : 0,
            JSON.stringify(data.causas_json || []), data.causa_otro || null, data.obs_asesor || null,
            data.solicitante_user_id
        ];

        const [result] = await pool.query(query, values);
        res.status(201).json({ success: true, id: result.insertId, folio, message: 'Solicitud creada con éxito' });
    } catch (error) {
        console.error('Error creating solicitud:', error);
        res.status(500).json({ error: 'Failed to create solicitud' });
    }
});

// 4. Cambiar estatus rápido
app.put('/api/cancelaciones/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { estatus } = req.body;

        await pool.query('UPDATE cn_solicitudes SET estatus = ? WHERE id = ?', [estatus, id]);
        res.json({ success: true, message: 'Estatus actualizado' });
    } catch (error) {
        console.error('Error actualizando estatus:', error);
        res.status(500).json({ error: 'Error actualizando estatus' });
    }
});

// 5. Conseguir Autorizadores VIP
app.get('/api/cancelaciones/catalogos/autorizadores', async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT id, nombre, rol FROM usuarios WHERE rol IN ('admin', 'gerencia', 'finanzas', 'coordinador') AND estatus = 'activo'");
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to load autorizadores' });
    }
});

// 6. Buscar Empleados
app.get('/api/cancelaciones/catalogos/empleados', async (req, res) => {
    try {
        const { q } = req.query;
        let query = "SELECT id, nombre, rol FROM usuarios WHERE estatus = 'activo'";
        const params = [];

        if (q) {
            query += " AND nombre LIKE ?";
            params.push(`%${q}%`);
        }
        query += " LIMIT 25";

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Failed to search empleados' });
    }
});

// Helper para guardar Base64 y retornar path físico
async function saveSignature(base64Data, prefixStr) {
    if (!base64Data) return null;
    try {
        // Remover el data:image/png;base64,
        const base64Image = base64Data.replace(/^data:image\/png;base64,/, "");
        const fileName = `${prefixStr}_${Date.now()}.png`;
        const filePath = `${__dirname}/uploads/cancelaciones_firmas/${fileName}`;

        await fs.writeFile(filePath, base64Image, 'base64');
        return `/uploads/cancelaciones_firmas/${fileName}`;
    } catch (e) {
        console.error("Error guardando firma base64:", e);
        return null; // Don't crash query if image fails
    }
}

// 7. Firmar como solicitante
app.post('/api/cancelaciones/:id/firmar-solicitante', async (req, res) => {
    try {
        const { id } = req.params;
        const { firmaBase64 } = req.body;

        const firmaPath = await saveSignature(firmaBase64, `solic_${id}`);
        if (!firmaPath) return res.status(400).json({ error: 'No se pudo guardar la firma' });

        await pool.query(`
            UPDATE cn_solicitudes 
            SET solicitante_firma_path = ?, solicitante_firma_at = NOW(), estatus = 'ENVIADA' 
            WHERE id = ?
        `, [firmaPath, id]);

        res.json({ success: true, message: 'Firma guardada. Solicitud enviada.' });
    } catch (error) {
        console.error('Error firmando solicitante:', error);
        res.status(500).json({ error: 'Error al firmar solicitud' });
    }
});

// 8. Firmar como autorizador (Manager Snapshot)
app.post('/api/cancelaciones/:id/firmar-autorizacion', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            firmaBase64, estatus_final, obs_autorizador,
            autorizador_id, autorizador_nombre, autorizador_email, autorizador_rol
        } = req.body;

        const firmaPath = await saveSignature(firmaBase64, `auth_${id}`);
        if (!firmaPath) return res.status(400).json({ error: 'No se pudo guardar la firma' });

        // Simular un "document_hash" genérico por seguridad (ej MD5 timestamp + id)
        const hash = Buffer.from(`${id}-${Date.now()}-${autorizador_id}`).toString('base64');

        await pool.query(`
            UPDATE cn_solicitudes SET 
                autorizador_user_id = ?, 
                autorizado_por_user_id = ?,
                autorizador_nombre_snapshot = ?, 
                autorizador_email_snapshot = ?, 
                autorizador_rol_snapshot = ?, 
                autorizador_firma_path = ?, 
                firma_autorizador_path = ?,
                autorizador_firma_at = NOW(), 
                autorizado_en = NOW(),
                obs_autorizador = ?,
                estatus = ?,
                document_hash = ?
            WHERE id = ?
        `, [
            autorizador_id, autorizador_id, autorizador_nombre, autorizador_email, autorizador_rol,
            firmaPath, firmaPath, obs_autorizador, estatus_final, hash, id
        ]);

        res.json({ success: true, message: `Solicitud ${estatus_final} con éxito.` });
    } catch (error) {
        console.error('Error en proceso de autorizacion:', error);
        res.status(500).json({ error: 'Error al procesar la autorización.' });
    }
});

// --- CATALOGO PRECIOS ENDPOINT ---
app.post('/api/catalogos/precios/upload', uploadCatalogo.single('file'), async (req, res) => {
    try {
        const { user_rol, user_id } = req.body;
        // Verify permissions
        if (user_rol !== 'manager' && user_rol !== 'admin' && user_rol !== 'finanzas') {
            return res.status(403).json({ error: 'No tienes permisos para realizar esta acción.' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No se subió ningún archivo.' });
        }

        const filePath = req.file.path;

        // Cargar archivo
        const workbook = xlsx.readFile(filePath);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convertir a JSON saltando el encabezado (array of arrays result)
        const rows = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

        if (rows.length <= 1) {
            return res.status(400).json({ error: 'El archivo está vacío o solo contiene encabezados.' });
        }

        // Vaciar catálogo anterior
        await pool.query('TRUNCATE TABLE precios_catalogo');

        // Ignorar encabezado (indice 0)
        let totalInsertados = 0;

        const values = [];
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.length === 0 || !row[0]) continue; // ignorar filas vacias o con codigo nulo

            const codigo = String(row[0] || '').trim();
            const descripcion = String(row[1] || '').trim();
            const precioLista = parseFloat(row[2]) || 0;
            const precioEstrategico = parseFloat(row[3]) || 0;
            const moneda = String(row[4] || '').trim();
            const marca = String(row[5] || '').trim();

            values.push([codigo, descripcion, precioLista, precioEstrategico, moneda, marca]);
        }

        // Insert batched
        if (values.length > 0) {
            const chunkSize = 1000;
            for (let i = 0; i < values.length; i += chunkSize) {
                const chunk = values.slice(i, i + chunkSize);
                await pool.query(
                    'INSERT INTO precios_catalogo (codigo, descripcion, precio_lista, precio_estrategico, moneda, marca) VALUES ?',
                    [chunk]
                );
                totalInsertados += chunk.length;
            }
        }

        // Guardado Histórico y Bóveda
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const hh = String(now.getHours()).padStart(2, '0');
        const min = String(now.getMinutes()).padStart(2, '0');
        const ss = String(now.getSeconds()).padStart(2, '0');
        const timeStamp = `${yyyy}${mm}${dd}_${hh}${min}${ss}`;

        const originalName = req.file.originalname;
        const historicoName = `${timeStamp}_${originalName.replace(/\s+/g, '_')}`;

        const historicoDir = path.join(process.cwd(), 'uploads', 'historico_precios');
        const vigenteDir = path.join(process.cwd(), 'uploads', 'vigente');

        // Ensure directories exist
        try { mkdirSync(historicoDir, { recursive: true }); } catch (e) { }
        try { mkdirSync(vigenteDir, { recursive: true }); } catch (e) { }

        const historicoPath = path.join(historicoDir, historicoName);
        const vigentePath = path.join(vigenteDir, 'catalogo_actual' + path.extname(originalName));

        // Mover a historico (Renombrar desde temp upload)
        await fs.rename(filePath, historicoPath);

        // Crear la copia vigente
        await fs.copyFile(historicoPath, vigentePath);

        // Actualizar Base de Datos para histórico
        // Apagar todos los anteriores
        await pool.query('UPDATE catalogos_precios SET activo = 0');

        // Insertar el nuevo
        let subidoPor = null;
        if (user_id && !isNaN(parseInt(user_id))) {
            subidoPor = parseInt(user_id);
        }

        await pool.query(
            'INSERT INTO catalogos_precios (nombre_archivo, ruta_archivo, subido_por, activo) VALUES (?, ?, ?, 1)',
            [historicoName, `/uploads/historico_precios/${historicoName}`, subidoPor]
        );

        res.json({ success: true, message: `Catálogo actualizado correctamente. Se insertaron ${totalInsertados} registros.` });
    } catch (error) {
        console.error('Error al procesar el catálogo:', error);
        if (req.file && req.file.path) {
            // Cleanup on error if still exists
            await fs.unlink(req.file.path).catch(() => { });
        }
        res.status(500).json({ error: 'Error interno al procesar el catálogo.' });
    }
});

// Serve uploads folder static
app.use('/uploads', express.static(__dirname + '/uploads'));

// Initialize external routes
setupRegistroClientes(app, pool);
setupPreciosEstrategicos(app, pool);
setupPrestamosRoutes(app, pool);
setupRepositorioRoutes(app, pool);
setupRhAsistencias(app, pool);
setupVacacionesRoutes(app, pool);
setupAlexRoutes(app);
setupHanaRoutes(app);
setupReportesRoutes(app);

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
