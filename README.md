# Practical lesson pz-Monitoring-Observability
> Практична реалізація моніторингу та спостережуваності (Monitoring & Observability)

---

## Структура проєкту

```
pz-Monitoring-Observability/
├── services/
│   ├── web/                        # Nginx + HTML frontend
│   │   ├── index.html
│   │   ├── nginx.conf
│   │   └── Dockerfile
│   ├── webapi/                     # Node.js REST API
│   │   ├── index.js
│   │   ├── package.json
│   │   └── Dockerfile
│   └── mqtt/
│       └── mosquitto.conf          # MQTT Broker config
├── monitoring/
│   ├── prometheus/
│   │   ├── prometheus.yml          # Scrape configs
│   │   └── alerts.yml              # Alert rules
│   └── grafana/
│       ├── provisioning/           # Auto-provisioning
│       └── dashboards/             # Dashboard JSON
├── docker-compose.yaml
└── README.md
```

---

## Архітектура системи

```
┌─────────┐     HTTP      ┌─────────┐     MQTT      ┌──────────┐
│   Web   │ ────────────► │ WebAPI  │ ────────────► │   MQTT   │
│ :8080   │               │  :3001  │               │  Broker  │
└─────────┘               └────┬────┘               └──────────┘
                               │ /metrics
                          ┌────▼────┐
                          │Prometheus│
                          │  :9090  │
                          └────┬────┘
                               │
                          ┌────▼────┐
                          │ Grafana │
                          │  :3000  │
                          └─────────┘
```

**Компоненти:**
- **Web** (Nginx :8080) — frontend, показує статус сервісів
- **WebAPI** (Node.js :3001) — REST API з `/health` та `/metrics`
- **MQTT** (Mosquitto :1883) — брокер повідомлень, отримує статуси
- **Prometheus** (:9090) — збирає метрики з WebAPI та cAdvisor
- **Grafana** (:3000) — візуалізація, дашборди, алерти
- **cAdvisor** (:8081) — метрики Docker контейнерів

---

## Запуск

```bash
docker compose up -d
```

Перевірити стан контейнерів:

```bash
docker compose ps
docker compose logs -f
```

### Доступні сервіси після запуску:

| Сервіс | URL | Опис |
|--------|-----|------|
| Web | http://localhost:8080 | Frontend дашборд |
| WebAPI Health | http://localhost:3001/health | Статус API |
| WebAPI Metrics | http://localhost:3001/metrics | Метрики Prometheus |
| Prometheus | http://localhost:9090 | Збір метрик |
| Grafana | http://localhost:3000 | Візуалізація (admin/admin123) |
| cAdvisor | http://localhost:8081 | Метрики контейнерів |

---

## WebAPI Endpoints

### GET /health
```json
{
  "status": "ok",
  "uptime": 12345,
  "timestamp": "2025-01-01T00:00:00.000Z"
}
```

### GET /metrics
```
# HELP webapi_requests_total Total HTTP requests
# TYPE webapi_requests_total counter
webapi_requests_total 42

# HELP webapi_up Service availability
# TYPE webapi_up gauge
webapi_up 1
```

---

## MQTT Topics

| Topic | Опис | Приклад payload |
|-------|------|-----------------|
| `service/webapi/status` | Статус WebAPI | `{"status":"online","timestamp":"..."}` |
| `service/web/status` | Статус Web | `{"status":"online","timestamp":"..."}` |
| `alerts/service-status` | Алерти | генерується при проблемах |

Підписатись на всі топіки:
```bash
mosquitto_sub -h localhost -p 1883 -t "service/#" -v
mosquitto_sub -h localhost -p 1883 -t "alerts/#" -v
```

---

## Моніторинг — Prometheus + Grafana

### Prometheus scrape config
Prometheus збирає метрики з:
- `webapi:3001/metrics` — метрики застосунку
- `cadvisor:8080` — метрики Docker контейнерів

### Alert rules (`alerts.yml`)

**ServiceDown** — спрацьовує якщо WebAPI недоступний більше 10 секунд:
```yaml
alert: ServiceDown
expr: webapi_up == 0
for: 10s
severity: critical
```

### Grafana дашборд
- Логін: `admin` / Пароль: `admin123`
- Дашборд **"Services Monitoring"** завантажується автоматично
- Панелі: WebAPI Status, Total Requests, Uptime, Request Rate

---

## Перевірка відмовостійкості

**1. Запустити всі сервіси:**
```bash
docker compose up -d
```

**2. Перевірити що метрики збираються:**
```bash
curl http://localhost:3001/metrics
curl http://localhost:3001/health
```

**3. Зупинити WebAPI:**
```bash
docker stop webapi
```

**4. Перевірити alert в Prometheus:**
- Відкрити http://localhost:9090/alerts
- Побачити alert `ServiceDown` зі статусом **FIRING**

**5. Перевірити в Grafana:**
- Відкрити http://localhost:3000
- Панель "WebAPI Status" стане червоною

**6. Відновити сервіс:**
```bash
docker start webapi
```

---

## Різниця між Monitoring та Observability

| | Monitoring | Observability |
|--|------------|---------------|
| **Що це** | Збір відомих метрик | Розуміння внутрішнього стану системи |
| **Питання** | "Чи працює?" | "Чому не працює?" |
| **Інструменти** | Prometheus, Zabbix | Logs + Metrics + Traces |
| **Підхід** | Реактивний | Проактивний |

У цій роботі реалізовано **Monitoring** через Prometheus+Grafana та елементи **Observability** через логування запитів і MQTT статуси.

---

## Корисні посилання

- [Prometheus документація](https://prometheus.io/docs/)
- [Grafana документація](https://grafana.com/docs/)
- [Eclipse Mosquitto](https://mosquitto.org/)
- [cAdvisor](https://github.com/google/cadvisor)
