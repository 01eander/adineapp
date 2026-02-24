import fs from 'fs/promises';
import { mkdirSync } from 'fs';
import path from 'path';
import multer from 'multer';
import * as xlsx from 'xlsx';

// Configurar multer para carga temporal
const uploadEstrategico = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = path.join(process.cwd(), 'uploads', 'temp_estrategicos');
            try {
                mkdirSync(dir, { recursive: true });
            } catch (err) { }
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const ext = file.originalname.split('.').pop();
            cb(null, `import_${Date.now()}.${ext}`);
        }
    }),
    fileFilter: (req, file, cb) => {
        if (file.mimetype.includes('excel') || file.mimetype.includes('spreadsheetml') || file.originalname.endsWith('.xls') || file.originalname.endsWith('.xlsx')) {
            cb(null, true);
        } else {
            cb(new Error("Solo se permiten archivos Excel (.xls, .xlsx)."));
        }
    }
});

// Función para normalizar strings de encabezados (quita acentos, minúsculas, recorta)
const normalizeHeader = (str) => {
    if (!str) return '';
    return str.toString()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove accents
        .toLowerCase()
        .trim();
};

// Función para limpiar precios (quita moneda, comas, espacios cruzados)
const cleanPrice = (val) => {
    if (val === null || val === undefined || val === '') return null;
    if (typeof val === 'number') return val;
    // Es string: remover $ y comas y espacios
    const cleaned = val.toString().replace(/[$\s,]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? null : num;
};


export const setupPreciosEstrategicos = (app, pool) => {
    app.post('/api/catalogos/precios-estrategicos/upload', uploadEstrategico.single('file'), async (req, res) => {
        let connection;
        let filePath;

        try {
            const { user_rol } = req.body;
            // Verify permissions (assuming general catalog protect)
            if (user_rol !== 'manager' && user_rol !== 'admin' && user_rol !== 'finanzas') {
                throw new Error('No tienes permisos para realizar esta acción.');
            }

            if (!req.file) {
                throw new Error('No se subió ningún archivo verificable.');
            }

            filePath = req.file.path;

            // Leer Excel
            let workbook;
            try {
                workbook = xlsx.readFile(filePath);
            } catch (e) {
                throw new Error('El archivo está dañado o no es un formato de Excel válido.');
            }

            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            // Convertir a Array de Arrays
            const rows = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: null });

            if (rows.length <= 1) {
                throw new Error('El archivo está vacío o solo contiene la fila de encabezados.');
            }

            // Mapeo Inteligente
            const headers = rows[0].map(normalizeHeader);

            const findColumnIndex = (keywords) => {
                for (let i = 0; i < headers.length; i++) {
                    const header = headers[i];
                    for (const kw of keywords) {
                        if (header.includes(normalizeHeader(kw))) return i;
                    }
                }
                return -1;
            };

            const colMap = {
                codigo: findColumnIndex(['codigo', 'item', 'material']),
                descripcion: findColumnIndex(['descripcion', 'nombre']),
                unidad: findColumnIndex(['unidad', 'u.', 'un']),
                precio_publico: findColumnIndex(['precio publico', 'publico']),
                precio_neto: findColumnIndex(['precio neto', 'neto']),
                precio_estrategico: findColumnIndex(['precio estrategico', 'estrategico']),
                marca: findColumnIndex(['marca'])
            };

            // Validar si encontramos al menos codigo y alguna de precios
            if (colMap.codigo === -1) {
                throw new Error(`No se pudo detectar la columna vital "Código". Se encontraron las columnas: [${headers.join(', ')}].`);
            }

            const valuesToInsert = [];
            // Procesar fila a fila (desde index 1 para saltar encabezados)
            for (let i = 1; i < rows.length; i++) {
                const row = rows[i];
                // Si la fila no tiene al menos el codigo, brincarla
                if (!row[colMap.codigo]) continue;

                const codigo = String(row[colMap.codigo]).trim();
                const descripcion = colMap.descripcion !== -1 ? String(row[colMap.descripcion] || '').trim() : '';
                const unidad = colMap.unidad !== -1 ? String(row[colMap.unidad] || '').trim() : '';

                const precio_publico = colMap.precio_publico !== -1 ? cleanPrice(row[colMap.precio_publico]) : null;
                const precio_neto = colMap.precio_neto !== -1 ? cleanPrice(row[colMap.precio_neto]) : null;
                const precio_estrategico = colMap.precio_estrategico !== -1 ? cleanPrice(row[colMap.precio_estrategico]) : null;

                let marca = colMap.marca !== -1 && row[colMap.marca] ? String(row[colMap.marca]).trim() : sheetName;

                valuesToInsert.push([codigo, descripcion, unidad, precio_publico, precio_neto, precio_estrategico, marca]);
            }

            if (valuesToInsert.length === 0) {
                throw new Error("El archivo no contenía filas con datos válidos para procesar.");
            }

            // Iniciar Transacción en BD
            connection = await pool.getConnection();
            await connection.beginTransaction();

            try {
                // Borrado Masivo Agresivo
                await connection.query('TRUNCATE TABLE precios_estrategicos');

                // Insert Masivo
                const chunkSize = 1000;
                for (let i = 0; i < valuesToInsert.length; i += chunkSize) {
                    const chunk = valuesToInsert.slice(i, i + chunkSize);
                    await connection.query(
                        'INSERT INTO precios_estrategicos (codigo, descripcion, unidad, precio_publico, precio_neto, precio_estrategico, marca) VALUES ?',
                        [chunk]
                    );
                }

                // Confirmamos
                await connection.commit();

            } catch (dbError) {
                // Si algo falla en Query, rollback total
                await connection.rollback();
                throw new Error("Fallo en la base de datos durante la inyección de la información: " + dbError.message);
            } finally {
                connection.release();
            }

            // Limpieza y Exito
            if (filePath) await fs.unlink(filePath).catch(() => null);

            res.json({
                success: true,
                message: "Importación completada correctamente. Ahora puedes volver al portal y revisar los precios",
                registros: valuesToInsert.length
            });

        } catch (error) {
            console.error('Error importación estratégica:', error);
            // Limpiar file en caso de error temprano
            if (filePath) await fs.unlink(filePath).catch(() => null);

            // Mandar json con propiedad técnica del fallo
            res.status(500).json({ error: 'Error en la importación', motivo: error.message });
        }
    });
};
