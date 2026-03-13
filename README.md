# pz-Monitoring-Observability

> **Практична реалізація моніторингу та спостережуваності**
> Дисципліна: Інформаційні системи та технології

---

## 📐 Архітектура системи

```
┌─────────────────────────────────────────────────────────────────┐
│                       Docker Network: monitoring                │
│                                                                 │
│  ┌──────────┐   HTTP    ┌──────────┐   MQTT    ┌─────────────┐ │
│  │   Web    │──────────▶│  WebAPI  │──────────▶│    MQTT     │ │
│  │ :3000    │           │  :3001   │           │  Mosquitto  │ │
│  └──────────┘           └────┬─────┘           │  :1883/9001 │ │
│       │                      │ /metrics        └──────┬──────┘ │
│       │ /metrics             │                        │        │
│       ▼                      ▼                        │        │
│  ┌──────────────────────────────────────────┐         │        │
│  │           Prometheus :9090               │         │        │
│  │  scrapes: webapi, web, node-exporter,    │         │        │
│  │           cadvisor, prometheus           │         │        │
│  └──────────────┬───────────────────────────┘         │        │
│                 │ alerts                               │        │
│                 ▼                                      │        │
│  ┌──────────────────────┐   webhook   ┌─────────────┐ │        │
│  │   Alertmanager :9093 │────────────▶│ mqtt-alerter│─┘        │
│  └──────────────────────┘             │   :8888     │          │
│                                       └─────────────┘          │
│  ┌──────────────────────────────────────────┐                  │
│  │           Grafana :3030                  │                  │
│  │  datasource: Prometheus                  │                  │
│  │  dashboards: main-dashboard.json         │                  │
│  └──────────────────────────────────────────┘                  │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────────────────┐        │
│  │  Node Exporter   │  │         cAdvisor             │        │
│  │  :9100 (host)    │  │  :8080 (container metrics)   │        │
│  └──────────────────┘  └──────────────────────────────┘        │
└─────────────────────────────────────────────────────────────────┘
```

### Компоненти

| Сервіс         | Образ / Build              | Порт(и)       | Призначення                            |
|----------------|----------------------------|---------------|----------------------------------------|
| `web`          | Build ./services/web       | 3000          | Frontend, відображає статус сервісів  |
| `webapi`       | Build ./services/webapi    | 3001          | REST API, /health, /metrics            |
| `mqtt`         | eclipse-mosquitto:2.0      | 1883, 9001    | MQTT брокер                            |
| `mqtt-alerter` | Build ./services/mqtt-alerter | 8888       | Webhook → MQTT bridge                  |
| `node-exporter`| prom/node-exporter:v1.7.0  | 9100          | Метрики хосту (CPU, RAM, disk…)        |
| `cadvisor`     | gcr.io/cadvisor:v0.47.2    | 8080          | Метрики контейнерів                    |
| `prometheus`   | prom/prometheus:v2.50.1    | 9090          | Збір та зберігання метрик              |
| `alertmanager` | prom/alertmanager:v0.27.0  | 9093          | Маршрутизація алертів                  |
| `grafana`      | grafana/grafana:10.3.3     | 3030          | Візуалізація дашбордів                 |

---

## 🚀 Інструкція запуску

### Передумови
- Docker Engine ≥ 24
- Docker Compose plugin ≥ 2.20
- 4 GB RAM мінімум

### 1. Клонувати / розпакувати проєкт
```bash
cd pz-Monitoring-Observability
```

### 2. Запустити всі сервіси
```bash
docker compose up -d --build
```

### 3. Перевірити стан
```bash
docker compose ps
```

### 4. Відкрити URL у браузері

| Сервіс       | URL                          | Логін / Пароль  |
|--------------|------------------------------|-----------------|
| Web frontend | http://localhost:3000        | —               |
| WebAPI       | http://localhost:3001/health | —               |
| Prometheus   | http://localhost:9090        | —               |
| Alertmanager | http://localhost:9093        | —               |
| Grafana      | http://localhost:3030        | admin / admin   |

---

## 🔍 Перевірка метрик

```bash
# Метрики WebAPI
curl http://localhost:3001/metrics

# Здоров'я WebAPI
curl http://localhost:3001/health

# Prometheus targets
curl http://localhost:9090/api/v1/targets | jq '.data.activeTargets[] | {job:.labels.job, health:.health}'
```

---

## 🧪 Перевірка відмовостійкості (Failure Testing)

### Зупинити WebAPI
```bash
docker stop webapi
```

**Очікувана поведінка:**
1. Prometheus перестає збирати метрики з `webapi` → `up{job="webapi"} == 0`
2. Через 15 с спрацьовує alert `WebapiDown`
3. Alertmanager надсилає webhook на `mqtt-alerter`
4. `mqtt-alerter` публікує повідомлення до `alerts/service-status`
5. На дашборді Grafana панель "WebAPI UP" стає червоною

### Перевірити MQTT alert
```bash
# Підписатись на топік алертів (потрібен mosquitto-clients)
docker exec -it mqtt mosquitto_sub -t "alerts/service-status" -v
```

