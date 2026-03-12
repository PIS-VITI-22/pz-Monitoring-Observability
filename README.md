# pz-Monitoring-Observability

Лабораторна робота з дисципліни "Програмна інженерія систем".
Тема: Практична реалізація моніторингу та спостережуваності.
Варіант: **Prometheus + Grafana**

---

## Опис

Проєкт реалізує базову інфраструктуру Monitoring & Observability.
Розгорнуто декілька сервісів у Docker-контейнерах з повноцінним
моніторингом через Prometheus + Grafana, алертингом та візуалізацією
стану системи на HTML/CSS/JS дашборді.

---

## Архітектура

```
┌──────────────────────────────────────────────────────────────┐
│                      Docker Network                          │
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────────────────┐   │
│  │   web    │    │   web2   │    │         mqtt         │   │
│  │  :3000   │    │  :3001   │    │        :1884         │   │
│  │  Nginx   │    │  Nginx   │    │      Mosquitto       │   │
│  └────┬─────┘    └────┬─────┘    └──────────────────────┘   │
│       │               │                                      │
│  ┌────▼───────────────▼──────────────────────────────────┐  │
│  │              Monitoring Stack                         │  │
│  │                                                       │  │
│  │  nginx-exporter-web ──┐                               │  │
│  │  nginx-exporter-web2 ─┼──► Prometheus :9090           │  │
│  │                       └──► Grafana    :3002           │  │
│  └───────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

---

## Сервіси

| Сервіс | Технологія | Порт | Призначення |
|--------|-----------|------|------------|
| web | Nginx | 3000 | Головний веб-сервіс + дашборд моніторингу |
| web2 | Nginx | 3001 | Дзеркальний веб-сервіс |
| mqtt | Mosquitto 2.0 | 1884 | MQTT брокер повідомлень |
| nginx-exporter-web | nginx-prometheus-exporter | internal | Збір метрик web |
| nginx-exporter-web2 | nginx-prometheus-exporter | internal | Збір метрик web2 |
| prometheus | Prometheus | 9090 | Збір та зберігання метрик |
| grafana | Grafana | 3002 | Візуалізація метрик |

---

## Структура проєкту

```
pz-Monitoring-Observability/
├── services/
│   ├── web/
│   │   ├── Dockerfile
│   │   ├── nginx.conf
│   │   ├── index.html
│   │   ├── style.css
│   │   └── app.js
│   ├── web2/
│   │   ├── Dockerfile
│   │   ├── nginx.conf
│   │   └── index.html
│   └── mqtt/
│       └── mosquitto.conf
├── monitoring/
│   ├── prometheus/
│   │   ├── prometheus.yml
│   │   └── alerts.yml
│   └── grafana/
│       └── provisioning/
│           └── datasources/
│               └── prometheus.yml
├── docker-compose.yaml
└── README.md
```

---

## Запуск

### Передумови
- Docker Desktop (Windows/Mac) або Docker Engine (Linux)
- Docker Compose v2

### Команди

```bash
# Запустити всі сервіси
docker compose up -d --build

# Перевірити стан
docker compose ps

# Зупинити всі сервіси
docker compose down

# Зупинити і видалити всі дані
docker compose down -v
```

---

## Доступ до сервісів

| Сервіс | URL | Логін / Пароль |
|--------|-----|----------------|
| Дашборд моніторингу | http://localhost:3000 | — |
| Web 2 | http://localhost:3001 | — |
| Prometheus | http://localhost:9090 | — |
| Grafana | http://localhost:3002 | admin / admin |

---

## Моніторинг

### Prometheus

Prometheus збирає метрики з nginx-exporter кожні 15 секунд.

Scrape targets (`monitoring/prometheus/prometheus.yml`):
- `nginx-exporter-web:9113` — метрики web сервісу
- `nginx-exporter-web2:9113` — метрики web2 сервісу

Перевірити targets: http://localhost:9090/targets

### Grafana

Grafana підключена до Prometheus автоматично через provisioning.

Дашборди:
- **Service Status** — статус nginx_up (1 = online, 0 = offline)
- **Active Connections** — активні з'єднання по обох сервісах
- **Total Requests** — кількість запитів за хвилину

### Алертинг

Правило алерту (`monitoring/prometheus/alerts.yml`):

```yaml
alert: ServiceDown
expr: nginx_up == 0
for: 15s
severity: critical
```

При зупинці будь-якого сервісу:
1. Prometheus фіксує `nginx_up = 0`
2. Через 15 секунд alert переходить у стан `FIRING`
3. Дашборд на http://localhost:3000 показує червону картку сервісу

---

## MQTT

```bash
# Підписатись на всі топіки
docker exec -it mqtt mosquitto_sub -t "service/#" -v

# Опублікувати статус
docker exec -it mqtt mosquitto_pub -t "service/web/status" -m "online"
docker exec -it mqtt mosquitto_pub -t "service/web2/status" -m "online"
docker exec -it mqtt mosquitto_pub -t "alerts/service-status" -m "web2 is DOWN"
```

| Топік | Призначення |
|-------|------------|
| `service/web/status` | Статус головного веб-сервісу |
| `service/web2/status` | Статус дзеркального веб-сервісу |
| `alerts/service-status` | Алерти про падіння сервісів |

---

## Перевірка відмовостійкості

```bash
# 1. Запустити всі сервіси
docker compose up -d

# 2. Зупинити контейнер
docker stop web2

# 3. Перевірити alert в Prometheus
# http://localhost:9090/alerts → ServiceDown → FIRING

# 4. Перевірити дашборд
# http://localhost:3000 → Web 2 картка червона

# 5. Відновити контейнер
docker start web2
```

---

## Висновок

У результаті виконання лабораторної роботи розгорнуто повноцінну
інфраструктуру моніторингу та спостережуваності на основі
Prometheus + Grafana. Реалізовано збір метрик, алертинг при зупинці
сервісів та візуалізацію стану системи в реальному часі.