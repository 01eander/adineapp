// Reportes Module — SAP Mirror Database Connector
// Connects to a SEPARATE MariaDB/MySQL database that contains SAP reporting views.
// Connection configured via RPT_DB_* environment variables.
// If not configured or unavailable, returns empty data gracefully.

import mysql from 'mysql2/promise';

let rptPool = null;

function getRptPool() {
    if (!process.env.RPT_DB_HOST) return null;

    if (!rptPool) {
        try {
            rptPool = mysql.createPool({
                host: process.env.RPT_DB_HOST,
                port: parseInt(process.env.RPT_DB_PORT || '3306'),
                user: process.env.RPT_DB_USER,
                password: process.env.RPT_DB_PASSWORD,
                database: process.env.RPT_DB_NAME,
                waitForConnections: true,
                connectionLimit: 5,
                queueLimit: 0,
                connectTimeout: 10000
            });
        } catch (err) {
            console.error('Reportes DB pool creation failed:', err.message);
            return null;
        }
    }
    return rptPool;
}

async function safeQuery(pool, sql, params = []) {
    try {
        const [rows] = await pool.query(sql, params);
        return rows;
    } catch (err) {
        console.error('Reportes query error:', err.message);
        return null;
    }
}

export const setupReportesRoutes = (app) => {

    // Health check
    app.get('/api/reportes/status', async (req, res) => {
        const pool = getRptPool();
        if (!pool) return res.json({ status: 'OFFLINE', message: 'Base de datos de reportes SAP no configurada.' });

        try {
            await pool.query('SELECT 1');
            res.json({ status: 'ONLINE', message: 'Base de reportes SAP disponible.' });
        } catch {
            res.json({ status: 'OFFLINE', message: 'No se pudo conectar a la base de reportes SAP.' });
        }
    });

    // 1. VENTAS ÚLTIMOS 90 DÍAS (sales90)
    // Consulta facturas, notas de crédito y devoluciones, agrupa por día
    app.get('/api/reportes/sales90', async (req, res) => {
        const pool = getRptPool();
        if (!pool) return res.json({ labels: [], data: [], rpt_status: 'OFFLINE' });

        const rows = await safeQuery(pool, `
            SELECT 
                DATE_FORMAT(h.DocDate, '%Y-%m-%d') AS label,
                ROUND(SUM(
                    CASE 
                        WHEN h.ObjType = 13 THEN l.LineTotal        -- Facturas
                        WHEN h.ObjType = 14 THEN -l.LineTotal       -- Notas de crédito
                        WHEN h.ObjType = 16 THEN -l.LineTotal       -- Devoluciones
                        ELSE 0
                    END
                ), 2) AS value
            FROM st_doc_header h
            INNER JOIN st_doc_lines l ON h.DocEntry = l.DocEntry AND h.ObjType = l.ObjType
            WHERE h.DocDate >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
              AND h.ObjType IN (13, 14, 16)
              AND h.CANCELED = 'N'
            GROUP BY DATE_FORMAT(h.DocDate, '%Y-%m-%d')
            ORDER BY label ASC
        `);

        if (!rows) return res.json({ labels: [], data: [], rpt_status: 'ERROR' });

        res.json({
            labels: rows.map(r => r.label),
            data: rows.map(r => Number(r.value)),
            rpt_status: 'ONLINE'
        });
    });

    // 2. TOP CLIENTES ÚLTIMOS 90 DÍAS (top_clients_90)
    app.get('/api/reportes/top_clients_90', async (req, res) => {
        const pool = getRptPool();
        if (!pool) return res.json({ labels: [], data: [], rpt_status: 'OFFLINE' });

        const rows = await safeQuery(pool, `
            SELECT CardName AS label, ROUND(NetSales, 2) AS value
            FROM vw_sales_top_clients_90
            ORDER BY NetSales DESC
            LIMIT 20
        `);

        if (!rows) return res.json({ labels: [], data: [], rpt_status: 'ERROR' });

        res.json({
            labels: rows.map(r => r.label),
            data: rows.map(r => Number(r.value)),
            rpt_status: 'ONLINE'
        });
    });

    // 3. VENTAS POR VENDEDOR (sales_by_seller)
    app.get('/api/reportes/sales_by_seller', async (req, res) => {
        const pool = getRptPool();
        if (!pool) return res.json({ labels: [], data: [], rpt_status: 'OFFLINE' });

        const rows = await safeQuery(pool, `
            SELECT SlpName AS label, ROUND(NetSales, 2) AS value
            FROM vw_sales_by_seller
            ORDER BY NetSales DESC
        `);

        if (!rows) return res.json({ labels: [], data: [], rpt_status: 'ERROR' });

        res.json({
            labels: rows.map(r => r.label),
            data: rows.map(r => Number(r.value)),
            rpt_status: 'ONLINE'
        });
    });

    // 4. COMPRAS ÚLTIMOS 90 DÍAS (purch90)
    app.get('/api/reportes/purch90', async (req, res) => {
        const pool = getRptPool();
        if (!pool) return res.json({ labels: [], data: [], rpt_status: 'OFFLINE' });

        const rows = await safeQuery(pool, `
            SELECT DATE_FORMAT(DocDate, '%Y-%m-%d') AS label, ROUND(NetTotal, 2) AS value
            FROM vw_purch_net_daily
            WHERE DocDate >= DATE_SUB(CURDATE(), INTERVAL 90 DAY)
            ORDER BY DocDate ASC
        `);

        if (!rows) return res.json({ labels: [], data: [], rpt_status: 'ERROR' });

        res.json({
            labels: rows.map(r => r.label),
            data: rows.map(r => Number(r.value)),
            rpt_status: 'ONLINE'
        });
    });

};
