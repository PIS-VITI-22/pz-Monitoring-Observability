const http = require("http");
const https = require("https");

const BOT_TOKEN = "8275090952:AAHU_D3vT4ay-tQbdOhLf7W6SsW2jB2kohE";
const CHAT_ID = "1426843870";

function sendTelegram(text) {
  const body = JSON.stringify({ chat_id: CHAT_ID, text, parse_mode: "HTML" });
  const options = {
    hostname: "api.telegram.org",
    path: `/bot${BOT_TOKEN}/sendMessage`,
    method: "POST",
    headers: { "Content-Type": "application/json" },
  };
  const req = https.request(options, (res) => {
    console.log(`[Telegram] Response: ${res.statusCode}`);
  });
  req.on("error", (e) => console.error("[Telegram] Error:", e.message));
  req.write(body);
  req.end();
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/alert") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        for (const alert of data.alerts) {
          const status = alert.status === "firing" ? "🔴 FIRING" : "✅ RESOLVED";
          const name = alert.labels.alertname || "Unknown";
          const summary = alert.annotations.summary || "";
          const description = alert.annotations.description || "";
          const msg = `${status} <b>${name}</b>\n📝 ${summary}\n${description}`;
          sendTelegram(msg);
          console.log(`[Alert] ${status} - ${name}`);
        }
      } catch (e) {
        console.error("[Alert] Parse error:", e.message);
      }
      res.writeHead(200);
      res.end("ok");
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(8080, () => console.log("[TelegramBot] Listening on :8080"));
