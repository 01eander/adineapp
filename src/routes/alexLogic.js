import dayjs from 'dayjs';

export const setupAlexRoutes = (app) => {

    // POST /api/alex/ask — The sole bridge function
    // Forwards a natural-language question + optional filters to the Python AI service
    app.post('/api/alex/ask', async (req, res) => {
        try {
            const {
                pregunta,
                fecha_desde,
                fecha_hasta,
                marca,
                cliente,
                solo_stock,
                lista_precios,
                almacen,
                folio,
                codigo_articulo,
                descripcion_articulo,
                asesor,
                estatus // 'vigentes' | 'cancelados' | 'todos'
            } = req.body;

            if (!pregunta || pregunta.trim().length === 0) {
                return res.status(400).json({ error: 'La pregunta para Alex no puede estar vacía.' });
            }

            // Build the payload expected by the Python sqlgen service
            const payload = {
                question: pregunta.trim(),
                filters: {}
            };

            if (fecha_desde) payload.filters.date_from = fecha_desde;
            if (fecha_hasta) payload.filters.date_to = fecha_hasta;
            if (marca) payload.filters.brand = marca;
            if (cliente) payload.filters.client = cliente;
            if (solo_stock) payload.filters.stock_only = true;
            if (lista_precios) payload.filters.price_list = lista_precios;
            if (almacen) payload.filters.whs_code = almacen;
            if (folio) payload.filters.doc_num = folio;
            if (codigo_articulo) payload.filters.item_code = codigo_articulo;
            if (descripcion_articulo) payload.filters.item_desc = descripcion_articulo;
            if (asesor) payload.filters.advisor = asesor;
            if (estatus && estatus !== 'todos') payload.filters.status = estatus;

            // Forward to Python AI Service (sqlgen.py)
            const ALEX_URL = process.env.ALEX_API_URL || 'http://127.0.0.1:18000/ask';
            const ALEX_TIMEOUT = 60000; // 60 seconds max

            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), ALEX_TIMEOUT);

            const pythonRes = await fetch(ALEX_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            clearTimeout(timeout);

            if (!pythonRes.ok) {
                const errText = await pythonRes.text();
                throw new Error(`Alex respondió con error ${pythonRes.status}: ${errText}`);
            }

            const alexData = await pythonRes.json();

            res.json({
                success: true,
                timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
                question: pregunta,
                response: alexData
            });

        } catch (error) {
            console.error('Error contactando a Alex:', error.message);

            // Distinguish between network errors (Alex offline) and other errors
            if (error.name === 'AbortError') {
                return res.status(504).json({
                    error: 'Alex tardó demasiado en responder (timeout de 60s). Intenta una pregunta más específica.',
                    alex_status: 'TIMEOUT'
                });
            }

            if (error.cause?.code === 'ECONNREFUSED' || error.message?.includes('ECONNREFUSED') || error.message?.includes('fetch failed')) {
                return res.status(503).json({
                    error: 'No se pudo establecer comunicación con el servicio de Alex (Python). Verifica que el proceso esté corriendo en el puerto 18000.',
                    alex_status: 'OFFLINE'
                });
            }

            res.status(500).json({
                error: error.message || 'Error desconocido al consultar a Alex.',
                alex_status: 'ERROR'
            });
        }
    });

    // GET /api/alex/status — Quick health check
    app.get('/api/alex/status', async (req, res) => {
        try {
            const ALEX_URL = process.env.ALEX_API_URL || 'http://127.0.0.1:18000';
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 5000);

            const check = await fetch(`${ALEX_URL}/health`, { signal: controller.signal }).catch(() => null);
            clearTimeout(timeout);

            if (check && check.ok) {
                return res.json({ status: 'ONLINE', message: 'Alex está disponible y listo.' });
            }
            res.json({ status: 'OFFLINE', message: 'Alex no responde. Servicio Python inactivo.' });
        } catch {
            res.json({ status: 'OFFLINE', message: 'Alex no responde.' });
        }
    });

};
