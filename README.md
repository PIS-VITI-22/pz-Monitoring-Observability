Practical lesson: pz-Monitoring-Observability
Тема

Практична реалізація моніторингу та спостережуваності
Monitoring & Observability

Мета роботи

Мета практичної роботи — розгорнути контейнеризовану інфраструктуру для моніторингу сервісів, збору метрик, візуалізації стану системи та реалізації алертингу при зупинці контейнера.

У роботі реалізовано:

контейнеризовані сервіси;
збір метрик;
моніторинг стану контейнерів;
візуалізацію показників у Grafana;
алертинг при зміні стану контейнера;
відправлення повідомлень про інциденти в MQTT topic.
Реалізована архітектура

У проєкті реалізовано такі компоненти:

Web — frontend-сервіс, який перевіряє стан WebAPI.
WebAPI — backend REST API з endpoint /health та /metrics.
MQTT Broker — використовується вже розгорнутий Mosquitto broker на сервері.
Prometheus — система збору метрик.
Grafana — система візуалізації метрик.
Docker Exporter — власний exporter для збору статусу, CPU та RAM Docker-контейнерів.
Alert Watcher — сервіс, який перевіряє статус контейнерів та публікує alert у MQTT topic.

Web Frontend | v WebAPI /health /metrics | v MQTT Broker Docker Exporter ---> Prometheus ---> Grafana Dashboard Alert Watcher ---> MQTT topic alerts/service-statusСхема взаємодії
Web Frontend
     |
     v
WebAPI
 /health
 /metrics
     |
     v
MQTT Broker

Docker Exporter ---> Prometheus ---> Grafana Dashboard

Alert Watcher ---> MQTT topic alerts/service-status

Структура проєкту
pz-Monitoring-Observability/
├── services/
│   ├── web/
│   │   ├── Dockerfile
│   │   └── index.html
│   │
│   ├── webapi/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── server.js
│   │
│   ├── docker-exporter/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   └── exporter.js
│   │
│   └── alert-watcher/
│       ├── Dockerfile
│       ├── package.json
│       └── watcher.js
│
├── monitoring/
│   ├── prometheus/
│   │   ├── prometheus.yml
│   │   └── alert_rules.yml
│   │
│   └── grafana/
│       ├── provisioning/
│       │   ├── datasources/
│       │   │   └── prometheus.yml
│       │   └── dashboards/
│       │       └── dashboard.yml
│       │
│       └── dashboards/
│           └── monitoring-dashboard.json
│
├── screenshots/
├── docker-compose.yaml
├── .gitignore
├── .editorconfig
└── README.md

Запуск проєкту

Для запуску всіх сервісів потрібно виконати команду:

docker compose up -d --build

Перевірити статус контейнерів:

docker compose ps

Зупинити всі сервіси:

docker compose down


Доступ до сервісів
Сервіс	URL
Web	http://172.20.10.3:8081
WebAPI Health	http://172.20.10.3:5000/health
WebAPI Metrics	http://172.20.10.3:5000/metrics
Prometheus	http://172.20.10.3:9090
Prometheus Targets	http://172.20.10.3:9090/targets
Prometheus Alerts	http://172.20.10.3:9090/alerts
Grafana	http://172.20.10.3:3000
Docker Exporter Metrics	http://172.20.10.3:9100/metrics
MQTT Broker	172.20.10.3:1883


Web service

Сервіс web реалізовано як просту HTML-сторінку через Nginx.

Frontend виконує запит до WebAPI:

http://172.20.10.3:5000/health

Якщо WebAPI доступний, сторінка показує статус:

WebAPI працює: ok

Якщо WebAPI недоступний, сторінка показує:

WebAPI недоступний

Web service

Сервіс web реалізовано як просту HTML-сторінку через Nginx.

Frontend виконує запит до WebAPI:

http://172.20.10.3:5000/health

Якщо WebAPI доступний, сторінка показує статус:

WebAPI працює: ok

Якщо WebAPI недоступний, сторінка показує:

