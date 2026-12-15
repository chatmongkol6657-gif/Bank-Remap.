```javascript
let simTimer = null;
let btConnected = false;
let btDevice = null;
let peakRpm = 0;
let currentLogWin = 'INJ';

const rpmAxis = Array.from({ length: 29 }, (_, i) => Math.round(1000 + (i * (10000 / 28))));
const tpsAxis = Array.from({ length: 29 }, (_, i) => Number(((i * 80) / 28).toFixed(1)));

function createEmptyGrid() {
  return Array.from({ length: 29 }, () => Array(29).fill(''));
}

let logStore = JSON.parse(localStorage.getItem('bank_datalog_29x29')) || {
  INJ: createEmptyGrid(),
  AFR: createEmptyGrid(),
  IGT: createEmptyGrid()
};

function openTab(id, btn) {
  document.querySelectorAll('.sec').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');
}

function setScreen(mode) {
  const isFull = (mode === 'full');
  document.body.classList.toggle('full-width', isFull);
  document.getElementById('btn-fit').classList.toggle('active', !isFull);
  document.getElementById('btn-full').classList.toggle('active', isFull);
  if (isFull && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else if (!isFull && document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

function resetPeak() {
  peakRpm = 0;
  document.getElementById('g-peak').textContent = '0';
}

async function toggleBT() {
  if (btConnected && btDevice && btDevice.gatt.connected) {
    btDevice.gatt.disconnect();
    return;
  }
  if (!window.isSecureContext || !navigator.bluetooth) {
    alert('กรุณาเปิดเว็บผ่าน HTTPS:// หรือ localhost (และใช้ Chrome/Edge)');
    return;
  }
  try {
    const SERVICE_UUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
    const TELEM_UUID   = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';
    btDevice = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [SERVICE_UUID, '0000ffe0-0000-1000-8000-00805f9b34fb']
    });
    btDevice.addEventListener('gattserverdisconnected', () => {
      btConnected = false;
      updateStatusBadges('OFF');
    });
    const server = await btDevice.gatt.connect();
    btConnected = true;
    if (simTimer) toggleSim();
    updateStatusBadges('BT');
    try {
      const service = await server.getPrimaryService(SERVICE_UUID);
      const ch = await service.getCharacteristic(TELEM_UUID);
      await ch.startNotifications();
      ch.addEventListener('characteristicvaluechanged', e => {
        try {
          const d = JSON.parse(new TextDecoder().decode(e.target.value));
          updateTelemetry(d.rpm || 0, d.spd || 0, d.tps || 0, d.afr || '14.7', d.ign || '15.0', d.inj || '2.10', d.ect || 80, d.iat || 34, d.bat || '14.0');
        } catch (_) {}
      });
    } catch (_) {}
  } catch (_) {}
}
function updateStatusBadges(state) {
  const stBt = document.getElementById('st-bt');
  const stEcu = document.getElementById('st-ecu');
  const stGpsGg = document.getElementById('st-gps-gg');
  const btnBt = document.getElementById('btn-bt');
  if (state === 'BT') {
    stBt.textContent = 'BT ON'; stBt.className = 'pill on';
    stEcu.className = 'pill on'; stGpsGg.className = 'pill on';
    btnBt.textContent = 'ตัดการเชื่อมต่อ';
  } else if (state === 'SIM') {
    stBt.textContent = 'SIM ON'; stBt.className = 'pill sim';
    stEcu.className = 'pill on'; stGpsGg.className = 'pill on';
    btnBt.textContent = 'เชื่อมต่อ BT';
  } else {
    stBt.textContent = 'BT OFF'; stBt.className = 'pill';
    stEcu.className = 'pill'; stGpsGg.className = 'pill';
    btnBt.textContent = 'เชื่อมต่อ BT';
  }
}

function toggleSim() {
  const btn = document.getElementById('btn-sim');
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
    btn.classList.remove('active');
    if (!btConnected) updateStatusBadges('OFF');
  } else {
    btn.classList.add('active');
    updateStatusBadges('SIM');
    let phase = 0;
    simTimer = setInterval(() => {
      phase += 0.12;
      const rpm = Math.floor(1400 + ((Math.sin(phase) + 1) / 2) * 9400 + Math.random() * 120);
      const tps = Math.min(80, Math.max(0, Math.floor(((rpm - 1200) / 9800) * 80)));
      const spd = Math.floor((rpm / 11000) * 145);
      const afr = (14.6 - (tps / 80) * 2.2).toFixed(1);
      const ign = (14.0 + (rpm / 1000) * 1.8).toFixed(1);
      const inj = (1.80 + (tps / 80) * 4.6).toFixed(2);
      updateTelemetry(rpm, spd, tps, afr, ign, inj, 82, 34, '14.1');
    }, 150);
  }
}

function updateTelemetry(rpm, spd, tps, afr, ign, inj, ect, iat, bat) {
  if (rpm > peakRpm) peakRpm = rpm;
  document.getElementById('g-rpm').textContent = rpm;
  document.getElementById('g-bar').style.width = Math.min(100, (rpm / 12000) * 100) + '%';
  document.getElementById('g-spd').textContent = spd;
  document.getElementById('d-spd').textContent = spd;
  document.getElementById('g-tps').textContent = tps;
  document.getElementById('g-afr').textContent = afr;
  document.getElementById('g-ign').textContent = ign;
  document.getElementById('g-inj').textContent = inj;
  document.getElementById('g-ect').textContent = ect;
  document.getElementById('g-iat').textContent = iat;
  document.getElementById('g-bat').textContent = bat;
  document.getElementById('g-peak').textContent = peakRpm;
  recordDataLog(rpm, tps, inj, afr, ign);
}

function buildLogTable() {
  const tbl = document.getElementById('datalog-table');
  let html = '<thead><tr><th class="row-h">RPM\\TPS</th>';
  tpsAxis.forEach(t => html += `<th>${Math.round(t)}%</th>`);
  html += '</tr></thead><tbody>';
  rpmAxis.forEach((r, rIdx) => {
    html += `<tr><th class="row-h">${r}</th>`;
    tpsAxis.forEach((_, cIdx) => {
      const val = logStore[currentLogWin][rIdx][cIdx];
      html += `<td id="c-${rIdx}-${cIdx}" class="${val !== '' ? 'has-val' : ''}">${val}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody>';
  tbl.innerHTML = html;
}

