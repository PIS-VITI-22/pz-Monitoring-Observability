# 📊 Моніторинг та Спостережуваність (Monitoring & Observability)

Практичний проєкт, який демонструє повноцінну систему моніторингу та спостережуваності для мікросервісної архітектури з використанням Prometheus, Grafana, MQTT та Docker.

## 📋 Зміст

- [Опис проєкту](#опис-проєкту)
- [Архітектура](#архітектура)
- [Компоненти системи](#компоненти-системи)
- [Технології](#технології)
- [Встановлення та запуск](#встановлення-та-запуск)
- [Використання](#використання)
- [Тестування сценаріїв збоїв](#тестування-сценаріїв-збоїв)
- [Система алертів](#система-алертів)
- [Скріншоти](#скріншоти)
- [Критерії прийняття](#критерії-прийняття)

## 📖 Опис проєкту

Цей проєкт демонструє повноцінну систему моніторингу та спостережуваності для мікросервісної архітектури. Система включає:

- **Веб-сервіси**: Frontend і Backend API з підтримкою метрик
- **MQTT брокер**: Для обміну повідомленнями між сервісами
- **Моніторинг**: Prometheus для збору метрик
- **Візуалізація**: Grafana з готовими дашбордами
- **Алерти**: Автоматичні сповіщення про збої через MQTT

## 🏗️ Архітектура

```
┌─────────────────────────────────────────────────────────────────┐
│                         Користувач                               │
└──────────────┬─────────────────┬────────────────┬───────────────┘
               │                 │                │
               ▼                 ▼                ▼
         ┌──────────┐      ┌──────────┐    ┌──────────┐
         │   Web    │──────│ WebAPI   │    │ Grafana  │
         │ (3000)   │      │ (3001)   │    │ (3030)   │
         └────┬─────┘      └─────┬────┘    └────┬─────┘
              │                  │              │
              │                  │              │
              ▼                  ▼              ▼
         ┌─────────────────────────────────────────┐
         │         MQTT Broker (1883)              │
         │      Topics:                            │
         │      - service/web/status               │
         │      - service/webapi/status            │
         │      - alerts/service-status            │
         └──────────────┬──────────────────────────┘
                        │
                        ▼
         ┌────────────────────────────────┐
         │       Prometheus (9090)        │
         │  - Scrapes WebAPI metrics      │
         │  - Scrapes cAdvisor metrics    │
         │  - Evaluates alert rules       │
         └────────┬───────────────────────┘
                  │
                  ▼
         ┌────────────────────────────────┐
         │    Alertmanager (9093)         │
         │  - Manages alerts              │
         │  - Routes to MQTT Bridge       │
         └────────┬───────────────────────┘
                  │
                  ▼
         ┌────────────────────────────────┐
         │    MQTT Bridge (8080)          │
         │  - Converts alerts to MQTT     │
         └────────────────────────────────┘
```

## 🧩 Компоненти системи

### 1. Web Service (Фронтенд)
- **Порт**: 3000
- **Функціонал**:
  - Відображення статусу сервісів
  - Запити до WebAPI
  - Публікація свого статусу в MQTT
  - Інтерактивний дашборд

### 2. WebAPI Service (Backend)
- **Порт**: 3001
- **Ендпоінти**:
  - `GET /health` - перевірка здоров'я сервісу
  - `GET /metrics` - метрики Prometheus
  - `GET /api/data` - тестові дані
- **Функціонал**:
  - Експорт метрик у форматі Prometheus
  - Логування запитів
  - Публікація статусу в MQTT

### 3. MQTT Broker (Mosquitto)
- **Порт**: 1883
- **Топіки**:
  - `service/web/status` - статус Web сервісу
  - `service/webapi/status` - статус WebAPI сервісу
  - `alerts/service-status` - алерти про збої

### 4. Prometheus
- **Порт**: 9090
- **Функціонал**:
  - Збір метрик з WebAPI
  - Збір метрик Docker контейнерів через cAdvisor
  - Оцінка правил алертів
  - Зберігання часових рядів

### 5. Grafana
- **Порт**: 3030
- **Облікові дані**: admin/admin
- **Функціонал**:
  - Візуалізація метрик
  - Готові дашборди
  - Моніторинг у реальному часі

### 6. Alertmanager
- **Порт**: 9093
- **Функціонал**:
  - Управління алертами
  - Маршрутизація сповіщень
  - Інтеграція з MQTT Bridge

### 7. MQTT Bridge
- **Порт**: 8080
- **Функціонал**:
  - Перетворення алертів Prometheus в MQTT повідомлення
  - Публікація в топік `alerts/service-status`

### 8. cAdvisor
- **Порт**: 8081
- **Функціонал**:
  - Моніторинг Docker контейнерів
  - Метрики CPU, RAM, мережі

## 🛠️ Технології

- **Backend**: Node.js, Express
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Message Broker**: Eclipse Mosquitto (MQTT)
- **Metrics**: Prometheus, prom-client
- **Visualization**: Grafana
- **Alerting**: Prometheus Alertmanager
- **Container Monitoring**: cAdvisor
- **Containerization**: Docker, Docker Compose

## 🚀 Встановлення та запуск

### Передумови

- Docker (версія 20.10 або вище)
- Docker Compose (версія 2.0 або вище)

### Крок 1: Клонування репозиторію

```bash
git clone <repository-url>
cd pz-Monitoring-Observability
```

### Крок 2: Запуск всіх сервісів

```bash
docker-compose up -d
```

Ця команда запустить всі сервіси у фоновому режимі.

### Крок 3: Перевірка статусу

```bash
docker-compose ps
```

Всі контейнери повинні мати статус "Up".

### Крок 4: Перегляд логів

```bash
# Логи всіх сервісів
docker-compose logs -f

# Логи конкретного сервісу
docker-compose logs -f webapi
docker-compose logs -f web
docker-compose logs -f mqtt
```

## 📱 Використання

### Доступ до сервісів

| Сервіс | URL | Опис |
|--------|-----|------|
| Web Frontend | http://localhost:3000 | Головна сторінка з дашбордом |
| WebAPI | http://localhost:3001 | REST API |
| WebAPI Health | http://localhost:3001/health | Перевірка здоров'я |
| WebAPI Metrics | http://localhost:3001/metrics | Метрики Prometheus |
| Prometheus | http://localhost:9090 | Інтерфейс Prometheus |
| Grafana | http://localhost:3030 | Дашборди (admin/admin) |
| Alertmanager | http://localhost:9093 | Управління алертами |
| cAdvisor | http://localhost:8081 | Метрики контейнерів |

### Робота з Grafana

1. Відкрийте http://localhost:3030
2. Увійдіть з обліковими даними: `admin` / `admin`
3. Перейдіть до Dashboards → Monitoring & Observability Dashboard
4. Переглядайте метрики у реальному часі

### Моніторинг MQTT

Для підписки на MQTT топіки:

```bash
# Встановіть mosquitto-clients
sudo apt-get install mosquitto-clients

# Підпишіться на всі топіки
mosquitto_sub -h localhost -t '#' -v

# Підпишіться на конкретний топік
mosquitto_sub -h localhost -t 'service/webapi/status' -v
mosquitto_sub -h localhost -t 'alerts/service-status' -v
```

## 🧪 Тестування сценаріїв збоїв

### Сценарій 1: Зупинка WebAPI сервісу

```bash
# Зупиніть WebAPI
docker-compose stop webapi

# Через 30-60 секунд перевірте:
# 1. Grafana дашборд - статус WebAPI буде "DOWN"
# 2. Prometheus алерти - http://localhost:9090/alerts
# 3. MQTT топік alerts/service-status отримає повідомлення

# Запустіть знову
docker-compose start webapi
```

### Сценарій 2: Зупинка контейнера

```bash
# Зупиніть будь-який контейнер
docker-compose stop web

# Перевірте алерти
mosquitto_sub -h localhost -t 'alerts/service-status' -v

# Запустіть знову
docker-compose start web
```

### Сценарій 3: Симуляція високого навантаження

```bash
# Генерація запитів до WebAPI
for i in {1..1000}; do
  curl http://localhost:3001/api/data
done

# Перегляньте графік HTTP Request Rate у Grafana
```

### Сценарій 4: Перезапуск MQTT брокера

```bash
# Зупиніть MQTT
docker-compose stop mqtt

# Сервіси втратять з'єднання
# Перегляньте логи сервісів

# Запустіть MQTT
docker-compose start mqtt

# Сервіси автоматично перепідключаться
```

## 🚨 Система алертів

### Налаштовані алерти

1. **ContainerDown** (критичний)
   - Спрацьовує: коли контейнер недоступний більше 1 хвилини
   - Дія: сповіщення в MQTT топік `alerts/service-status`

2. **WebAPIDown** (критичний)
   - Спрацьовує: коли WebAPI недоступний більше 30 секунд
   - Дія: сповіщення в MQTT топік `alerts/service-status`

3. **HighCPUUsage** (попередження)
   - Спрацьовує: CPU > 80% протягом 2 хвилин
   - Дія: сповіщення в MQTT топік `alerts/service-status`

4. **HighMemoryUsage** (попередження)
   - Спрацьовує: Memory > 80% протягом 2 хвилин
   - Дія: сповіщення в MQTT топік `alerts/service-status`

5. **HighErrorRate** (попередження)
   - Спрацьовує: HTTP 5xx помилки > 5%
   - Дія: сповіщення в MQTT топік `alerts/service-status`

### Формат алерту в MQTT

```json
{
  "status": "firing",
  "alertname": "WebAPIDown",
  "severity": "critical",
  "instance": "webapi:3001",
  "job": "webapi",
  "summary": "WebAPI service is down",
  "description": "WebAPI service has been unreachable for more than 30 seconds.",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## 📸 Скріншоти

### 1. Web Frontend Dashboard
*[Місце для скріншоту: головна сторінка з картками статусу сервісів]*

![Web Dashboard](./docs/screenshots/web-dashboard.png)

### 2. Grafana Dashboard
*[Місце для скріншоту: дашборд Grafana з графіками CPU, RAM, запитів]*

![Grafana Dashboard](./docs/screenshots/grafana-dashboard.png)

### 3. Prometheus Targets
*[Місце для скріншоту: сторінка targets у Prometheus]*

![Prometheus Targets](./docs/screenshots/prometheus-targets.png)

### 4. Prometheus Alerts
*[Місце для скріншоту: активні алерти у Prometheus]*

![Prometheus Alerts](./docs/screenshots/prometheus-alerts.png)

### 5. MQTT Messages
*[Місце для скріншоту: повідомлення в MQTT топіках]*

![MQTT Messages](./docs/screenshots/mqtt-messages.png)

## ✅ Критерії прийняття

- [x] Створено повну структуру проєкту
- [x] Реалізовано Web сервіс з фронтендом
- [x] Реалізовано WebAPI з ендпоінтами /health та /metrics
- [x] Налаштовано MQTT брокер (Mosquitto)
- [x] Сервіси публікують свій статус у MQTT
- [x] Prometheus збирає метрики з WebAPI
- [x] Prometheus збирає метрики Docker контейнерів (cAdvisor)
- [x] Налаштовано правила алертів у Prometheus
- [x] Grafana автоматично підключається до Prometheus
- [x] Створено дашборд з панелями: CPU, RAM, статус контейнерів, HTTP запити
- [x] Alertmanager обробляє алерти
- [x] MQTT Bridge пересилає алерти в MQTT
- [x] При зупинці контейнера спрацьовує алерт і відправляється в MQTT
- [x] Docker Compose оркеструє всі сервіси
- [x] Всі сервіси мають Dockerfile
- [x] Всі Node.js сервіси мають package.json
- [x] Конфігураційні файли мають коментарі
- [x] README.md українською мовою
- [x] Додано інструкції з встановлення та запуску
- [x] Додано інструкції з тестування збоїв
- [x] Документовано систему алертів

## 🔧 Корисні команди

```bash
# Запуск всіх сервісів
docker-compose up -d

# Зупинка всіх сервісів
docker-compose down

# Перезапуск сервісу
docker-compose restart webapi

# Перегляд логів
docker-compose logs -f

# Очистка всього (включно з volumes)
docker-compose down -v

# Перебудова образів
docker-compose build --no-cache

# Перевірка статусу
docker-compose ps
```

## 📚 Додаткові ресурси

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Eclipse Mosquitto](https://mosquitto.org/documentation/)
- [Docker Compose](https://docs.docker.com/compose/)
- [cAdvisor](https://github.com/google/cadvisor)

## 👨‍💻 Автор

Практичний проєкт для курсу "Моніторинг та Спостережуваність"

## 📄 Ліцензія

MIT License
