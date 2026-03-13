const express = require('express');
const promClient = require('prom-client');

const app = express();
const PORT = process.env.PORT || 3000;
const WEBAPI_URL = process.env.WEBAPI_URL || 'http://webapi:3001';

const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

const httpRequests = new promClient.Counter({
  name: 'web_http_requests_total',
  help: 'Total HTTP requests to web frontend',
  labelNames: ['route', 'status'],
  registers: [register],
});

app.use(express.static('public'));

app.get('/health', (req, res) => {
  httpRequests.inc({ route: '/health', status: 200 });
  res.json({ status: 'ok', service: 'web', ts: new Date().toISOString() });
});

app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.get('/api/proxy/status', async (req, res) => {
  try {
    const resp = await fetch(`${WEBAPI_URL}/api/status`);
    const data = await resp.json();
    httpRequests.inc({ route: '/api/proxy/status', status: 200 });
    res.json(data);
  } catch (e) {
    httpRequests.inc({ route: '/api/proxy/status', status: 503 });
    res.status(503).json({ error: 'WebAPI unavailable' });
  }
});

app.listen(PORT, () => console.log(`[Web] Listening on :${PORT}`));
