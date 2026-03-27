# 🚀 Швидкий старт

## Запуск проєкту

### 1. Запустити всі сервіси

```bash
docker-compose up -d
```

### 2. Перевірити статус

```bash
docker-compose ps
```

### 3. Відкрити інтерфейси

- **Web Dashboard**: http://localhost:3000
- **Grafana**: http://localhost:3030 (admin/admin)
- **Prometheus**: http://localhost:9090
- **WebAPI**: http://localhost:3001

## Тестування алертів

### Тест 1: Зупинка сервісу

```bash
# Зупинити WebAPI
docker-compose stop webapi

# Почекати 30-60 секунд
# Перевірити алерти: http://localhost:9090/alerts

# Запустити знову
docker-compose start webapi
```

### Тест 2: Моніторинг MQTT

```bash
# Підключитися до MQTT брокера (потрібен mosquitto-clients)
mosquitto_sub -h localhost -t 'alerts/service-status' -v

# В іншому терміналі зупинити сервіс
docker-compose stop webapi
```

## Перегляд логів

```bash
# Всі сервіси
docker-compose logs -f

# Конкретний сервіс
docker-compose logs -f webapi
```

## Зупинка

```bash
# Зупинити всі сервіси
docker-compose down

# Зупинити і видалити volumes
docker-compose down -v
```

## Корисні команди

```bash
# Перезапуск окремого сервісу
docker-compose restart webapi

# Перебудова образів
docker-compose build --no-cache

# Масштабування (якщо потрібно)
docker-compose up -d --scale webapi=3
```

## Перевірка метрик

```bash
# WebAPI метрики
curl http://localhost:3001/metrics

# WebAPI health
curl http://localhost:3001/health

# Prometheus targets
curl http://localhost:9090/api/v1/targets
```
