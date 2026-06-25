const express = require('express');
const cors = require('cors');
const mqtt = require('mqtt');
const promClient = require('prom-client');

const app = express();
const PORT = 5000;

app.use(cors());

const mqttHost = process.env.MQTT_HOST || 'localhost';
const mqttPort = process.env.MQTT_PORT || '1883';
const mqttClient = mqtt.connect(`mqtt://${mqttHost}:${mqttPort}`);

const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

const httpRequests = new promClient.Counter({
  name: 'webapi_http_requests_total',
  help: 'Total HTTP requests to WebAPI',
  labelNames: ['method', 'route', 'status']
});

const healthStatus = new promClient.Gauge({
  name: 'webapi_health_status',
  help: 'WebAPI health status: 1 healthy, 0 unhealthy'
});

register.registerMetric(httpRequests);
register.registerMetric(healthStatus);

app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    console.log(`${req.method} ${req.url} ${res.statusCode} ${Date.now() - start}ms`);
    httpRequests.inc({
      method: req.method,
      route: req.path,
      status: res.statusCode
    });
  });

  next();
});

mqttClient.on('connect', () => {
  console.log('Connected to MQTT broker');
  mqttClient.publish('service/webapi/status', 'ONLINE', { retain: true });
});

mqttClient.on('error', (err) => {
  console.log('MQTT error:', err.message);
});

app.get('/health', (req, res) => {
  healthStatus.set(1);
  mqttClient.publish('service/webapi/status', 'HEALTHY');
  res.json({
    status: 'ok',
    service: 'webapi',
    timestamp: new Date().toISOString()
  });
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.listen(PORT, () => {
  console.log(`WebAPI running on port ${PORT}`);
});