WebAPI недоступний
WebAPI

WebAPI реалізовано на Node.js з використанням Express.

Основні endpoint:

/health
/metrics
Endpoint /health

Перевірка стану сервісу:

curl http://localhost:5000/health

Приклад відповіді:

{
  "status": "ok",
  "service": "webapi",
  "timestamp": "2026-06-25T00:00:00.000Z"
}

Також при зверненні до /health WebAPI публікує MQTT-повідомлення у topic:

service/webapi/status
Endpoint /metrics

Endpoint /metrics повертає метрики у форматі Prometheus:

curl http://localhost:5000/metrics

Основна користувацька метрика:

webapi_http_requests_total

Ця метрика показує кількість HTTP-запитів до WebAPI.

MQTT Broker

У роботі використовується вже розгорнутий MQTT-брокер Mosquitto.

Адреса брокера:

172.20.10.3:1883

MQTT використовується для:

публікації статусу WebAPI;
публікації статусу контейнерів;
відправлення alert-повідомлень.

Основний topic для alert:

alerts/service-status
Prometheus

Prometheus використовується для збору метрик.

Файл конфігурації:

monitoring/prometheus/prometheus.yml

Prometheus збирає метрики з таких target:

prometheus:9090
webapi:5000
docker-exporter:9100

Перевірити targets можна за адресою:

http://172.20.10.3:9090/targets
Prometheus alert rules

Файл правил алертингу:

monitoring/prometheus/alert_rules.yml

Реалізовані alert rules:

WebAPIDown
DockerExporterDown
WebAPIContainerStopped
WebAPIDown

Alert спрацьовує, якщо Prometheus не може отримати метрики з WebAPI.

DockerExporterDown

Alert спрацьовує, якщо Prometheus не може отримати метрики з Docker Exporter.

WebAPIContainerStopped

Alert спрацьовує, якщо контейнер webapi зупинений.

Перевірити alerts можна за адресою:

http://172.20.10.3:9090/alerts
Grafana

Grafana використовується для візуалізації метрик.

Адреса:

http://172.20.10.3:3000

Дані для входу:

Login: admin
Password: admin

Grafana автоматично підключає Prometheus як Data Source через provisioning.

Файл Data Source:

monitoring/grafana/provisioning/datasources/prometheus.yml

Файл підключення dashboard:

monitoring/grafana/provisioning/dashboards/dashboard.yml

Файл dashboard:

monitoring/grafana/dashboards/monitoring-dashboard.json
Grafana Dashboard

Dashboard має назву:

Monitoring & Observability Dashboard

На dashboard реалізовано панелі:

WebAPI Status;
Docker Exporter Status;
HTTP Request Rate;
Container CPU Percent;
Container Memory Usage;
Container Running Status.

Dashboard дозволяє бачити:

доступність WebAPI;
доступність Docker Exporter;
частоту HTTP-запитів;
використання CPU контейнерами;
використання RAM контейнерами;
статус контейнерів: running / stopped.
Docker Exporter

Оскільки cAdvisor не вдалося стабільно завантажити через timeout Docker registry, було реалізовано власний docker-exporter.

Docker Exporter читає Docker API через socket:

/var/run/docker.sock

І віддає метрики у форматі Prometheus.

Основні метрики:

docker_container_running
docker_container_memory_usage_bytes
docker_container_cpu_percent

Перевірка:

curl http://localhost:9100/metrics

Приклад метрик:

docker_container_running{container_name="webapi"} 1
docker_container_memory_usage_bytes{container_name="webapi"} 38350848
docker_container_cpu_percent{container_name="webapi"} 1.14
Alert Watcher

alert-watcher — це окремий сервіс, який перевіряє статус Docker-контейнерів.

Він відстежує такі контейнери:

web
webapi
prometheus
grafana
docker-exporter
alert-watcher
mqtt-broker

При зміні статусу контейнера він публікує повідомлення в MQTT topic:

alerts/service-status
Перевірка MQTT alerting

У першому терміналі потрібно підписатися на topic:

