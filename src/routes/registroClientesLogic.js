import fs from 'fs/promises';
import { mkdirSync } from 'fs';
import path from 'path';
import multer from 'multer';
import archiver from 'archiver';
import nodemailer from 'nodemailer';

// Middleware para subir multiples archivos de diferentes campos y limitar el tamano a 5MB
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Obtenemos o generamos RFC y Nombre para la carpeta
        const rfc = String(req.body.rfc || 'SIN_RFC').toUpperCase();
        const nombre = String(req.body.nombre || 'SIN_NOMBRE').replace(/[^a-z0-9]/gi, '_');

        // __dirname no disponible en ES modules si no es en el index, se le pasara o usaremos process.cwd()
        const dir = path.join(process.cwd(), 'uploads', 'ArchivosClientes', `${rfc}_${nombre}`);
        try {
            mkdirSync(dir, { recursive: true });
        } catch (err) { }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        // Agregar sufijo a cada archivo de nombre original y campo
        const ext = file.originalname.split('.').pop();
        cb(null, `${file.fieldname}_${Date.now()}.${ext}`);
    }
});

// Filtro para validar tipos
const fileFilter = (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowed.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Solo se permiten archivos PDF, JPG y PNG."));
    }
};

export const uploadCliente = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter
});

// Configurar nodemailer
const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    auth: {
        user: "user", // Sustituir por credenciales de entorno si hay
        pass: "pass"
    }
});