### Перевірити Prometheus alert
```bash
curl http://localhost:9090/api/v1/alerts | jq '.data.alerts[] | {name:.labels.alertname, state:.state}'
```

### Відновити WebAPI
```bash
docker start webapi
```

---

## 📊 Grafana Дашборд

Дашборд **pz-Monitoring-Observability** завантажується автоматично при першому запуску.

**Панелі дашборду:**

| Панель                       | Тип       | PromQL                                                           |
|------------------------------|-----------|------------------------------------------------------------------|
| WebAPI UP                    | Stat      | `up{job="webapi"}`                                              |
| Web Frontend UP              | Stat      | `up{job="web"}`                                                 |
| Active Alert Count           | Stat      | `count(ALERTS{alertstate="firing"}) or vector(0)`               |
| CPU Usage %                  | Timeseries| `100 - avg(rate(node_cpu_seconds_total{mode="idle"}[2m])) * 100`|
| Memory Usage %               | Timeseries| `(1 - node_memory_MemAvailable_bytes/node_memory_MemTotal_bytes)*100` |
| HTTP Request Rate (WebAPI)   | Timeseries| `rate(webapi_http_requests_total[1m])`                          |
| HTTP Request Duration p99    | Timeseries| `histogram_quantile(0.99, ...)`                                 |
| Container CPU                | Timeseries| `rate(container_cpu_usage_seconds_total{name=~".+"}[2m])*100`  |
| Container Memory             | Timeseries| `container_memory_usage_bytes{name=~".+"}`                      |

---

## 🚨 Реалізований алертинг

### Правила (prometheus/alerts.yml)

| Alert              | Умова                                 | Severity  | Затримка |
|--------------------|---------------------------------------|-----------|----------|
| `WebapiDown`       | `up{job="webapi"} == 0`               | critical  | 15 s     |
| `WebFrontendDown`  | `up{job="web"} == 0`                  | critical  | 15 s     |
| `TargetDown`       | `up == 0` (будь-який target)          | warning   | 30 s     |
| `HighCpuUsage`     | CPU > 85% протягом 2 хв               | warning   | 2 m      |
| `HighMemoryUsage`  | RAM > 85% протягом 2 хв               | warning   | 2 m      |

### Ланцюжок доставки

```
Prometheus → Alertmanager → HTTP Webhook → mqtt-alerter → MQTT topic alerts/service-status
```

### Telegram (опціонально)
Розкоментувати блок `telegram_configs` у файлі `monitoring/prometheus/alertmanager.yml` та вказати:
- `bot_token` — токен бота (отримати через @BotFather)
- `chat_id` — ID чату або каналу

---

## 📁 Структура проєкту

```
pz-Monitoring-Observability/
├── services/
│   ├── web/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── server.js
│   │   └── public/index.html
│   ├── webapi/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── server.js
│   ├── mqtt/
│   │   └── mosquitto.conf
│   └── mqtt-alerter/
│       ├── Dockerfile
│       └── alerter.py
├── monitoring/
│   ├── prometheus/
│   │   ├── prometheus.yml
│   │   ├── alerts.yml
│   │   └── alertmanager.yml
│   └── grafana/
│       ├── provisioning/
│       │   ├── datasources/prometheus.yml
│       │   └── dashboards/default.yml
│       └── dashboards/main-dashboard.json
├── docker-compose.yaml
└── README.md
```

---

## 🔄 Управління сервісами

```bash
# Старт
docker compose up -d

# Зупинка
docker compose down

# Перезапуск окремого сервісу
docker compose restart webapi

# Логи
docker compose logs -f webapi

# Статус healthcheck
docker inspect webapi | jq '.[0].State.Health'
```

---

## 📝 Самостійна робота (додаткові завдання)

- [ ] Додати **Loki + Promtail** для централізованого збору логів
- [ ] Додати **дашборд SLA** з Availability %, Error Rate
- [ ] Реалізувати **MQTT monitoring** через mqtt-exporter
- [ ] Налаштувати **Telegram сповіщення** в Alertmanager
- [ ] Додати **Healthcheck** до всіх сервісів у `docker-compose.yaml` *(вже реалізовано)*
- [ ] Реалізувати **restart policy** *(вже реалізовано: `unless-stopped`)*

---

## 🎓 Різниця між Monitoring та Observability

| Аспект         | Monitoring                              | Observability                              |
|----------------|-----------------------------------------|--------------------------------------------|
| **Мета**       | Знати, *що* відбувається                | Розуміти, *чому* це відбувається           |
| **Підхід**     | Заздалегідь визначені метрики           | Дослідження на основі даних               |
| **Дані**       | Метрики (числа у часі)                  | Метрики + Логи + Трейси                    |
| **Запитання**  | "Чи сервіс живий?"                      | "Чому зросла затримка після деплою?"       |
| **Інструменти**| Prometheus, Zabbix, Nagios              | Grafana, Jaeger, Loki, OpenTelemetry       |

> У цьому проєкті реалізовано **базовий рівень**: метрики (Prometheus) + візуалізація (Grafana) + алертинг (Alertmanager) + MQTT-нотифікації.
