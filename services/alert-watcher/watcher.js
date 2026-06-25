const Docker = require('dockerode');
const mqtt = require('mqtt');

const docker = new Docker({ socketPath: '/var/run/docker.sock' });

const mqttHost = process.env.MQTT_HOST || 'localhost';
const mqttPort = process.env.MQTT_PORT || '1883';

const mqttClient = mqtt.connect(`mqtt://${mqttHost}:${mqttPort}`);

const watchedContainers = [
  'web',
  'webapi',
  'prometheus',
  'grafana',
  'cadvisor',
  'mqtt-broker'
];

const lastStatus = {};

mqttClient.on('connect', () => {
  console.log('Alert watcher connected to MQTT');
  mqttClient.publish('service/alert-watcher/status', 'ONLINE', { retain: true });
});

mqttClient.on('error', (err) => {
  console.log('MQTT error:', err.message);
});

async function checkContainers() {
  try {
    const containers = await docker.listContainers({ all: true });

    for (const name of watchedContainers) {
      const container = containers.find(c =>
        c.Names.some(n => n.replace('/', '') === name)
      );

      const status = container ? container.State : 'missing';

      if (lastStatus[name] && lastStatus[name] !== status) {
        const message = `ALERT: container ${name} changed status from ${lastStatus[name]} to ${status}`;
        console.log(message);
        mqttClient.publish('alerts/service-status', message);
      }

      mqttClient.publish(`service/${name}/status`, status, { retain: true });
      lastStatus[name] = status;
    }
  } catch (error) {
    console.log('Docker check error:', error.message);
  }
}

setInterval(checkContainers, 5000);
checkContainers();
