const SERVICES = [
  { id: "web",        name: "Web (головний)",   icon: "🌐", url: "/health"           },
  { id: "web2",       name: "Web 2 (дзеркало)", icon: "🖥️", url: "/web2-check"       },
  { id: "mqtt",       name: "MQTT Broker",      icon: "📡", url: "/mqtt-check"       },
  { id: "prometheus", name: "Prometheus",       icon: "🔥", url: "/prometheus-check" },
];

const CHECK_INTERVAL = 5000;

const state = {
  uptime:   0,
  requests: 0,
  log:      [],
  stats: Object.fromEntries(SERVICES.map(s => [s.id, {
    totalUp:   0,
    totalDown: 0,
    downSince: null,
    lastOk:    null, // null = невідомо, true/false = попередній статус
  }])),
};

function now() {
  return new Date().toLocaleTimeString("uk-UA");
}

function fmtSeconds(sec) {
  sec = Math.round(sec);
  if (sec < 60) return `${sec}с`;
  if (sec < 3600) return `${Math.floor(sec / 60)}хв ${sec % 60}с`;
  return `${Math.floor(sec / 3600)}год ${Math.floor((sec % 3600) / 60)}хв`;
}

function addLog(msg, type = "ok") {
  state.log.unshift({ msg: `[${now()}] ${msg}`, type });
  if (state.log.length > 60) state.log.pop();
  renderLog();
}

function renderCards(results) {
  const container = document.getElementById("cards");
  container.innerHTML = "";

  SERVICES.forEach(svc => {
    const res   = results[svc.id];
    const st    = state.stats[svc.id];
    const total = st.totalUp + st.totalDown;
    const avail = total === 0 ? "—" : ((st.totalUp / total) * 100).toFixed(1) + "%";

    const cls        = res === null ? "check" : res ? "ok" : "fail";
    const statusText = res === null ? "Перевірка..." : res ? "● Online" : "● Offline";

    container.innerHTML += `
      <div class="card ${cls}">
        <div class="icon">${svc.icon}</div>
        <div class="name">${svc.name}</div>
        <div class="status">${statusText}</div>
        <div class="detail">⬆ Online: ${fmtSeconds(st.totalUp)}</div>
        <div class="detail">⬇ Offline: ${fmtSeconds(st.totalDown)}</div>
        <div class="detail">📊 Доступність: ${avail}</div>
      </div>`;
  });
}

function renderMetrics() {
  document.getElementById("m-uptime").textContent   = fmtSeconds(state.uptime);
  document.getElementById("m-requests").textContent = state.requests;
  document.getElementById("m-time").textContent     = now();

  let totalUp = 0, totalAll = 0;
  SERVICES.forEach(s => {
    totalUp  += state.stats[s.id].totalUp;
    totalAll += state.stats[s.id].totalUp + state.stats[s.id].totalDown;
  });
  const avail = totalAll === 0 ? "—" : ((totalUp / totalAll) * 100).toFixed(1) + "%";
  document.getElementById("m-avail").textContent = avail;
}

function renderLog() {
  const box = document.getElementById("log-box");
  box.innerHTML = state.log
    .map(e => `<div class="entry ${e.type}">${e.msg}</div>`)
    .join("");
}

async function checkService(svc) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(svc.url, { signal: controller.signal, cache: "no-store" });
    clearTimeout(timeout);
    state.requests++;
    return res.ok;
  } catch {
    return false;
  }
}

async function runChecks() {
  const results = {};
  SERVICES.forEach(s => results[s.id] = null);
  renderCards(results);

  for (const svc of SERVICES) {
    const ok = await checkService(svc);
    results[svc.id] = ok;

    const st       = state.stats[svc.id];
    const interval = CHECK_INTERVAL / 1000;
    const changed  = st.lastOk !== ok;

    if (ok) {
      st.totalUp += interval;
      if (changed && st.lastOk === false) {
        // сервіс відновився
        const downFor = st.downSince ? Math.round((Date.now() - st.downSince) / 1000) : 0;
        addLog(`${svc.name} — ✅ відновлено (лежав ${fmtSeconds(downFor)})`, "ok");
        st.downSince = null;
      } else if (st.lastOk === null) {
        // перший запуск
        addLog(`${svc.name} — ✅ доступний`, "ok");
      }
    } else {
      st.totalDown += interval;
      if (changed) {
        // щойно впав
        st.downSince = Date.now();
        addLog(`${svc.name} — ❌ НЕДОСТУПНИЙ`, "fail");
      } else {
        // продовжує лежати — пишемо скільки лежить
        const downFor = st.downSince ? Math.round((Date.now() - st.downSince) / 1000) : 0;
        addLog(`${svc.name} — ⏳ offline вже ${fmtSeconds(downFor)}`, "fail");
      }
    }

    st.lastOk = ok;
  }

  renderCards(results);
  renderMetrics();
}

document.addEventListener("DOMContentLoaded", () => {
  addLog("🚀 Дашборд запущено", "ok");
  runChecks();
  setInterval(() => {
    state.uptime += CHECK_INTERVAL / 1000;
    runChecks();
  }, CHECK_INTERVAL);
  setInterval(renderMetrics, 1000);
});