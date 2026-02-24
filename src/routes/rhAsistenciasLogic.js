import fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import multer from 'multer';
import * as xlsx from 'xlsx';
import crypto from 'crypto';
import dayjs from 'dayjs';

// --- CONFIGURATION ---
const UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'rh', 'hikvision_imports');
if (!existsSync(UPLOAD_DIR)) {
    mkdirSync(UPLOAD_DIR, { recursive: true });
}

const uploadHik = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, UPLOAD_DIR),
        filename: (req, file, cb) => cb(null, `hik_import_${Date.now()}_${file.originalname}`)
    })
});

// Helper: Calculate Hash
const generateHash = (hik_id, fecha, hora) => {
    return crypto.createHash('sha256').update(`${hik_id}_${fecha}_${hora}`).digest('hex');
};

export const setupRhAsistencias = (app, pool) => {

    const checkRole = (res, userRol, allowedRoles) => {
        if (!allowedRoles.includes(userRol)) {
            res.status(403).json({ error: 'Autorización denegada para gestionar Recursos Humanos.' });
            return false;
        }
        return true;
    };

    // 1. IMPORT_HIK_EXCEL: Sincronización cruda
    app.post('/api/rh/asistencias/import/hik', uploadHik.single('file'), async (req, res) => {
        const { user_rol } = req.body;

        if (!checkRole(res, user_rol, ['admin', 'manager', 'gerencia', 'rh'])) {
            if (req.file) await fs.unlink(req.file.path).catch(() => null);
            return;
        }

        if (!req.file) return res.status(400).json({ error: 'No se dectectó el archivo Excel de HikVision.' });

        const filePath = req.file.path;
        let connection;

        try {
            const workbook = xlsx.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const rawData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null });

            if (rawData.length === 0) throw new Error("El archivo Excel está vacío.");

            connection = await pool.getConnection();

            let insertedCount = 0;
            let duplicateCount = 0;
            const uniquePairs = new Map(); // Para saber qué días recalcular: key="hik_id_fecha"

            for (const row of rawData) {
                // Mapeo flexible adaptado (Depende del formato HIK, asumiremos nombres estandar españoles o ingleses)
                const _id = row['ID'] || row['ID de persona'] || row['Person ID'] || row['No.'];
                const _fechaHora = row['Tiempo'] || row['Hora'] || row['Time'] || row['Fecha/Hora']; // "2023-10-25 09:15:00"
                const _nombre = row['Nombre'] || row['Name'] || '';
                const _depto = row['Departamento'] || row['Department'] || '';

                if (!_id || !_fechaHora) continue;

                // Split Fecha and Hora (Assuming format "YYYY-MM-DD HH:mm:ss")
                // A veces HikVision arroja formato "10/25/2023 09:15:00 AM" o seriales.
                // Intentaremos forzar parseo con DayJS (El archivo deberia venir en YYYY-MM-DD)
                const parsedDate = dayjs(_fechaHora.toString().replace(/,/g, ''));
                if (!parsedDate.isValid()) continue;

                const fecha = parsedDate.format('YYYY-MM-DD');
                const hora = parsedDate.format('HH:mm:ss');
                const hash = generateHash(String(_id), fecha, hora);

                // UPSERT via INSERT IGNORE para Deduplicación Criptográfica
                const [result] = await connection.query(`
                    INSERT IGNORE INTO rh_asistencia_punches 
                    (hik_id, fecha, hora, nombre, departamento, hash) 
                    VALUES (?, ?, ?, ?, ?, ?)
                `, [String(_id), fecha, hora, _nombre, _depto, hash]);

                if (result.affectedRows > 0) insertedCount++;
                else duplicateCount++;

                // Guardar la llave fecha-usuario para el recálculo
                uniquePairs.set(`${_id}_${fecha}`, { hik_id: String(_id), fecha });
            }

            res.json({
                success: true,
                message: `Archivo asimilado. Punches nuevos: ${insertedCount}. Duplicados ignorados: ${duplicateCount}. Etapa 1 completada.`,
                recalc_tasks: Array.from(uniquePairs.values())
            });

        } catch (error) {
            console.error('Error importando HikVision:', error);
            res.status(500).json({ error: error.message || 'Fallo crítico al leer el Excel biométrico.' });
        } finally {
            if (connection) connection.release();
            await fs.unlink(filePath).catch(() => null); // Destruir excel crudo
        }
    });

    // 2. CEREBRO DE CÁLCULO: trigger async
    app.post('/api/rh/asistencias/recalc', async (req, res) => {
        const { user_rol, tasks } = req.body;

        if (!checkRole(res, user_rol, ['admin', 'manager', 'gerencia', 'rh'])) return;
        if (!tasks || !Array.isArray(tasks) || tasks.length === 0) return res.json({ success: true, calculated: 0 });

        let connection;
        try {
            connection = await pool.getConnection();

            let calculated = 0;
            // PRECARGA DE HORARIOS PARA EVITAR QUERY DENTRO DEL LUP N VECES
            const [horariosList] = await connection.query('SELECT * FROM rh_horarios WHERE activo = 1');
            const mapHorarios = new Map(horariosList.map(h => [h.id, h]));

            const [userList] = await connection.query('SELECT id, hik_id, horario_id FROM usuarios WHERE activo = 1 AND hik_id IS NOT NULL');
            const mapUsers = new Map(userList.map(u => [String(u.hik_id), u]));

            for (const task of tasks) {
                const { hik_id, fecha } = task;

                const dbUser = mapUsers.get(String(hik_id));
                const userId = dbUser ? dbUser.id : null;
                const horarioId = dbUser ? dbUser.horario_id : null;
                const horario = mapHorarios.get(horarioId);

                // Fetch Punches del Dia
                const [punches] = await connection.query(`
                    SELECT hora FROM rh_asistencia_punches 
                    WHERE hik_id = ? AND fecha = ? 
                    ORDER BY hora ASC
                `, [hik_id, fecha]);

                // Context Variables
                let tipoDia = 'LABORAL';
                let estatus = 'OK';
                let detalle = '';
                let minutosTarde = 0;
                let minutosAntes = 0;
                let entradaReal = null;
                let salidaReal = null;
                let bonoCalc = 1;

                if (punches.length > 0) {
                    entradaReal = punches[0].hora;
                    salidaReal = punches[punches.length - 1].hora;
                    if (punches.length === 1) salidaReal = null; // Si solo hay 1 checada, no hay salida
                }

                // IDENTIFICAR TIPO DE DIA Y LÓGICA DE FALTAS
                if (!horario) {
                    tipoDia = 'DESCANSO';
                    detalle = 'SIN HORARIO ASIGNADO - TURNO LIBRE';
                    estatus = punches.length > 0 ? 'OK' : 'FALTA';
                    bonoCalc = punches.length > 0 ? 1 : 0;
                } else {
                    // Check weekend (assuming LtoV regular schedule for now - will enhance to check specific days later if needed)
                    const djsFecha = dayjs(fecha);
                    const dayOfWeek = djsFecha.day(); // 0 = Sun, 6 = Sat

                    if (dayOfWeek === 0 || dayOfWeek === 6) {
                        tipoDia = 'DESCANSO';
                        detalle = 'Fin de Semana';
                    }

                    // APLICAR MATEMATICAS DE HORARIO
                    if (tipoDia === 'LABORAL') {
                        if (punches.length === 0) {
                            estatus = 'FALTA';
                            detalle = 'Sin registros de asistencia';
                            bonoCalc = 0;
                            // AQUI SE CRUZARIA CON rh_permisos O vacaciones
                        } else if (punches.length === 1) {
                            estatus = 'ERROR_CHECO';
                            detalle = 'Omisión de Salida';
                            bonoCalc = 0;
                        } else {
                            // Calc Retardos
                            const horaEntradaEsp = horario.entrada; // "09:00:00"
                            const tolerancia = horario.tolerancia_min || 0;

                            // Convertir a minutos desde medianoche para facilidad
                            const getMins = (hStr) => {
                                const [h, m, s] = hStr.split(':').map(Number);
                                return (h * 60) + m;
                            };

                            const minsReal = getMins(entradaReal);
                            const minsEsp = getMins(horaEntradaEsp);

                            if (minsReal > (minsEsp + tolerancia)) {
                                minutosTarde = minsReal - minsEsp;
                                estatus = 'RETARDO';
                                detalle = `Llegada tarde por ${minutosTarde} min.`;
                                bonoCalc = 0;
                            }

                            // Calc Salida Anticipada
                            const minsSalidaReal = getMins(salidaReal);
                            const minsSalidaEsp = getMins(horario.salida);
                            if (minsSalidaReal < minsSalidaEsp) {
                                minutosAntes = minsSalidaEsp - minsSalidaReal;
                                // Podriamos marcar estatus SALIDA_ANTICIPADA si la empresa lo exige
                            }
                        }
                    }
                }

                // UPSERT EN LA TABLA FINAL (Prenomina)
                await connection.query(`
                    INSERT INTO rh_asistencia_dias 
                    (user_id, hik_id, fecha, tipo_dia, entrada, salida, minutos_tarde, minutos_antes_salida, estatus, detalle, bono_calc)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON DUPLICATE KEY UPDATE
                    user_id=VALUES(user_id), entrada=VALUES(entrada), salida=VALUES(salida), 
                    minutos_tarde=VALUES(minutos_tarde), minutos_antes_salida=VALUES(minutos_antes_salida),
                    estatus=VALUES(estatus), detalle=VALUES(detalle), bono_calc=VALUES(bono_calc)
                `, [
                    userId, hik_id, fecha, tipoDia, entradaReal, salidaReal, minutosTarde, minutosAntes, estatus, detalle, bonoCalc
                ]);

                calculated++;
            }

            res.json({ success: true, calculated, message: `Terminador ejecutado. ${calculated} días analizados e inyectados en Prenómina.` });

        } catch (error) {
            console.error('Error Cerebro Asistencia:', error);
            res.status(500).json({ error: 'Fallo al computar los algoritmos de asistencia.' });
        } finally {
            if (connection) connection.release();
        }
    });

    // 3. OBTENER PRENÓMINA (Gestión General)
    app.get('/api/rh/prenomina', async (req, res) => {
        try {
            const { user_rol, start_date, end_date } = req.query;

            if (!checkRole(res, user_rol, ['admin', 'manager', 'gerencia', 'rh'])) return;

            // Filtros basicos (Mes en curso por default)
            const dStart = start_date || dayjs().startOf('month').format('YYYY-MM-DD');
            const dEnd = end_date || dayjs().endOf('month').format('YYYY-MM-DD');

            const [prenomina] = await pool.query(`
                SELECT a.*, u.nombre as user_nombre, u.sucursal as user_sucursal 
                FROM rh_asistencia_dias a
                LEFT JOIN usuarios u ON a.user_id = u.id
                WHERE a.fecha BETWEEN ? AND ?
                ORDER BY a.fecha DESC, u.nombre ASC
            `, [dStart, dEnd]);

            res.json(prenomina);

        } catch (error) {
            console.error('Error reading prenomina:', error);
            res.status(500).json({ error: 'Error al compilar la lista de asistencias.' });
        }
    });

    // 4. OVERRIDE DEL BONO (Manual Pardon)
    app.put('/api/rh/prenomina/override/:id', async (req, res) => {
        let connection;
        try {
            const { id } = req.params;
            const { user_rol, user_id, motivo } = req.body;

            if (!checkRole(res, user_rol, ['admin', 'manager', 'gerencia'])) return;

            connection = await pool.getConnection();

            await connection.query(`
                UPDATE rh_asistencia_dias 
                SET bono_override = 1, bono_calc = 1, estatus = 'OK_MANUAL', 
                    bono_override_motivo = ?, bono_override_user_id = ?, bono_override_en = NOW()
                WHERE id = ?
            `, [motivo || 'Justificación Administrativa', user_id, id]);

            res.json({ success: true, message: 'Bono perdonado e impacto de nómina actualizado.' });

        } catch (error) {
            console.error('Error override bono:', error);
            res.status(500).json({ error: 'Error al sobreescribir las reglas del sistema.' });
        } finally {
            if (connection) connection.release();
        }
    });

};