export const setupRegistroClientes = (app, pool) => {

    // Todos los posibles archivos
    const uploadMiddleware = uploadCliente.fields([
        { name: 'doc_constancia', maxCount: 1 },
        { name: 'doc_domicilio', maxCount: 1 },
        { name: 'doc_ine', maxCount: 1 },
        { name: 'doc_acta', maxCount: 1 },
        { name: 'doc_poder', maxCount: 1 },
        { name: 'opinion_sat', maxCount: 1 },
        { name: 'carta_buro', maxCount: 1 },
        { name: 'doc_estados_financieros', maxCount: 1 },
        { name: 'doc_domicilio_legal', maxCount: 1 },
        { name: 'fotos_establecimiento', maxCount: 10 }
    ]);

    app.post('/api/clientes/registro', uploadMiddleware, async (req, res) => {
        try {
            const data = req.body;
            const files = req.files || {};

            const rfc = data.rfc;
            if (!rfc) return res.status(400).json({ error: "El RFC es obligatorio." });

            const esAsesor = data.is_asesor === 'true'; // Bandera desde Front para saber quien registra

            // Evaluamos si el estatus es borrador o completo
            let estatus = 'borrador';
            const requeridosBasicos = ['rfc', 'nombre', 'domicilio'];
            const requeridosAsesor = ['limite_credito', 'dias_credito']; // Solo por ejemplo

            let esCompleto = requeridosBasicos.every(f => data[f] && data[f].trim() !== '');
            if (esAsesor) {
                esCompleto = esCompleto && requeridosAsesor.every(f => data[f] && data[f].trim() !== '');
            }

            // Archivos críticos
            if (!files['doc_constancia'] || !files['doc_domicilio']) {
                esCompleto = false;
            }

            if (esCompleto) estatus = 'completo';

            // Comprobar si existe
            const [existeRow] = await pool.query('SELECT id FROM clientes WHERE rfc = ?', [rfc]);
            const existe = existeRow.length > 0;
            let clienteId = null;

            // Extraer rutas de archivos subidos
            const qFile = (fieldName) => files[fieldName]?.[0]?.filename || null;
            const filesData = {
                doc_constancia: qFile('doc_constancia'),
                doc_domicilio: qFile('doc_domicilio'),
                doc_ine: qFile('doc_ine'),
                doc_acta: qFile('doc_acta'),
                doc_poder: qFile('doc_poder'),
                opinion_sat: qFile('opinion_sat'),
                carta_buro: qFile('carta_buro'),
                doc_estados_financieros: qFile('doc_estados_financieros'),
                doc_domicilio_legal: qFile('doc_domicilio_legal'),
                fotos_establecimiento: files['fotos_establecimiento'] ? JSON.stringify(files['fotos_establecimiento'].map(f => f.filename)) : null
            };

            const camposGenerales = [
                'nombre', 'tipo_persona', 'clasificacion', 'telefono', 'domicilio', 'colonia',
                'municipio', 'estado', 'giro_empresa', 'antiguedad_anios', 'empleados', 'regimen_fiscal',
                'metodo_pago', 'forma_pago', 'uso_cfdi'
            ];

            const camposAsesor = [
                'gerente_nombre', 'gerente_correo', 'gerente_telefono', 'contador_nombre', 'contador_correo',
                'contador_telefono', 'cp_nombre', 'cp_correo', 'cp_telefono', 'dias_revision', 'dias_pago',
                'correo_xml', 'politicas_pago', 'credito_solicitado', 'proyeccion_ventas', 'anio_proyeccion',
                'asesor_ventas', 'limite_credito', 'dias_credito', 'observaciones', 'observaciones_credito'
            ];

            let queryCampos = camposGenerales;
            if (esAsesor) {
                queryCampos = [...camposGenerales, ...camposAsesor];
            }

            const dbDocFields = Object.keys(filesData).filter(k => filesData[k] !== null);

            if (existe) {
                clienteId = existeRow[0].id;
                // Actualizar
                let updateParts = queryCampos.map(c => `\`${c}\` = ?`);
                let updateVals = queryCampos.map(c => data[c] || null);

                // Agregar estatus
                updateParts.push('`estatus` = ?');
                updateVals.push(estatus);

                // Agregar docs
                for (const df of dbDocFields) {
                    updateParts.push(`\`${df}\` = ?`);
                    updateVals.push(filesData[df]);
                }

                updateVals.push(clienteId);
                const q = `UPDATE clientes SET ${updateParts.join(', ')} WHERE id = ?`;
                await pool.query(q, updateVals);

            } else {
                // Insertar
                queryCampos.push('rfc', 'estatus');
                let insertVals = queryCampos.map(c => {
                    if (c === 'rfc') return rfc;
                    if (c === 'estatus') return estatus;
                    return data[c] || null;
                });

                for (const df of dbDocFields) {
                    queryCampos.push(df);
                    insertVals.push(filesData[df]);
                }

                const placeholders = queryCampos.map(() => '?').join(',');
                const q = `INSERT INTO clientes (\`${queryCampos.join('`, `')}\`) VALUES (${placeholders})`;
                const [result] = await pool.query(q, insertVals);
                clienteId = result.insertId;
            }

            // Para el asesor, guardamos las direcciones y marcas si vienen en JSON
            if (esAsesor && clienteId) {
                // Parse directions JSON string
                if (data.direcciones_entrega) {
                    try {
                        const dirs = JSON.parse(data.direcciones_entrega);
                        // Borramos anteriores (reemplazo total)
                        await pool.query('DELETE FROM direcciones_entrega WHERE id_cliente = ?', [clienteId]);
                        for (const d of dirs) {
                            await pool.query(
                                'INSERT INTO direcciones_entrega (id_cliente, calle, numero_ext, numero_int, colonia, municipio, estado, cp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                                [clienteId, d.calle, d.numero_ext, d.numero_int, d.colonia, d.municipio, d.estado, d.cp]
                            );
                        }
                    } catch (e) {
                        console.error("Error parsing directions", e);
                    }
                }
                if (data.marcas) {
                    try {
                        const mrks = JSON.parse(data.marcas);
                        // Borramos anteriores
                        await pool.query('DELETE FROM clientes_marcas WHERE id_cliente = ?', [clienteId]);
                        for (const m of mrks) {
                            await pool.query(
                                'INSERT INTO clientes_marcas (id_cliente, marca) VALUES (?, ?)',
                                [clienteId, m.marca]
                            );
                        }
                    } catch (e) {
                        console.error("Error parsing brands", e);
                    }
                }
            }

            // Notificación (Alerta a Finanzas/Ventas)
            if (estatus === 'completo') {
                try {
                    await transporter.sendMail({
                        from: '"Adine Sistema" <no-reply@adine.mx>',
                        to: "finanzas@adine.mx, admin@adine.mx",
                        subject: "Expediente Completo: " + data.nombre,
                        text: `El cliente con RFC ${rfc} (${data.nombre}) ha completado su solicitud y requiere ser atendido.`
                    });
                } catch (e) {
                    console.error("Error mandando email", e);
                }
            }

            res.json({ success: true, message: `Registro guardado exitosamente como ${estatus}.`, id: clienteId, estatus });

        } catch (error) {
            console.error('Error en registro cliente:', error);
            res.status(500).json({ error: error.message || 'Error interno al registrar cliente.' });
        }
    });

    // Endpoint for ZIP
    app.get('/api/clientes/:id/download-zip', async (req, res) => {
        try {
            const { id } = req.params;
            const [rows] = await pool.query('SELECT rfc, nombre FROM clientes WHERE id = ?', [id]);
            if (rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado.' });

            const rfc = rows[0].rfc || 'SIN_RFC';
            const nombre = rows[0].nombre || 'SIN_NOMBRE';
            const folderName = `${rfc}_${nombre.replace(/[^a-z0-9]/gi, '_')}`;
            const dirPath = path.join(process.cwd(), 'uploads', 'ArchivosClientes', folderName);

            try {
                const stat = await fs.stat(dirPath);
                if (!stat.isDirectory()) throw new Error('Not a directory');
            } catch (err) {
                return res.status(404).json({ error: 'No se encontró la carpeta física del cliente.' });
            }

            res.writeHead(200, {
                'Content-Type': 'application/zip',
                'Content-disposition': `attachment; filename=Expediente_${rfc}.zip`
            });

            const archive = archiver('zip', { zlib: { level: 9 } });
            archive.on('warning', (err) => console.warn(err));
            archive.on('error', (err) => { throw err; });

            archive.pipe(res);
            archive.directory(dirPath, false);
            archive.finalize();

        } catch (error) {
            console.error('Error descargando zip:', error);
            // Can't send json if headers already sent, but we handle it generally
            if (!res.headersSent) res.status(500).json({ error: 'Error interno al generar el ZIP.' });
        }
    });
};
