const express = require('express');
const Docker = require('dockerode');
const promClient = require('prom-client');

const app = express();
const docker = new Docker({ socketPath: '/var/run/docker.sock' });

const register = new promClient.Registry();

const watchedContainers = [
  'web',
  'webapi',
  'prometheus',
  'grafana',
  'docker-exporter',
  'alert-watcher',
  'mqtt-broker'
];

const containerRunning = new promClient.Gauge({
  name: 'docker_container_running',
  help: 'Container running status: 1 running, 0 not running',
  labelNames: ['container_name']
});

const containerMemory = new promClient.Gauge({
  name: 'docker_container_memory_usage_bytes',
  help: 'Container memory usage in bytes',
  labelNames: ['container_name']
});

const containerCpu = new promClient.Gauge({
  name: 'docker_container_cpu_percent',
  help: 'Container CPU usage percent',
  labelNames: ['container_name']
});

register.registerMetric(containerRunning);
register.registerMetric(containerMemory);
register.registerMetric(containerCpu);

function calculateCpuPercent(stats) {
  try {
    const cpuDelta =
      stats.cpu_stats.cpu_usage.total_usage -
      stats.precpu_stats.cpu_usage.total_usage;

    const systemDelta =
      stats.cpu_stats.system_cpu_usage -
      stats.precpu_stats.system_cpu_usage;

    const cpuCount = stats.cpu_stats.online_cpus || 1;

    if (systemDelta > 0 && cpuDelta > 0) {
      return (cpuDelta / systemDelta) * cpuCount * 100;
    }
  } catch (error) {
    return 0;
  }

  return 0;
}

async function collectDockerMetrics() {
  const containers = await docker.listContainers({ all: true });

  containerRunning.reset();
  containerMemory.reset();
  containerCpu.reset();

  for (const name of watchedContainers) {
    const item = containers.find(c =>
      c.Names.some(n => n.replace('/', '') === name)
    );

    if (!item) {
      containerRunning.set({ container_name: name }, 0);
      containerMemory.set({ container_name: name }, 0);
      containerCpu.set({ container_name: name }, 0);
      continue;
    }

    const isRunning = item.State === 'running' ? 1 : 0;

    containerRunning.set({ container_name: name }, isRunning);

    if (isRunning) {
      try {
        const container = docker.getContainer(item.Id);
        const stats = await container.stats({ stream: false });

        containerMemory.set(
          { container_name: name },
          stats.memory_stats.usage || 0
        );

        containerCpu.set(
          { container_name: name },
          calculateCpuPercent(stats)
        );
      } catch (error) {
        containerMemory.set({ container_name: name }, 0);
        containerCpu.set({ container_name: name }, 0);
      }
    } else {
      containerMemory.set({ container_name: name }, 0);
      containerCpu.set({ container_name: name }, 0);
    }
  }
}

app.get('/metrics', async (req, res) => {
  try {
    await collectDockerMetrics();
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'docker-exporter' });
});

app.listen(9100, () => {
  console.log('Docker exporter running on port 9100');
});