function setLogWin(win, btn) {
  currentLogWin = win;
  document.querySelectorAll('#tab-log .btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  buildLogTable();
}

function clearLogData() {
  logStore = { INJ: createEmptyGrid(), AFR: createEmptyGrid(), IGT: createEmptyGrid() };
  localStorage.setItem('bank_datalog_29x29', JSON.stringify(logStore));
  buildLogTable();
}

function recordDataLog(rpm, tps, inj, afr, igt) {
  let rIdx = 0, minR = 99999;
  rpmAxis.forEach((v, i) => { if (Math.abs(v - rpm) < minR) { minR = Math.abs(v - rpm); rIdx = i; } });
  let cIdx = 0, minT = 99999;
  tpsAxis.forEach((v, i) => { if (Math.abs(v - tps) < minT) { minT = Math.abs(v - tps); cIdx = i; } });

  logStore.INJ[rIdx][cIdx] = inj;
  logStore.AFR[rIdx][cIdx] = afr;
  logStore.IGT[rIdx][cIdx] = igt;
  localStorage.setItem('bank_datalog_29x29', JSON.stringify(logStore));

  document.querySelectorAll('td.cur-cell').forEach(td => td.classList.remove('cur-cell'));
  const cell = document.getElementById(`c-${rIdx}-${cIdx}`);
  if (cell) {
    cell.textContent = logStore[currentLogWin][rIdx][cIdx];
    cell.classList.add('has-val', 'cur-cell');
  }
}

let dragHist = JSON.parse(localStorage.getItem('bank_drag_hist')) || [];

function switchGpsSrc() {
  const src = document.getElementById('drag-src').value;
  if (src === 'phone' && navigator.geolocation) {
    navigator.geolocation.watchPosition(pos => {
      document.getElementById('st-gps-ph').classList.add('on');
      const kmh = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0;
      document.getElementById('d-spd').textContent = kmh;
    }, () => {}, { enableHighAccuracy: true });
  }
}

function renderDragHist() {
  const box = document.getElementById('drag-hist-list');
  if (!dragHist.length) {
    box.innerHTML = '<div style="color:var(--dim);font-size:11px">ยังไม่มีประวัติการวิ่ง</div>';
    return;
  }
  box.innerHTML = dragHist.map(h =>
    `<div class="hist-item"><b>${h.dist}M: ${h.time}s</b> | VMAX: ${h.vmax} km/h | 402m: ${h.t402}s<br><span style="color:var(--dim)">${h.date}</span></div>`
  ).join('');
}

function simulateDragRun() {
  const dist = document.getElementById('drag-dist').value;
  document.getElementById('drag-status').textContent = 'RUNNING... กำลังจับเวลา';
  setTimeout(() => {
    const t60 = (1.82 + Math.random() * 0.25).toFixed(2);
    const t100 = (5.35 + Math.random() * 0.45).toFixed(2);
    const t201 = (8.90 + Math.random() * 0.55).toFixed(2);
    const t402 = (14.15 + Math.random() * 0.75).toFixed(2);
    const t1000 = (27.40 + Math.random() * 1.10).toFixed(2);
    const t1500 = (38.80 + Math.random() * 1.40).toFixed(2);
    const vmax = Math.floor(134 + Math.random() * 16);

    document.getElementById('t-60ft').textContent = t60 + ' วินาที';
    document.getElementById('t-100m').textContent = t100 + ' วินาที';
    document.getElementById('t-201m').textContent = t201 + ' วินาที';
    document.getElementById('t-402m').textContent = t402 + ' วินาที';
    document.getElementById('t-1000m').textContent = t1000 + ' วินาที';
    document.getElementById('t-1500m').textContent = t1500 + ' วินาที';
    document.getElementById('d-vmax').textContent = vmax;
    document.getElementById('drag-status').textContent = 'FINISH! บันทึกประวัติอัตโนมัติแล้ว';

    const targetTime = dist === '100' ? t100 : dist === '201' ? t201 : dist === '402' ? t402 : dist === '1000' ? t1000 : t1500;
    dragHist.unshift({ dist, time: targetTime, vmax, t402, date: new Date().toLocaleString('th-TH') });
    localStorage.setItem('bank_drag_hist', JSON.stringify(dragHist));
    renderDragHist();
  }, 700);
}

function resetDrag() {
