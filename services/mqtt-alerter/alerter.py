"""
mqtt-alerter: tiny HTTP server that receives Alertmanager webhooks
and re-publishes them to the MQTT broker on topic alerts/service-status.
"""
import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
import paho.mqtt.client as mqtt

MQTT_HOST = os.environ.get("MQTT_HOST", "mqtt")
MQTT_PORT = int(os.environ.get("MQTT_PORT", 1883))
HTTP_PORT = int(os.environ.get("HTTP_PORT", 8888))

# ── MQTT client ──────────────────────────────────────────────────────────────
mq = mqtt.Client(client_id="mqtt-alerter")

def on_connect(client, userdata, flags, rc):
    print(f"[MQTT] Connected rc={rc}")

mq.on_connect = on_connect
mq.connect(MQTT_HOST, MQTT_PORT, 60)
mq.loop_start()


# ── HTTP handler ─────────────────────────────────────────────────────────────
class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"[HTTP] {fmt % args}")

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length)

        try:
            data = json.loads(body)
            for alert in data.get("alerts", []):
                payload = {
                    "status":      alert.get("status"),
                    "alertname":   alert["labels"].get("alertname"),
                    "severity":    alert["labels"].get("severity"),
                    "service":     alert["labels"].get("service", "unknown"),
                    "summary":     alert.get("annotations", {}).get("summary", ""),
                    "description": alert.get("annotations", {}).get("description", ""),
                    "startsAt":    alert.get("startsAt"),
                }
                topic = "alerts/service-status"
                mq.publish(topic, json.dumps(payload), qos=1, retain=False)
                print(f"[MQTT] Published to {topic}: {payload['alertname']} [{payload['status']}]")
        except Exception as e:
            print(f"[ERROR] {e}")

        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", HTTP_PORT), Handler)
    print(f"[mqtt-alerter] Listening on :{HTTP_PORT}")
    server.serve_forever()
