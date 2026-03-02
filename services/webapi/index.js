const http = require("http");
const mqtt = require("mqtt");

const PORT = 3001;
let requestCount = 0;
let errorCount = 0;
const startTime = Date.now();

// MQTT підключення
const mqttClient = mqtt.connect("mqtt://mqtt:1883");

mqttClient.on("connect", () => {
  console.log("[MQTT] Connected to broker");
  publishStatus();
  setInterval(publishStatus, 10000);
});

mqttClient.on("error", (err) => {
  console.error("[MQTT] Error:", err.message);
});

function publishStatus() {
  const status = { status: "online", timestamp: new Date().toISOString(), uptime: Date.now() - startTime };
  mqttClient.publish("service/webapi/status", JSON.stringify(status));
  mqttClient.publish("service/web/status", JSON.stringify({ status: "online", timestamp: new Date().toISOString() }));
}

// HTTP сервер
const server = http.createServer((req, res) => {
  requestCount++;
  console.log(`[HTTP] ${req.method} ${req.url}`);

  res.setHeader("Access-Control-Allow-Origin", "*");

  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({
      status: "ok",
      uptime: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    }));
  } else if (req.url === "/metrics") {
    const uptime = (Date.now() - startTime) / 1000;
    const metrics = [
      `# HELP webapi_requests_total Total HTTP requests`,
      `# TYPE webapi_requests_total counter`,
      `webapi_requests_total ${requestCount}`,
      `# HELP webapi_errors_total Total errors`,
      `# TYPE webapi_errors_total counter`,
      `webapi_errors_total ${errorCount}`,
      `# HELP webapi_uptime_seconds Service uptime`,
      `# TYPE webapi_uptime_seconds gauge`,
      `webapi_uptime_seconds ${uptime}`,
      `# HELP webapi_up Service availability`,
      `# TYPE webapi_up gauge`,
      `webapi_up 1`,
    ].join("\n");
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end(metrics);
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, () => {
  console.log(`[WebAPI] Running on port ${PORT}`);
});
