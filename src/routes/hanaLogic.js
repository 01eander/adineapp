// SAP HANA Connector for Gerencia Module
// Connects to SAP HANA via environment variables. 
// If HANA is unavailable, endpoints return empty arrays gracefully.

import dayjs from 'dayjs';

// We use dynamic import so the app doesn't crash if @sap/hana-client isn't installed
let hanaClient = null;

async function getHanaConnection() {
    if (!process.env.HANA_HOST) return null;

    try {
        if (!hanaClient) {
            hanaClient = await import('@sap/hana-client').catch(() => null);
        }
        if (!hanaClient) return null;

        const conn = hanaClient.createConnection();
        conn.connect({
            host: process.env.HANA_HOST,
            port: parseInt(process.env.HANA_PORT || '30015'),
            uid: process.env.HANA_USER,
            pwd: process.env.HANA_PASSWORD,
            databaseName: process.env.HANA_DATABASE || '',
            encrypt: process.env.HANA_ENCRYPT === 'true'
        });
        return conn;
    } catch (err) {
        console.error('HANA connection failed:', err.message);
        return null;
    }
}

function queryHana(conn, sql, params = []) {
    return new Promise((resolve, reject) => {
        conn.exec(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows || []);
        });
    });
}

export const setupHanaRoutes = (app) => {

    // Health check
    app.get('/api/hana/status', async (req, res) => {
        const conn = await getHanaConnection();
        if (!conn) {
            return res.json({ status: 'OFFLINE', message: 'SAP HANA no configurado o no disponible.' });
        }
        try {
            conn.disconnect();
        } catch (_) { /* ignore */ }
        res.json({ status: 'ONLINE', message: 'SAP HANA disponible.' });
    });

    // GET Frecuencia
    app.get('/api/hana/frecuencia', async (req, res) => {
        const conn = await getHanaConnection();
        if (!conn) return res.json({ data: [], hana_status: 'OFFLINE' });

        try {
            const whs = req.query.whs || '01';
            const rows = await queryHana(conn, `
                SELECT 
                    T0."ItemCode" AS codigo,
                    T0."ItemName" AS descripcion,
                    T0."FirmName" AS marca,
                    COALESCE(F30."Qty", 0) AS frec_30d,
                    COALESCE(F60."Qty", 0) AS frec_60d,
                    COALESCE(F90."Qty", 0) AS frec_90d
                FROM OITM T0
                LEFT JOIN (
                    SELECT "ItemCode", SUM("Quantity") AS "Qty"
                    FROM INV1 
                    WHERE "WhsCode" = ? AND "DocDate" >= ADD_DAYS(CURRENT_DATE, -30)
                    GROUP BY "ItemCode"
                ) F30 ON T0."ItemCode" = F30."ItemCode"
                LEFT JOIN (
                    SELECT "ItemCode", SUM("Quantity") AS "Qty"
                    FROM INV1 
                    WHERE "WhsCode" = ? AND "DocDate" >= ADD_DAYS(CURRENT_DATE, -60)
                    GROUP BY "ItemCode"
                ) F60 ON T0."ItemCode" = F60."ItemCode"
                LEFT JOIN (
                    SELECT "ItemCode", SUM("Quantity") AS "Qty"
                    FROM INV1 
                    WHERE "WhsCode" = ? AND "DocDate" >= ADD_DAYS(CURRENT_DATE, -90)
                    GROUP BY "ItemCode"
                ) F90 ON T0."ItemCode" = F90."ItemCode"
                WHERE COALESCE(F90."Qty", 0) > 0
                ORDER BY COALESCE(F90."Qty", 0) DESC
                FETCH FIRST 100 ROWS ONLY
            `, [whs, whs, whs]);

            conn.disconnect();
            res.json({ data: rows, hana_status: 'ONLINE' });
        } catch (err) {
            console.error('HANA frecuencia error:', err.message);
            try { conn.disconnect(); } catch (_) { /* */ }
            res.json({ data: [], hana_status: 'ERROR', error: err.message });
        }
    });

    // GET Existencia
    app.get('/api/hana/existencia', async (req, res) => {
        const conn = await getHanaConnection();
        if (!conn) return res.json({ data: [], hana_status: 'OFFLINE' });

        try {
            const rows = await queryHana(conn, `
                SELECT 
                    T0."ItemCode" AS codigo,
                    T0."ItemName" AS descripcion,
                    T1."WhsCode" AS almacen,
                    T1."OnHand" AS existencia,
                    T1."MinStock" AS minimo,
                    T1."MaxStock" AS maximo,
                    CASE
                        WHEN T1."OnHand" <= 0 THEN 'agotado'
                        WHEN T1."OnHand" < T1."MinStock" THEN 'critico'
                        WHEN T1."OnHand" < T1."MinStock" * 1.5 THEN 'bajo'
                        ELSE 'ok'
                    END AS status
                FROM OITM T0
                INNER JOIN OITW T1 ON T0."ItemCode" = T1."ItemCode"
                WHERE T1."OnHand" IS NOT NULL
                ORDER BY T1."OnHand" ASC
                FETCH FIRST 200 ROWS ONLY
            `);

            conn.disconnect();
            res.json({ data: rows, hana_status: 'ONLINE' });
        } catch (err) {
            console.error('HANA existencia error:', err.message);
            try { conn.disconnect(); } catch (_) { /* */ }
            res.json({ data: [], hana_status: 'ERROR', error: err.message });
        }
    });

    // GET Auditoria
    app.get('/api/hana/auditoria', async (req, res) => {
        const conn = await getHanaConnection();
        if (!conn) return res.json({ data: [], hana_status: 'OFFLINE' });

        try {
            const rows = await queryHana(conn, `
                SELECT 
                    T0."LogInstanc" AS id,
                    T0."CreateDate" AS fecha,
                    T0."UserSign" AS usuario_id,
                    T0."Object" AS accion,
                    T0."DocEntry" AS documento,
                    T0."LogText" AS detalle
                FROM ALOG T0
                ORDER BY T0."CreateDate" DESC
                FETCH FIRST 100 ROWS ONLY
            `);

            conn.disconnect();
            res.json({ data: rows, hana_status: 'ONLINE' });
        } catch (err) {
            console.error('HANA auditoria error:', err.message);
            try { conn.disconnect(); } catch (_) { /* */ }
            res.json({ data: [], hana_status: 'ERROR', error: err.message });
        }
    });

    // GET Pedidos Abiertos
    app.get('/api/hana/pedidos-abiertos', async (req, res) => {
        const conn = await getHanaConnection();
        if (!conn) return res.json({ data: [], hana_status: 'OFFLINE' });

        try {
            const rows = await queryHana(conn, `
                SELECT 
                    T0."DocNum" AS folio,
                    T0."CardName" AS cliente,
                    T0."DocDate" AS fecha,
                    T0."DocTotal" AS total,
                    T0."SlpCode" AS asesor_code,
                    COUNT(T1."LineNum") AS items,
                    CASE 
                        WHEN SUM(T1."OpenQty") = SUM(T1."Quantity") THEN 'Sin surtir'
                        WHEN SUM(T1."OpenQty") = 0 THEN 'Listo'
                        ELSE 'Parcial'
                    END AS estatus,
                    ROUND((1 - SUM(T1."OpenQty") / NULLIF(SUM(T1."Quantity"),0)) * 100, 0) AS surtido
                FROM ORDR T0
                INNER JOIN RDR1 T1 ON T0."DocEntry" = T1."DocEntry"
                WHERE T0."DocStatus" = 'O'
                GROUP BY T0."DocNum", T0."CardName", T0."DocDate", T0."DocTotal", T0."SlpCode"
                ORDER BY T0."DocDate" DESC
                FETCH FIRST 100 ROWS ONLY
            `);

            conn.disconnect();
            res.json({ data: rows, hana_status: 'ONLINE' });
        } catch (err) {
            console.error('HANA pedidos error:', err.message);
            try { conn.disconnect(); } catch (_) { /* */ }
            res.json({ data: [], hana_status: 'ERROR', error: err.message });
        }
    });

};
