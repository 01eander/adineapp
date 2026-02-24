import fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import * as xlsx from 'xlsx';
import dayjs from 'dayjs';

const FIRMAS_DIR = path.join(process.cwd(), 'uploads', 'vacaciones_firmas');
if (!existsSync(FIRMAS_DIR)) {
    mkdirSync(FIRMAS_DIR, { recursive: true });
}

const HIK_IMPORTS_DIR = path.join(process.cwd(), 'uploads', 'rh', 'vac_hist_imports');
if (!existsSync(HIK_IMPORTS_DIR)) {
    mkdirSync(HIK_IMPORTS_DIR, { recursive: true });
}

// Multer Config
const uploadFirma = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, FIRMAS_DIR),
        filename: (req, file, cb) => cb(null, `firma_${Date.now()}_${file.originalname}`)
    })
});

const uploadExcelHist = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, HIK_IMPORTS_DIR),
        filename: (req, file, cb) => cb(null, `vac_hist_${Date.now()}_${file.originalname}`)
    })
});

// Advanced Calculation Libraries
const MEXICAN_HOLIDAYS_FIXED = [
    '01-01', // Año Nuevo
    '05-01', // Día del Trabajo
    '09-16', // Independencia
    '12-25', // Navidad
];

// Complex astronomical calculation for Easter (Jueves y Viernes Santo)
function getEasterSunday(year) {
    const f = Math.floor,
        G = year % 19,
        C = f(year / 100),
        H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30,
        I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11)),
        J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7,
        L = I - J,
        month = 3 + f((L + 40) / 44),
        day = L + 28 - 31 * f(month / 4);

    // Add missing padding
    const mm = month < 10 ? '0' + month : month;
    const dd = day < 10 ? '0' + day : day;
    return `${year}-${mm}-${dd}`;
}

const isHolidayInMx = (dateStr) => {
    const d = dayjs(dateStr);
    const dayOfWeek = d.day(); // 0 is Sunday, 6 is Saturday
    if (dayOfWeek === 0 || dayOfWeek === 6) return true; // Fines de semana inhábiles para vacaciones (usualmente)

    const partialMatch = d.format('MM-DD');
    if (MEXICAN_HOLIDAYS_FIXED.includes(partialMatch)) return true;

    // TODO: Add mobile holidays (3rd Monday of Nov, etc)

    const easter = getEasterSunday(d.year());
    const juevesSanto = dayjs(easter).subtract(3, 'day').format('YYYY-MM-DD');
    const viernesSanto = dayjs(easter).subtract(2, 'day').format('YYYY-MM-DD');

    if (dateStr === juevesSanto || dateStr === viernesSanto) return true;

    return false;
};

// Dias Hábiles Reales
export const vac_business_days_between = (dateStart, dateEnd) => {
    let current = dayjs(dateStart);
    const end = dayjs(dateEnd);
    let businessDays = 0;

    while (current.isBefore(end) || current.isSame(end, 'day')) {
        if (!isHolidayInMx(current.format('YYYY-MM-DD'))) {
            businessDays++;
        }
        current = current.add(1, 'day');
    }
    return businessDays;
};

// LFT Rules (2023+ Reform)
export const vac_total_days_for_year = (yearsWorked) => {
    if (yearsWorked < 1) return 0;
    if (yearsWorked === 1) return 12;
    if (yearsWorked === 2) return 14;
    if (yearsWorked === 3) return 16;
    if (yearsWorked === 4) return 18;
    if (yearsWorked === 5) return 20;
    if (yearsWorked >= 6 && yearsWorked <= 10) return 22;
    if (yearsWorked >= 11 && yearsWorked <= 15) return 24;
    if (yearsWorked >= 16 && yearsWorked <= 20) return 26;
    if (yearsWorked >= 21 && yearsWorked <= 25) return 28;
    if (yearsWorked >= 26 && yearsWorked <= 30) return 30;
    if (yearsWorked >= 31 && yearsWorked <= 35) return 32;
    return 32;
};

// --- SIMILARITY ALGO ---
export const similarityScore = (s1, s2) => {
    let longer = s1.toLowerCase();
    let shorter = s2.toLowerCase();
    if (s1.length < s2.length) {
        longer = s2.toLowerCase();
        shorter = s1.toLowerCase();
    }
    const longerLength = longer.length;
    if (longerLength === 0) return 1.0;

    // Simple edit distance mock (Jaro-Winkler style ideal)
    let matches = 0;
    for (let char of shorter) {
        if (longer.includes(char)) matches++;
    }
    return matches / longerLength;
};