mosquitto_sub -h localhost -t "alerts/service-status" -v

У другому терміналі зупинити контейнер:

docker stop webapi

Очікуване повідомлення:

alerts/service-status ALERT: container webapi changed status from running to exited

Повернути контейнер назад:

docker start webapi

Очікуване повідомлення:

alerts/service-status ALERT: container webapi changed status from exited to running
Перевірка Prometheus alert

Для перевірки Prometheus alert потрібно зупинити WebAPI:

docker stop webapi

Потім перейти за адресою:

http://172.20.10.3:9090/alerts

Через деякий час має з’явитися alert:

WebAPIDown

або:

WebAPIContainerStopped

Після перевірки потрібно знову запустити контейнер:

docker start webapi
Healthcheck у docker-compose

Для WebAPI реалізовано healthcheck:

healthcheck:
  test: ["CMD", "wget", "-qO-", "http://localhost:5000/health"]
  interval: 10s
  timeout: 5s
  retries: 3

Це дозволяє Docker перевіряти, чи WebAPI працює коректно.

Restart policy

Для сервісів використовується restart policy:

restart: unless-stopped

Це означає, що Docker автоматично перезапустить контейнер після збою, якщо він не був зупинений вручну.

Збір доказів роботи

Результати роботи збережено у папці:

screenshots/

Текстові докази:

01_docker_compose_ps.txt
02_webapi_health.txt
03_webapi_metrics.txt
04_docker_exporter_metrics.txt
05_alert_watcher_logs.txt
06_prometheus_logs.txt

Скріншоти:

07_alert_running.png
08_mqtt_alert.png
09_prometheus_alert.png
10_grafana_dashboard.png
11_prometheus_targets.png
12_webapi_status.png
Скріншоти
WebAPI status
screenshots/12_webapi_status.png
Prometheus targets
screenshots/11_prometheus_targets.png
Prometheus alert
screenshots/09_prometheus_alert.png
Grafana dashboard
screenshots/10_grafana_dashboard.png
MQTT alert
screenshots/08_mqtt_alert.png
Alert running
screenshots/07_alert_running.png
Основні команди

Запуск:

docker compose up -d --build

Перевірка контейнерів:

docker compose ps

Перевірка WebAPI:

curl http://localhost:5000/health

Перевірка WebAPI metrics:

curl http://localhost:5000/metrics

Перевірка Docker Exporter metrics:

curl http://localhost:9100/metrics

Перевірка MQTT alert topic:

mosquitto_sub -h localhost -t "alerts/service-status" -v

Зупинка WebAPI для тесту:

docker stop webapi

Запуск WebAPI назад:

docker start webapi

Зупинка всього проєкту:

docker compose down
Monitoring vs Observability

Monitoring — це контроль стану системи за допомогою метрик, статусів і алертів.
Наприклад: контейнер працює або зупинений, WebAPI доступний або недоступний.

Observability — це ширше поняття, яке дозволяє зрозуміти внутрішній стан системи через зовнішні ознаки:

метрики;
логи;
алерти;
події;
стан контейнерів.

У цій практичній роботі реалізовано базові елементи observability:

метрики WebAPI;
метрики Docker-контейнерів;
логування HTTP-запитів;
статуси контейнерів;
Prometheus alerts;
Grafana dashboard;
MQTT alerting.
Висновок

У ході практичної роботи було розгорнуто контейнеризовану інфраструктуру Monitoring & Observability.

Було реалізовано:

Web frontend;
WebAPI backend;
збір метрик Prometheus;
Grafana dashboard;
власний Docker Exporter;
Alert Watcher;
MQTT alerting.

Система дозволяє відстежувати доступність сервісів, стан контейнерів, HTTP-запити, використання CPU та RAM.
При зупинці контейнера формується alert, який фіксується у Prometheus та надсилається в MQTT topic:

alerts/service-status

Практична робота демонструє базові принципи моніторингу, спостережуваності, контейнеризації, збору метрик та алертингу.
