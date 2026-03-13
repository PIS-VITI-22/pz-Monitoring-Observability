const express = require('express');
const promClient = require('prom-client');
const mqtt = require('mqtt');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 3001;
const MQTT_URL = process.env.MQTT_URL || 'mqtt://mqtt:1883';

// ── Prometheus metrics ──────────────────────────────────────────────────────
const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

const httpRequestCounter = new promClient.Counter({
  name: 'webapi_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const httpRequestDuration = new promClient.Histogram({
  name: 'webapi_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status'],
  buckets: [0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [register],
});

const serviceUpGauge = new promClient.Gauge({
  name: 'webapi_service_up',
  help: '1 if the service is up, 0 otherwise',
  registers: [register],
});
serviceUpGauge.set(1);

// ── MQTT ────────────────────────────────────────────────────────────────────
let mqttClient = null;
let mqttConnected = false;

function connectMQTT() {
  mqttClient = mqtt.connect(MQTT_URL, { reconnectPeriod: 5000 });

  mqttClient.on('connect', () => {
    mqttConnected = true;
    console.log('[MQTT] Connected to broker');
    publishStatus('online');
  });

  mqttClient.on('error', (err) => {
    console.error('[MQTT] Error:', err.message);
    mqttConnected = false;
  });

  mqttClient.on('offline', () => {
    mqttConnected = false;
    console.warn('[MQTT] Offline');
  });
}

function publishStatus(status) {
  if (!mqttClient || !mqttConnected) return;
  const payload = JSON.stringify({ service: 'webapi', status, ts: new Date().toISOString() });
  mqttClient.publish('service/webapi/status', payload, { retain: true });
  if (status !== 'online') {
    mqttClient.publish('alerts/service-status', payload);
  }
}

connectMQTT();

// Publish heartbeat every 30 s
setInterval(() => publishStatus('online'), 30_000);

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(morgan('combined'));
app.use(express.json());

app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer({ method: req.method, route: req.path });
  res.on('finish', () => {
    httpRequestCounter.inc({ method: req.method, route: req.path, status: res.statusCode });
    end({ status: res.statusCode });
  });
  next();
});

// ── Routes ──────────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'webapi',
    mqtt: mqttConnected ? 'connected' : 'disconnected',
    uptime: process.uptime(),
    ts: new Date().toISOString(),
  });
});

app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.get('/api/status', (req, res) => {
  res.json({
    web: 'running',
    webapi: 'running',
    mqtt: mqttConnected ? 'connected' : 'disconnected',
  });
});

// ── Graceful shutdown ───────────────────────────────────────────────────────
process.on('SIGTERM', () => {
  console.log('[WebAPI] SIGTERM received — shutting down');
  serviceUpGauge.set(0);
  publishStatus('offline');
  setTimeout(() => process.exit(0), 1500);
});

app.listen(PORT, () => console.log(`[WebAPI] Listening on :${PORT}`));
