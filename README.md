# pz-Monitoring-Observability

Лабораторна робота з дисципліни "Програмна інженерія систем".  
Тема: Практична реалізація моніторингу та спостережуваності.  
Варіант: **Zabbix Monitoring**

---

## Опис

Проєкт реалізує базову інфраструктуру Monitoring & Observability.  
Розгорнуто декілька сервісів у Docker-контейнерах з повноцінним
моніторингом через Zabbix, алертингом та візуалізацією стану системи
на HTML/CSS/JS дашборді.

---

## Архітектура
```
┌─────────────────────────────────────────────────────┐
│                  Docker Network                     │
│                                                     │
│  ┌──────────┐    ┌──────────┐    ┌──────────────┐  │
│  │   web    │    │   web2   │    │     mqtt     │  │
│  │  :8080   │    │  :8082   │    │    :1884     │  │
│  │  Nginx   │    │  Nginx   │    │  Mosquitto   │  │
│  └────┬─────┘    └──────────┘    └──────────────┘  │
│       │ proxy                                       │
│  ┌────▼──────────────────────────────────────────┐  │
│  │              Zabbix Stack                     │  │
│  │  zabbix-server ◄── zabbix-agent               │  │
│  │  zabbix-web :8081                             │  │
│  │  zabbix-db (MySQL)                            │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Сервіси

| Сервіс | Технологія | Порт | Призначення |
|--------|-----------|------|------------|
| web | Nginx | 8080 | Головний веб-сервіс + дашборд моніторингу |
| web2 | Nginx | 8082 | Дзеркальний веб-сервіс |
| mqtt | Mosquitto 2.0 | 1884 | MQTT брокер повідомлень |
| zabbix-server | Zabbix 6.4 | 10051 | Центральний сервер моніторингу |
| zabbix-web | Nginx + PHP | 8081 | Веб-інтерфейс Zabbix |
| zabbix-agent | Zabbix Agent | 10050 | Збір метрик з хоста |
| zabbix-db | MySQL 8.0 | internal | База даних Zabbix |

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
│   └── zabbix/
│       └── zabbix_agentd.conf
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
| Дашборд моніторингу | http://localhost:8080 | — |
| Web 2 | http://localhost:8082 | — |
| Health check (web) | http://localhost:8080/health | — |
| Health check (web2) | http://localhost:8082/health | — |
| Zabbix UI | http://localhost:8081 | Admin / zabbix |

---

## Налаштування Zabbix

### 1. Додати хост
- Відкрити http://localhost:8081 → Admin / zabbix
- Data collection → Hosts → Create host
- Host name: `docker-host`
- Host groups: `Linux servers`
- Interfaces → Add → Agent → DNS: `zabbix-agent`, Port: `10050`

### 2. Додати Items
- Data collection → Hosts → docker-host → Items → Create item

| Name | Key |
|------|-----|
| Web is available | `net.tcp.service[http,web,80]` |
| Web2 is available | `net.tcp.service[http,web2,80]` |
| MQTT is available | `net.tcp.service[tcp,mqtt,1883]` |

### 3. Додати тригер
- Data collection → Hosts → docker-host → Triggers → Create trigger
- Name: `Web2 container is DOWN`
- Expression: `last(/docker-host/net.tcp.service[http,web2,80])=0`
- Severity: `High`

---

## Алертинг

При зупинці будь-якого контейнера:

1. Дашборд на http://localhost:8080 показує червону картку сервісу
2. Zabbix фіксує проблему в Monitoring → Problems
3. Генерується alert із зазначенням часу та severity

### Тест алертингу
```bash
# Зупинити сервіс
docker stop web2

# Переглянути проблеми в Zabbix
# Monitoring → Problems → з'являється "Web2 container is DOWN"

# Відновити сервіс
docker start web2

# Проблема автоматично зникає
```

---

## MQTT

Брокер Mosquitto приймає та публікує повідомлення про стан сервісів.
```bash
# Підписатись на всі топіки
docker exec -it mqtt mosquitto_sub -t "service/#" -v

# Опублікувати статус
docker exec -it mqtt mosquitto_pub -t "service/web/status" -m "online"
docker exec -it mqtt mosquitto_pub -t "service/web2/status" -m "online"
docker exec -it mqtt mosquitto_pub -t "alerts/service-status" -m "web2 is DOWN"
```

### Топіки

| Топік | Призначення |
|-------|------------|
| `service/web/status` | Статус головного веб-сервісу |
| `service/web2/status` | Статус дзеркального веб-сервісу |
| `alerts/service-status` | Алерти про падіння сервісів |

---

## Перевірка відмовостійкості

1. Запустити всі сервіси: `docker compose up -d`
2. Переконатись що дашборд показує всі сервіси Online
3. Зупинити контейнер: `docker stop web2`
4. Перевірити що картка Web 2 стала червоною на дашборді
5. Перевірити що в Zabbix з'явився alert
6. Відновити контейнер: `docker start web2`
7. Переконатись що все повернулось в норму