// ----------------------------------------------------
// -------------- MAIN CONTROLLER PIPELINE ------------
// ----------------------------------------------------
export const setupVacacionesRoutes = (app, pool) => {

    const checkRole = (res, userRol, allowedRoles) => {
        if (!allowedRoles.includes(userRol)) {
            res.status(403).json({ error: 'Autorizado denegada.' });
            return false;
        }
        return true;
    };

    // 1. OBTENER SALDOS (Saldo LFT - Math)
    app.get('/api/rh/vacaciones/saldo/:userId', async (req, res) => {
        try {
            const { userId } = req.params;
            const connection = await pool.getConnection();

            // 1.1 Obtener Info Empleado
            const [users] = await connection.query('SELECT fecha_ingreso FROM usuarios WHERE id = ?', [userId]);
            if (users.length === 0 || !users[0].fecha_ingreso) {
                connection.release();
                return res.status(400).json({ error: 'Usuario no tiene fecha de ingreso, imposible calcular saldos.' });
            }

            const fechaIngreso = dayjs(users[0].fecha_ingreso);
            const hoy = dayjs();
            const yearsWorked = hoy.diff(fechaIngreso, 'year', true); // Floating point
            const fullYears = Math.floor(yearsWorked);

            // 1.2 Calcular Total Legal Ganado
            let totalLegalGenerado = 0;
            const periodos = [];
            for (let i = 1; i <= fullYears; i++) {
                const days = vac_total_days_for_year(i);
                totalLegalGenerado += days;
                periodos.push({ periodo: i, diasGenedos: days });
            }

            // 1.3 Sumar dias consumidos en Sistema (Solicitudes)
            const [solicitudes] = await connection.query(`
                SELECT SUM(dias_habiles) as tomados 
                FROM vacaciones_solicitudes 
                WHERE empleado_user_id = ? AND estatus IN ('APROBADA', 'DISFRUTADA')
            `, [userId]);
            const sistemaTomados = solicitudes[0].tomados || 0;

            // 1.4 Sumar dias consumidos en Historico (Carga Masiva Excel VIEJOS)
            const [historico] = await connection.query(`
                SELECT SUM(dias) as hist_tomados 
                FROM vac_hist_disfrutados 
                WHERE empleado_user_id = ?
            `, [userId]);
            const historicoTomados = historico[0].hist_tomados || 0;

            connection.release();

            const totalTomados = Number(sistemaTomados) + Number(historicoTomados);
            const disponibles = totalLegalGenerado - totalTomados;

            res.json({
                success: true,
                saldo_actual: disponibles,
                desglose: {
                    fecha_ingreso: fechaIngreso.format('YYYY-MM-DD'),
                    antiguedad_anios: fullYears,
                    generados_totales: totalLegalGenerado,
                    consumidos_solicitudes: Number(sistemaTomados),
                    consumidos_historico: Number(historicoTomados),
                    consumidos_suma: totalTomados
                },
                periodos
            });

        } catch (error) {
            console.error('Error calculando saldos:', error);
            res.status(500).json({ error: 'Error del motor LFT.' });
        }
    });

    // 2. GUARDAR SOLICITUD (Con validación de pre-aviso)
    app.post('/api/rh/vacaciones/solicitud', uploadFirma.single('firma_grafica'), async (req, res) => {
        try {
            const {
                empleado_user_id, sucursal, empleado_nombre_snapshot,
                fecha_inicio, fecha_fin, observaciones, fuerza_mayor
            } = req.body;

            const file = req.file;

            // Validación Anticipada (3 dias hábiles minimos de preaviso)
            const fechaSol = dayjs().format('YYYY-MM-DD');
            const diffDiasNaturales = dayjs(fecha_inicio).diff(dayjs(), 'day');

            if (diffDiasNaturales < 3 && String(fuerza_mayor) !== 'true') {
                return res.status(400).json({ error: "Las vacaciones deben solicitarse con al menos 3 días naturales de anticipación o ser marcadas como Fuerza Mayor por tu gerente." });
            }

            // Calculo Dinámico de dias consumidos (Saca semana santa)
            const dias_habiles_consumidos = vac_business_days_between(fecha_inicio, fecha_fin);

            const [result] = await pool.query(`
                INSERT INTO vacaciones_solicitudes 
                (empleado_user_id, sucursal, empleado_nombre_snapshot, fecha_solicitud, fecha_inicio, fecha_fin, dias_solicitados, dias_habiles, observaciones, estatus, fuerza_mayor, firma_solicitante_path, firma_solicitante_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAPTURADA', ?, ?, NOW())
            `, [
                empleado_user_id, sucursal, empleado_nombre_snapshot, fechaSol, fecha_inicio, fecha_fin,
                dias_habiles_consumidos, /* Dias solicitados crudos vs hábiles*/ dias_habiles_consumidos,
                observaciones, fuerza_mayor === 'true' ? 1 : 0,
                file ? file.filename : null
            ]);

            res.json({ success: true, message: `Solicitud registrada. Se descontarán ${dias_habiles_consumidos} días hábiles de tu saldo tras la aprobación.`, id: result.insertId });

        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Fallo al procesar la solicitud de vacaciones.' });
        }
    });

    // 3. APROBAR / RECHAZAR SOLICITUD
    app.put('/api/rh/vacaciones/autorizar/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { user_rol, user_id, estatus, obs_autorizador } = req.body;

            if (!checkRole(res, user_rol, ['admin', 'manager', 'gerencia', 'rh'])) return;

            // Simple status swap for now. No digital signature payload added yet.
            await pool.query(`
                UPDATE vacaciones_solicitudes 
                SET estatus = ?, obs_autorizador = ?, autorizado_por_user_id = ?, autorizado_en = NOW()
                WHERE id = ?
            `, [estatus, obs_autorizador, user_id, id]);

            res.json({ success: true, message: `Solicitud marcada como ${estatus}.` });

        } catch (err) {
            res.status(500).json({ error: 'Error firmando.' });
        }
    });

    // 4. LISTAR SOLICITUDES PENDIENTES
    app.get('/api/rh/vacaciones/list', async (req, res) => {
        try {
            const [rows] = await pool.query('SELECT * FROM vacaciones_solicitudes ORDER BY creado_en DESC LIMIT 100');
            res.json({ data: rows });
        } catch (e) {
            res.status(500).json({ error: 'Server err' });
        }
    });

    // -------------------------------------------------------------------------
    // --- MODULE 2: EXCEL IMPORT HISTORICAL (VACACIONES IMPORT CONTROLLER) ----
    // -------------------------------------------------------------------------

    // A) PREVIEW EXCEL MATCHING
    app.post('/api/rh/vacaciones/import/preview', uploadExcelHist.single('file'), async (req, res) => {
        let connection;
        try {
            const { user_rol } = req.body;
            if (!checkRole(res, user_rol, ['admin', 'rh'])) return;
            if (!req.file) return res.status(400).json({ error: 'No Excel detected' });

            const workbook = xlsx.readFile(req.file.path);
            const sheetName = workbook.SheetNames[0];
            const rawData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: null });

            connection = await pool.getConnection();
            const [usuarios] = await connection.query('SELECT id, nombre FROM usuarios WHERE activo = 1');

            const previewMatch = [];

            for (const row of rawData) {
                // Column format expected: { Nombre: "Juan", DiasConsumidos: 5, PeriodoAfectado: 1 }
                const excelNombre = row['Nombre'] || row['Name'] || row['Empleado'];
                const rawDays = row['Dias'] || row['Periodo'] || 0;

                if (!excelNombre) continue;

                // Fuzzy Match
                let bestMatch = null;
                let highestScore = 0;

                for (let u of usuarios) {
                    let score = similarityScore(String(excelNombre), String(u.nombre));
                    if (score > highestScore) {
                        highestScore = score;
                        bestMatch = u;
                    }
                }

                // Parse Int Days safely
                let parsedDays = parseInt(String(rawDays).replace(/\D/g, ''));
                if (isNaN(parsedDays)) parsedDays = 0;

                previewMatch.push({
                    excel_nombre: excelNombre,
                    dias_detectados: parsedDays,
                    matched_user: highestScore > 0.4 ? bestMatch : null, // 40% confidence req
                    confidence: (highestScore * 100).toFixed(1)
                });
            }

            res.json({ success: true, preview: previewMatch });

        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Parse engine failed' });
        } finally {
            if (connection) connection.release();
            if (req.file) await fs.unlink(req.file.path).catch(() => null);
        }
    });

    // B) COMMIT IMPORT
    app.post('/api/rh/vacaciones/import/commit', async (req, res) => {
        try {
            const { user_rol, payload } = req.body;
            if (!checkRole(res, user_rol, ['admin', 'rh'])) return;

            const batchId = crypto.randomUUID();
            const connection = await pool.getConnection();

            let injected = 0;
            for (const row of payload) {
                if (!row.matched_user) continue;

                // Note: The prompt asks for 'periodo' as PK. 
                // As a patch, we force insert to Periodo = 1 for legacy if not specified
                await connection.query(`
                    INSERT INTO vac_hist_disfrutados 
                    (empleado_user_id, periodo, dias, fuente, excel_nombre, batch_id)
                    VALUES (?, ?, ?, 'EXCEL', ?, ?)
                    ON DUPLICATE KEY UPDATE dias = dias + VALUES(dias)
                `, [row.matched_user.id, row.periodo || 1, row.dias_detectados, row.excel_nombre, batchId]);

                injected++;
            }

            connection.release();
            res.json({ success: true, message: `Historic data injected successfully. Updated ${injected} user ledgers.` });

        } catch (error) {
            console.error(error);
            res.status(500).json({ error: 'Commit failed' });
        }
    });

};
