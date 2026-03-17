/* ============================================================
   WILDGUARD — Application Logic
   Simulated ML Pipeline + SHAP + Charts + Map + Interactivity
   ============================================================ */

"use strict";

// ============================================================
// 1. DATA LAYER — Simulated Dataset
// ============================================================
const FEATURES = [
  'Proximity to Water (km)',
  'Vegetation Density (%)',
  'Traffic Volume (veh/hr)',
  'Speed Limit (km/h)',
  'Topographic Slope (°)',
  'Seasonal Migration Index',
  'Night Traffic Ratio',
  'Forest Cover Radius (km)',
  'Nearest Water Body (km)',
  'Road Curvature Index'
];

const FEATURE_KEYS = ['water_prox','vegetation','traffic','speed','slope','migration','night_ratio','forest_cover','nearest_water','curvature'];

const ZONES = ['Northern','Central','Southern','Eastern'];
const SPECIES = ['Leopard','Elephant','Deer','Wild Boar','Sloth Bear','Gaur'];

function rng(seed) {
  let s = seed;
  return function() {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 4294967296;
  };
}

function generateSegments() {
  const rand = rng(42);
  const segs = [];
  for (let i = 0; i < 60; i++) {
    const zone = ZONES[Math.floor(rand() * 4)];
    const water_prox   = +(rand() * 5).toFixed(2);
    const vegetation   = +(30 + rand() * 70).toFixed(1);
    const traffic      = Math.floor(200 + rand() * 1800);
    const speed        = [40,60,80,100][Math.floor(rand() * 4)];
    const slope        = +(rand() * 30).toFixed(1);
    const migration    = +(rand()).toFixed(2);
    const night_ratio  = +(0.1 + rand() * 0.6).toFixed(2);
    const forest_cover = +(rand() * 8).toFixed(2);
    const nearest_water= +(rand() * 3).toFixed(2);
    const curvature    = +(rand() * 10).toFixed(2);

    // Synthetic risk score — weighted formula mimicking XGBoost output
    let risk = 0;
    risk += (1 - water_prox / 5) * 0.22;
    risk += (vegetation / 100) * 0.18;
    risk += (traffic / 2000) * 0.12;
    risk += ((speed - 40) / 60) * 0.10;
    risk += (migration) * 0.15;
    risk += (night_ratio) * 0.11;
    risk += (forest_cover / 8) * 0.08;
    risk += (1 - nearest_water / 3) * 0.04;
    risk = Math.min(0.97, Math.max(0.04, risk + (rand() - 0.5) * 0.12));

    const historical_incidents = risk > 0.65 ? Math.floor(rand() * 12 + 4)
                                : risk > 0.45 ? Math.floor(rand() * 6 + 1)
                                : Math.floor(rand() * 3);

    // SHAP-like values per feature (proportional to contribution)
    const shap = [
      +((1 - water_prox/5)*0.22 * (rand()*0.4+0.8) * (rand()>0.5?1:-1) * 0.6 + (rand()-0.5)*0.03).toFixed(3),
      +((vegetation/100)*0.18*(rand()*0.4+0.8)).toFixed(3),
      +((traffic/2000)*0.12*(rand()*0.4+0.8)).toFixed(3),
      +(((speed-40)/60)*0.10*(rand()*0.4+0.8)).toFixed(3),
      +((slope/30)*0.05*(rand()-0.5)*2).toFixed(3),
      +((migration)*0.15*(rand()*0.4+0.8)).toFixed(3),
      +((night_ratio)*0.11*(rand()*0.4+0.8)).toFixed(3),
      +((forest_cover/8)*0.08*(rand()*0.4+0.8)).toFixed(3),
      +(((1-nearest_water/3)*0.04)*(rand()-0.5)*2).toFixed(3),
      +((curvature/10)*0.03*(rand()-0.5)*2).toFixed(3),
    ];

    const riskLevel = risk > 0.75 ? 'critical' : risk > 0.5 ? 'high' : risk > 0.25 ? 'moderate' : 'low';
    const trend = rand() > 0.6 ? 'up' : rand() > 0.3 ? 'stable' : 'down';

    // Lat/lng — simulated forest highway in India (approx Nilgiris)
    const lat = 11.2 + (rand() * 1.8);
    const lng = 76.5 + (rand() * 1.8);

    segs.push({
      id: `SEG-${String(i+1).padStart(3,'0')}`,
      zone, water_prox, vegetation, traffic, speed, slope,
      migration, night_ratio, forest_cover, nearest_water, curvature,
      risk: +risk.toFixed(3), riskLevel, historical_incidents, shap, trend, lat, lng
    });
  }
  return segs;
}

const SEGMENTS = generateSegments();

// Pick 3 "emerging" hotspots: low historical incidents but high predicted risk
const EMERGING = SEGMENTS
  .filter(s => s.historical_incidents <= 2 && s.risk >= 0.55)
  .sort((a,b) => b.risk - a.risk)
  .slice(0, 3);

// ============================================================
// 2. CHART DEFAULTS
// ============================================================
Chart.defaults.color = '#8fa3b3';
Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';
Chart.defaults.font.family = "'DM Mono', monospace";
Chart.defaults.font.size = 11;

const CHART_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  moderate: '#eab308',
  low: '#22c55e',
  accent: '#4ade80',
  blue: '#38bdf8',
  warm: '#fb923c',
  purple: '#a78bfa',
};

// ============================================================
// 3. OVERVIEW SECTION
// ============================================================
function initOverview() {
  // KPIs
  const critical = SEGMENTS.filter(s => s.riskLevel === 'critical').length;
  animateNum('kpi-critical', critical);
  animateNum('kpi-emerging', EMERGING.length);
  animateNum('kpi-monitored', SEGMENTS.length);

  setTimeout(() => {
    const accuracy = 91.4;
    document.getElementById('kpi-accuracy').textContent = accuracy + '%';
  }, 400);

  // Trend Chart
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const incidents = [14,18,12,9,22,31,28,35,42,38,44,51];
  const predicted  = [16,20,15,11,24,29,32,37,44,41,47,55];
  new Chart(document.getElementById('trendChart'), {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Actual Incidents',
          data: incidents,
          borderColor: CHART_COLORS.blue,
          backgroundColor: 'rgba(56,189,248,0.08)',
          tension: 0.4, fill: true, borderWidth: 2,
          pointBackgroundColor: CHART_COLORS.blue, pointRadius: 3,
        },
        {
          label: 'Predicted Risk (scaled)',
          data: predicted,
          borderColor: CHART_COLORS.warm,
          backgroundColor: 'transparent',
          tension: 0.4, borderWidth: 2, borderDash: [6,3],
          pointBackgroundColor: CHART_COLORS.warm, pointRadius: 3,
        }
      ]
    },
    options: { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'top', labels:{ boxWidth:12, padding:16 } } }, scales:{ y:{ beginAtZero:true, grid:{ color:'rgba(255,255,255,0.05)' } }, x:{ grid:{ display:false } } } }
  });

  // Risk Distribution
  const riskCounts = { critical:0, high:0, moderate:0, low:0 };
  SEGMENTS.forEach(s => riskCounts[s.riskLevel]++);
  new Chart(document.getElementById('riskDistChart'), {
    type: 'doughnut',
    data: {
      labels: ['Critical','High','Moderate','Low'],
      datasets: [{ data: [riskCounts.critical, riskCounts.high, riskCounts.moderate, riskCounts.low],
        backgroundColor: ['rgba(239,68,68,0.85)','rgba(249,115,22,0.85)','rgba(234,179,8,0.85)','rgba(34,197,94,0.85)'],
        borderWidth: 0, hoverOffset: 6 }]
    },
    options: { responsive:true, maintainAspectRatio:false, cutout:'68%',
      plugins:{ legend:{ position:'right', labels:{ boxWidth:10, padding:14 } } } }
  });

  // Species chart
  const spData = [82, 74, 65, 58, 47, 39];
  new Chart(document.getElementById('speciesChart'), {
    type: 'bar',
    data: {
      labels: SPECIES,
      datasets: [{ label: 'Vulnerability Index', data: spData,
        backgroundColor: SPECIES.map((_,i) => `hsla(${110+i*20},70%,55%,0.75)`),
        borderRadius: 4, borderSkipped: false }]
    },
    options: { responsive:true, maintainAspectRatio:false, indexAxis:'y',
      plugins:{ legend:{ display:false } },
      scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' }, max:100 }, y:{ grid:{ display:false } } } }
  });

  // Hourly risk
  const hours = Array.from({length:24},(_,i)=>i+':00');
  const hourlyRisk = [0.12,0.10,0.08,0.09,0.11,0.14,0.16,0.18,0.20,0.19,0.17,0.16,
                      0.18,0.20,0.19,0.21,0.24,0.28,0.35,0.42,0.48,0.44,0.38,0.28];
  new Chart(document.getElementById('hourlyChart'), {
    type: 'line',
    data: {
      labels: hours,
      datasets: [{ label: 'Avg Risk', data: hourlyRisk,
        borderColor: CHART_COLORS.accent,
        backgroundColor: 'rgba(74,222,128,0.1)',
        fill: true, tension: 0.5, borderWidth: 2, pointRadius: 0 }]
    },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ display:false } },
      scales:{ y:{ grid:{ color:'rgba(255,255,255,0.05)' } }, x:{ ticks:{ maxTicksLimit:8 }, grid:{ display:false } } } }
  });

  // Seasonal
  new Chart(document.getElementById('seasonChart'), {
    type: 'radar',
    data: {
      labels: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      datasets: [
        { label: 'Risk Index 2024', data: [0.4,0.35,0.3,0.28,0.45,0.6,0.55,0.65,0.75,0.7,0.8,0.6],
          borderColor: CHART_COLORS.accent, backgroundColor: 'rgba(74,222,128,0.08)', pointRadius:3, borderWidth:2 },
        { label: 'Risk Index 2023', data: [0.38,0.32,0.28,0.25,0.4,0.55,0.5,0.6,0.68,0.64,0.72,0.55],
          borderColor: CHART_COLORS.blue, backgroundColor: 'rgba(56,189,248,0.05)', pointRadius:3, borderWidth:1.5, borderDash:[4,3] }
      ]
    },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:'bottom', labels:{ boxWidth:10, padding:12 } } },
      scales:{ r:{ grid:{ color:'rgba(255,255,255,0.08)' }, ticks:{ display:false }, pointLabels:{ font:{ size:9 } } } } }
  });
}

function animateNum(id, target) {
  let current = 0;
  const el = document.getElementById(id);
  const step = Math.max(1, Math.ceil(target / 30));
  const iv = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(iv);
  }, 40);
}

// ============================================================
// 4. MAP SECTION
// ============================================================
let mapInstance = null;
let mapMarkers = [];
let miniShapChartInst = null;

function initMap() {
  if (mapInstance) return;
  mapInstance = L.map('map-container', { zoomControl: true }).setView([12.1, 77.4], 9);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OSM',
    className: 'map-tiles'
  }).addTo(mapInstance);

  // Style tiles dark
  const style = document.createElement('style');
  style.textContent = '.map-tiles { filter: invert(1) hue-rotate(180deg) brightness(0.7) saturate(0.5); }';
  document.head.appendChild(style);

  renderMapMarkers('risk');
  renderZoneSummary();
}

function riskColor(r) {
  if (r > 0.75) return '#ef4444';
  if (r > 0.5)  return '#f97316';
  if (r > 0.25) return '#eab308';
  return '#22c55e';
}

function renderMapMarkers(layer) {
  mapMarkers.forEach(m => m.remove());
  mapMarkers = [];

  SEGMENTS.forEach(seg => {
    let color = riskColor(seg.risk);
    let radius = 8 + seg.risk * 14;
    if (layer === 'emerging' && !EMERGING.includes(seg)) return;
    if (layer === 'incidents') { color = '#38bdf8'; radius = 5 + seg.historical_incidents * 1.5; }

    const marker = L.circleMarker([seg.lat, seg.lng], {
      radius, color, fillColor: color, fillOpacity: 0.55,
      weight: 1.5, opacity: 0.9
    }).addTo(mapInstance);

    if (EMERGING.includes(seg)) {
      L.circleMarker([seg.lat, seg.lng], {
        radius: radius + 6, color: '#fb923c',
        fillOpacity: 0, weight: 1.5, opacity: 0.6,
        dashArray: '4 3'
      }).addTo(mapInstance);
    }

    marker.on('click', () => showSegmentDetail(seg));
    marker.bindTooltip(`<b>${seg.id}</b><br>Risk: ${(seg.risk*100).toFixed(0)}%`, {
      className: 'map-tooltip', sticky: true
    });
    mapMarkers.push(marker);
  });
}

function showSegmentDetail(seg) {
  document.getElementById('map-select-prompt').style.display = 'none';
  document.getElementById('segment-info').style.display = 'block';
  document.getElementById('seg-id').textContent = `${seg.id} — ${seg.zone} Zone`;

  const bar = document.getElementById('seg-risk-bar');
  bar.style.width = (seg.risk * 100) + '%';
  bar.style.background = riskColor(seg.risk);
  document.getElementById('seg-risk-val').textContent = (seg.risk * 100).toFixed(1) + '%';
  document.getElementById('seg-risk-val').style.color = riskColor(seg.risk);

  const feats = document.getElementById('seg-features');
  feats.innerHTML = [
    ['Water (km)', seg.water_prox],
    ['Vegetation', seg.vegetation + '%'],
    ['Speed Limit', seg.speed + ' km/h'],
    ['Traffic', seg.traffic + '/hr'],
    ['Migration Idx', seg.migration],
    ['Night Ratio', seg.night_ratio]
  ].map(([l,v]) => `<div class="seg-feature-item"><div class="seg-feat-label">${l}</div><div class="seg-feat-val">${v}</div></div>`).join('');

  // Mini SHAP chart
  if (miniShapChartInst) miniShapChartInst.destroy();
  const topShap = FEATURES.map((f,i) => ({ f, v: seg.shap[i] }))
    .sort((a,b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 5);
  miniShapChartInst = new Chart(document.getElementById('miniShapChart'), {
    type: 'bar',
    data: {
      labels: topShap.map(x => x.f.split(' ')[0]),
      datasets: [{ data: topShap.map(x => x.v),
        backgroundColor: topShap.map(x => x.v > 0 ? 'rgba(239,68,68,0.7)' : 'rgba(34,197,94,0.7)'),
        borderRadius: 3, borderSkipped: false }]
    },
    options: { responsive:true, maintainAspectRatio:false, indexAxis:'y',
      plugins:{ legend:{ display:false } },
      scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' } }, y:{ grid:{ display:false }, ticks:{ font:{ size:9 } } } } }
  });
}

function renderZoneSummary() {
  const zoneRisks = {};
  ZONES.forEach(z => { zoneRisks[z] = { total:0, count:0 }; });
  SEGMENTS.forEach(s => { zoneRisks[s.zone].total += s.risk; zoneRisks[s.zone].count++; });
  const list = document.getElementById('zone-summary-list');
  list.innerHTML = ZONES.map(z => {
    const avg = zoneRisks[z].total / zoneRisks[z].count;
    const pct = (avg * 100).toFixed(0);
    return `<div class="zone-item">
      <span class="zone-name">${z}</span>
      <div class="zone-bar-wrap"><div class="zone-bar" style="width:${pct}%;background:${riskColor(avg)}"></div></div>
      <span class="zone-count">${pct}% avg</span>
    </div>`;
  }).join('');
}

// ============================================================
// 5. HOTSPOTS SECTION
// ============================================================
function initHotspots() {
  const container = document.getElementById('hotspot-cards');
  const whyTexts = [
    `Vegetation density <strong>(${EMERGING[0]?.vegetation}%)</strong> combined with low water proximity and high seasonal migration index closely matches confirmed high-risk profiles in the Northern corridor.`,
    `Night traffic ratio of <strong>${EMERGING[1]?.night_ratio}</strong> exceeds corridor threshold. Proximity to forest water body at <strong>${EMERGING[1]?.nearest_water}km</strong> creates dusk movement corridors.`,
    `Speed limit of <strong>${EMERGING[2]?.speed} km/h</strong> with high traffic volume on a curved road section near dense forest cover. Slope of <strong>${EMERGING[2]?.slope}°</strong> reduces driver reaction time.`
  ];

  container.innerHTML = EMERGING.map((seg, idx) => `
    <div class="hotspot-card">
      <div class="hotspot-card-top">
        <div class="hotspot-new-badge">EMERGING THREAT</div>
        <div class="hotspot-card-id">${seg.id}</div>
        <div class="hotspot-card-loc">${seg.zone} Zone · ${seg.lat.toFixed(4)}°N, ${seg.lng.toFixed(4)}°E</div>
        <div class="hotspot-score">${(seg.risk*100).toFixed(1)}%</div>
        <div class="hotspot-score-label">Predicted Risk Probability</div>
      </div>
      <div class="hotspot-card-body">
        <div class="hotspot-why">${whyTexts[idx]}</div>
        <div class="hotspot-features">
          ${[
            ['Historical Incidents', seg.historical_incidents + ' (low)'],
            ['Vegetation Density', seg.vegetation + '%'],
            ['Migration Index', seg.migration],
            ['Water Proximity', seg.water_prox + ' km'],
            ['Speed Limit', seg.speed + ' km/h'],
            ['Night Traffic Ratio', seg.night_ratio],
          ].map(([k,v]) => `<div class="hotspot-feat-row"><span class="hotspot-feat-name">${k}</span><span class="hotspot-feat-val">${v}</span></div>`).join('')}
        </div>
      </div>
    </div>
  `).join('');

  // Comparison chart
  const confirmedHigh = SEGMENTS.filter(s => s.riskLevel === 'critical' || s.riskLevel === 'high').slice(0,3);
  const labels = ['Water Prox','Vegetation','Traffic','Migration','Night Ratio','Forest Cover'];
  const confirmed_avg = labels.map((_, i) => {
    const keys = ['water_prox','vegetation','traffic','migration','night_ratio','forest_cover'];
    return +(confirmedHigh.reduce((a,s) => a + s[keys[i]], 0) / confirmedHigh.length).toFixed(2);
  });
  const emerging_avg = labels.map((_, i) => {
    const keys = ['water_prox','vegetation','traffic','migration','night_ratio','forest_cover'];
    return +(EMERGING.reduce((a,s) => a + s[keys[i]], 0) / EMERGING.length).toFixed(2);
  });

  new Chart(document.getElementById('hotspotCompareChart'), {
    type: 'radar',
    data: {
      labels,
      datasets: [
        { label: 'Confirmed High-Risk (avg)', data: confirmed_avg,
          borderColor: CHART_COLORS.critical, backgroundColor: 'rgba(239,68,68,0.1)',
          borderWidth: 2, pointRadius: 4 },
        { label: 'Emerging Hotspots (avg)', data: emerging_avg,
          borderColor: CHART_COLORS.warm, backgroundColor: 'rgba(251,146,60,0.1)',
          borderWidth: 2, pointRadius: 4, borderDash: [5,3] }
      ]
    },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:'top', labels:{ boxWidth:10, padding:14 } } },
      scales:{ r:{ grid:{ color:'rgba(255,255,255,0.08)' }, ticks:{ display:false }, pointLabels:{ font:{ size:11 } } } } }
  });
}

// ============================================================
// 6. SHAP SECTION
// ============================================================
let globalShapChart, beeswarmChart, waterfallChart, interactionChart;

function initShap() {
  // Global SHAP — mean absolute SHAP per feature
  const globalShapValues = FEATURES.map((_, i) =>
    +(SEGMENTS.reduce((sum, s) => sum + Math.abs(s.shap[i]), 0) / SEGMENTS.length * 1.8).toFixed(4)
  );
  const featureOrder = globalShapValues.map((v,i) => ({v,i})).sort((a,b) => b.v - a.v);

  globalShapChart = new Chart(document.getElementById('globalShapChart'), {
    type: 'bar',
    data: {
      labels: featureOrder.map(x => FEATURES[x.i]),
      datasets: [{ label: 'Mean |SHAP| Value',
        data: featureOrder.map(x => x.v),
        backgroundColor: featureOrder.map((_, i) => `hsla(${130 - i*12},70%,55%,0.75)`),
        borderRadius: 4, borderSkipped: false }]
    },
    options: { responsive:true, maintainAspectRatio:false, indexAxis:'y',
      plugins:{ legend:{ display:false } },
      scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' } }, y:{ grid:{ display:false }, ticks:{ font:{ size:10 } } } } }
  });

  // Beeswarm simulation — scatter approximation
  const beeData = FEATURES.slice(0, 6).map((f, i) => ({
    label: f,
    data: SEGMENTS.slice(0, 30).map(s => ({ x: s.shap[i], y: i + (Math.random()-0.5)*0.5 }))
  }));
  beeswarmChart = new Chart(document.getElementById('beeswarmChart'), {
    type: 'scatter',
    data: { datasets: beeData.map((d, i) => ({
      label: d.label,
      data: d.data,
      backgroundColor: d.data.map(p => p.x > 0 ? 'rgba(239,68,68,0.55)' : 'rgba(34,197,94,0.55)'),
      pointRadius: 5, borderWidth: 0
    })) },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ display:false },
        tooltip:{ callbacks:{ label: ctx => `SHAP: ${ctx.parsed.x.toFixed(3)}` } } },
      scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' }, title:{ display:true, text:'SHAP Value', color:'#5a7080' } },
        y:{ ticks:{ callback: (v) => FEATURES[Math.round(v)]?.split(' ')[0] || '', font:{ size:9 } }, grid:{ color:'rgba(255,255,255,0.05)' } } } }
  });

  // Plain-language explainer cards
  const explainers = [
    { name: 'Seasonal Migration', impact: '+0.152', desc: 'Peak migration months dramatically increase crossing probability. Animals follow ancestral routes regardless of traffic.' },
    { name: 'Vegetation Density', impact: '+0.128', desc: 'Dense forest cover adjacent to roads increases edge-habitat crossings. Animals are drawn to road corridors.' },
    { name: 'Water Proximity', impact: '+0.118', desc: 'Segments within 1km of water sources see nightly movement spikes, especially deer and elephant herds.' },
    { name: 'Night Traffic Ratio', impact: '+0.092', desc: 'High nighttime traffic volume coincides with peak animal activity hours, increasing collision probability.' },
    { name: 'Traffic Volume', impact: '+0.081', desc: 'Higher overall volume reduces animals\' ability to safely cross, but increases collision severity when crossings occur.' },
    { name: 'Speed Limit', impact: '+0.074', desc: 'Higher speed limits correlate with fatal incidents. Driver reaction time is insufficient at >60 km/h.' },
    { name: 'Forest Cover Radius', impact: '+0.060', desc: 'Larger forested areas nearby suggest more resident wildlife populations and therefore more crossing attempts.' },
    { name: 'Road Curvature', impact: '−0.032', desc: 'Curved segments reduce driver visibility but also reduce vehicle speeds naturally, partially mitigating risk.' },
  ];
  const colors = ['#ef4444','#f97316','#eab308','#fb923c','#22c55e','#38bdf8','#a78bfa','#6ee7b7'];
  document.getElementById('shap-explainer-grid').innerHTML = explainers.map((e, i) => `
    <div class="shap-explain-item" style="border-color:${colors[i]}">
      <div class="shap-explain-rank">RANK #${i+1}</div>
      <div class="shap-explain-name">${e.name}</div>
      <div class="shap-explain-impact" style="color:${colors[i]}">${e.impact} avg impact</div>
      <div class="shap-explain-desc">${e.desc}</div>
    </div>
  `).join('');

  // Local segment dropdown
  const sel = document.getElementById('local-segment-select');
  sel.innerHTML = SEGMENTS.map(s =>
    `<option value="${s.id}">${s.id} — ${s.zone} (Risk: ${(s.risk*100).toFixed(0)}%)</option>`
  ).join('');
  sel.addEventListener('change', () => renderLocalShap(sel.value));
  renderLocalShap(sel.value);

  // Interaction heatmap
  const interData = FEATURES.slice(0,6).map((f1, i) =>
    FEATURES.slice(0,6).map((f2, j) => +(Math.sin((i+1)*(j+1)*0.7)*0.3 + Math.cos((i-j)*1.2)*0.2).toFixed(3))
  );
  interactionChart = new Chart(document.getElementById('interactionChart'), {
    type: 'scatter',
    data: { datasets: [{ data: [] }] }, // replaced by custom rendering below
  });
  renderInteractionMatrix();
}

function renderInteractionMatrix() {
  const canvas = document.getElementById('interactionChart');
  const ctx = canvas.getContext('2d');
  const feats = FEATURES.slice(0,6);
  const N = feats.length;
  const matrix = feats.map((_, i) =>
    feats.map((_, j) => +(Math.sin((i+1)*(j+1)*0.7)*0.35 + Math.cos((i-j)*1.1)*0.25).toFixed(3))
  );

  canvas.width = canvas.parentElement.offsetWidth;
  canvas.height = 280;
  const W = canvas.width, H = canvas.height;
  const cellW = (W - 120) / N, cellH = (H - 80) / N;

  ctx.fillStyle = '#141c22';
  ctx.fillRect(0, 0, W, H);

  matrix.forEach((row, i) => {
    row.forEach((val, j) => {
      const x = 120 + j * cellW, y = 40 + i * cellH;
      const alpha = Math.abs(val);
      ctx.fillStyle = val > 0 ? `rgba(239,68,68,${alpha})` : `rgba(34,197,94,${alpha})`;
      ctx.fillRect(x+1, y+1, cellW-2, cellH-2);

      ctx.fillStyle = '#8fa3b3';
      ctx.font = '9px DM Mono';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.toFixed(2), x + cellW/2, y + cellH/2);
    });
    // Row label
    ctx.fillStyle = '#8fa3b3';
    ctx.font = '10px DM Mono';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(feats[i].split(' ')[0], 114, 40 + i * cellH + cellH/2);
  });
  feats.forEach((f, j) => {
    ctx.fillStyle = '#8fa3b3';
    ctx.font = '10px DM Mono';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.save();
    ctx.translate(120 + j * cellW + cellW/2, 36);
    ctx.rotate(-Math.PI/4);
    ctx.fillText(f.split(' ')[0], 0, 0);
    ctx.restore();
  });
}

let currentWaterfall = null;
function renderLocalShap(segId) {
  const seg = SEGMENTS.find(s => s.id === segId);
  if (!seg) return;

  document.getElementById('local-segment-desc').textContent =
    `Segment ${seg.id} in the ${seg.zone} Zone. Predicted risk: ${(seg.risk*100).toFixed(1)}%. Here are the specific feature contributions driving this score.`;

  const items = FEATURES.map((f,i) => ({ f, v: seg.shap[i] }))
    .sort((a,b) => Math.abs(b.v) - Math.abs(a.v));

  if (currentWaterfall) currentWaterfall.destroy();
  currentWaterfall = new Chart(document.getElementById('waterfallChart'), {
    type: 'bar',
    data: {
      labels: items.map(x => x.f.split('(')[0].trim()),
      datasets: [{ label: 'SHAP Value',
        data: items.map(x => x.v),
        backgroundColor: items.map(x => x.v > 0 ? 'rgba(239,68,68,0.75)' : 'rgba(34,197,94,0.75)'),
        borderRadius: 4, borderSkipped: false }]
    },
    options: { responsive:true, maintainAspectRatio:false, indexAxis:'y',
      plugins:{ legend:{ display:false },
        annotation: { annotations: { line: { type:'line', x:0, borderColor:'rgba(255,255,255,0.2)', borderWidth:1 } } }
      },
      scales:{ x:{ grid:{ color:'rgba(255,255,255,0.05)' }, title:{ display:true, text:'← Reduces Risk | Increases Risk →', color:'#5a7080' } },
        y:{ grid:{ display:false }, ticks:{ font:{ size:9 } } } } }
  });

  // Factor cards
  document.getElementById('local-factor-cards').innerHTML = items.slice(0,6).map(item => {
    const pos = item.v > 0;
    return `<div class="factor-card" style="border-color:${pos ? '#ef4444' : '#22c55e'}">
      <div class="factor-left">
        <div class="factor-name">${item.f.split('(')[0].trim()}</div>
        <div class="factor-val">${pos ? 'Increases risk' : 'Reduces risk'}</div>
      </div>
      <div class="factor-right">
        <div class="factor-shap ${pos ? 'factor-pos' : 'factor-neg'}">${item.v > 0 ? '+' : ''}${item.v.toFixed(3)}</div>
        <div class="factor-dir ${pos ? 'factor-pos' : 'factor-neg'}">${pos ? '▲ RISK UP' : '▼ RISK DOWN'}</div>
      </div>
    </div>`;
  }).join('');
}

// ============================================================
// 7. FORECAST SECTION
// ============================================================
let simChart = null;
function initForecast() {
  const days = Array.from({length:90},(_,i)=> `Day ${i+1}`);
  const step = 5; // sample every 5 days for display
  const displayDays = days.filter((_,i) => i % step === 0);

  // Forecast chart for 3 emerging hotspots
  const colors = [CHART_COLORS.critical, CHART_COLORS.warm, CHART_COLORS.blue];
  const datasets = EMERGING.map((seg, idx) => {
    const base = seg.risk;
    const data = displayDays.map((_, i) => {
      const trend = 0.003 * i;
      const noise = (Math.sin(i * 1.3 + idx) * 0.04);
      return +(Math.min(0.97, base + trend + noise)).toFixed(3);
    });
    return { label: seg.id, data, borderColor: colors[idx],
      backgroundColor: 'transparent', tension: 0.4, borderWidth: 2.5, pointRadius: 3,
      pointBackgroundColor: colors[idx] };
  });

  new Chart(document.getElementById('forecastChart'), {
    type: 'line',
    data: { labels: displayDays, datasets },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:'top' } },
      scales:{ y:{ min:0, max:1, grid:{ color:'rgba(255,255,255,0.05)' },
        title:{ display:true, text:'Risk Probability', color:'#5a7080' } },
        x:{ grid:{ display:false }, ticks:{ maxTicksLimit:10 } } } }
  });

  // Trajectory — all zones
  const zoneData = ZONES.map((z, zi) => {
    const zSegs = SEGMENTS.filter(s => s.zone === z);
    const avg = zSegs.reduce((a,s) => a+s.risk, 0) / zSegs.length;
    return { label: z,
      data: displayDays.map((_,i) => +(avg + 0.002*i + Math.sin(i*0.8+zi)*0.02).toFixed(3)),
      borderColor: `hsl(${100+zi*30},65%,55%)`, backgroundColor: 'transparent',
      tension:0.4, borderWidth:2, pointRadius:0 };
  });

  new Chart(document.getElementById('trajectoryChart'), {
    type: 'line',
    data: { labels: displayDays, datasets: zoneData },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:'top' } },
      scales:{ y:{ grid:{ color:'rgba(255,255,255,0.05)' } }, x:{ grid:{ display:false }, ticks:{ maxTicksLimit:10 } } } }
  });

  // Simulator
  const simParams = [
    { key:'vegetation', label:'Vegetation Density', min:20, max:100, val:60, unit:'%' },
    { key:'migration',  label:'Migration Index',    min:0,  max:1,   val:0.5, step:0.01, unit:'' },
    { key:'traffic',    label:'Traffic Volume',     min:100, max:2000, val:800, unit:'/hr' },
    { key:'speed',      label:'Speed Limit',        min:30, max:100, val:60, unit:'km/h' },
  ];

  const grid = document.getElementById('simulator-grid');
  grid.innerHTML = simParams.map(p => `
    <div class="sim-control">
      <div class="sim-label-text">${p.label}</div>
      <input type="range" class="sim-slider" id="sim-${p.key}"
        min="${p.min}" max="${p.max}" value="${p.val}" step="${p.step||1}">
      <div class="sim-val" id="sim-val-${p.key}">${p.val}${p.unit}</div>
    </div>
  `).join('');

  simParams.forEach(p => {
    const input = document.getElementById(`sim-${p.key}`);
    const valEl = document.getElementById(`sim-val-${p.key}`);
    input.addEventListener('input', () => {
      valEl.textContent = input.value + p.unit;
      updateSimulator(simParams);
    });
  });

  updateSimulator(simParams);
}

function updateSimulator(params) {
  const vals = {};
  params.forEach(p => { vals[p.key] = parseFloat(document.getElementById(`sim-${p.key}`).value); });

  const targetSegs = SEGMENTS.slice(0, 10);
  const container = document.getElementById('sim-segments');
  container.innerHTML = targetSegs.map(seg => {
    let risk = seg.risk;
    risk += (vals.vegetation / 100 - seg.vegetation / 100) * 0.15;
    risk += (vals.migration - seg.migration) * 0.12;
    risk += (vals.traffic / 2000 - seg.traffic / 2000) * 0.10;
    risk += ((vals.speed - 40) / 60 - (seg.speed - 40) / 60) * 0.08;
    risk = Math.max(0.01, Math.min(0.98, risk));
    const col = riskColor(risk);
    return `<div class="sim-seg">
      <div class="sim-seg-id">${seg.id}</div>
      <div class="sim-seg-score" style="color:${col}">${(risk*100).toFixed(0)}%</div>
    </div>`;
  }).join('');
}

// ============================================================
// 8. SEGMENTS TABLE
// ============================================================
let tableData = [...SEGMENTS];
let currentPage = 1;
const PAGE_SIZE = 15;
let sortKey = 'risk', sortDir = -1;

function initSegmentsTable() {
  renderTable();

  document.getElementById('table-search').addEventListener('input', () => {
    currentPage = 1; renderTable();
  });
  document.getElementById('risk-filter').addEventListener('change', () => {
    currentPage = 1; renderTable();
  });
  document.getElementById('zone-filter').addEventListener('change', () => {
    currentPage = 1; renderTable();
  });

  document.querySelectorAll('.data-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const k = th.dataset.sort;
      if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = -1; }
      renderTable();
    });
  });

  document.getElementById('exportBtn').addEventListener('click', exportCSV);
}

function renderTable() {
  const query = document.getElementById('table-search').value.toLowerCase();
  const riskF = document.getElementById('risk-filter').value;
  const zoneF = document.getElementById('zone-filter').value;

  let filtered = SEGMENTS.filter(s => {
    if (riskF && s.riskLevel !== riskF) return false;
    if (zoneF && s.zone !== zoneF) return false;
    if (query) return s.id.toLowerCase().includes(query) || s.zone.toLowerCase().includes(query) || s.riskLevel.toLowerCase().includes(query);
    return true;
  });

  filtered.sort((a, b) => {
    const av = a[sortKey] ?? 0, bv = b[sortKey] ?? 0;
    return typeof av === 'string' ? av.localeCompare(bv) * sortDir : (av - bv) * sortDir;
  });

  tableData = filtered;
  const total = filtered.length;
  const pages = Math.ceil(total / PAGE_SIZE);
  const start = (currentPage - 1) * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  const tbody = document.getElementById('segments-tbody');
  tbody.innerHTML = slice.map(s => {
    const trendIcon = s.trend === 'up' ? '<span class="trend-up">▲</span>' :
                      s.trend === 'down' ? '<span class="trend-down">▼</span>' :
                      '<span class="trend-stable">◆</span>';
    return `<tr>
      <td style="font-family:var(--font-mono);color:var(--text)">${s.id}</td>
      <td>${s.zone}</td>
      <td style="font-family:var(--font-display);font-weight:700;color:${riskColor(s.risk)}">${(s.risk*100).toFixed(1)}%</td>
      <td><span class="risk-badge risk-${s.riskLevel}">${s.riskLevel.toUpperCase()}</span></td>
      <td style="font-family:var(--font-mono)">${s.historical_incidents}</td>
      <td>${s.vegetation}%</td>
      <td>${s.water_prox} km</td>
      <td>${s.speed} km/h</td>
      <td>${s.traffic}/hr</td>
      <td>${trendIcon}</td>
      <td><button class="action-btn" onclick="jumpToSegment('${s.id}')">Inspect</button></td>
    </tr>`;
  }).join('');

  document.getElementById('table-count').textContent = `${total} segments`;

  // Pagination
  const pg = document.getElementById('pagination');
  pg.innerHTML = '';
  for (let i = 1; i <= Math.min(pages, 6); i++) {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
    btn.textContent = i;
    btn.onclick = () => { currentPage = i; renderTable(); };
    pg.appendChild(btn);
  }
}

function jumpToSegment(id) {
  navigateTo('shap');
  setTimeout(() => {
    const sel = document.getElementById('local-segment-select');
    if (sel) { sel.value = id; renderLocalShap(id); }
    document.querySelector('[data-tab="local"]').click();
  }, 300);
}

function exportCSV() {
  const headers = ['ID','Zone','Risk Score','Risk Level','Incidents','Vegetation','Water Prox','Speed','Traffic','Trend'];
  const rows = tableData.map(s => [s.id, s.zone, s.risk, s.riskLevel, s.historical_incidents,
    s.vegetation, s.water_prox, s.speed, s.traffic, s.trend].join(','));
  const blob = new Blob([headers.join(',') + '\n' + rows.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'wildguard_segments.csv'; a.click();
}

// ============================================================
// 9. ALERTS SECTION
// ============================================================
function initAlerts() {
  const alerts = [
    { type:'critical', title:'Critical Risk Elevation — SEG-007', detail:'Risk score exceeded 0.85 threshold. Vegetation corridor expansion detected.', time:'2 hrs ago' },
    { type:'critical', title:'New Emerging Hotspot Predicted', detail:`${EMERGING[0]?.id} flagged. Historical: 1 incident. Predicted rise to ${(EMERGING[0]?.risk*100).toFixed(0)}%.`, time:'6 hrs ago' },
    { type:'warn', title:'Seasonal Migration Window Opening', detail:'Northeast corridor entering peak migration (Oct–Dec). Risk index elevated by +0.18.', time:'1 day ago' },
    { type:'warn', title:'Speed Compliance Anomaly — SEG-023', detail:'Traffic monitoring shows 34% of vehicles exceeding posted 60km/h limit.', time:'2 days ago' },
    { type:'info', title:'Model Retrained Successfully', detail:'XGBoost v2.1 retrained on Q3 data. AUC-ROC improved from 0.89 to 0.914.', time:'3 days ago' },
    { type:'info', title:'Infrastructure Inspection Due', detail:'SEG-015 underpass capacity assessment scheduled. 3 wildlife cameras offline.', time:'5 days ago' },
  ];

  const dotColors = { critical: '#ef4444', warn: '#fb923c', info: '#38bdf8' };
  document.getElementById('alert-list').innerHTML = alerts.map(a => `
    <div class="alert-item alert-${a.type}">
      <div class="alert-dot" style="background:${dotColors[a.type]}"></div>
      <div class="alert-body">
        <div class="alert-title">${a.title}</div>
        <div class="alert-detail">${a.detail}</div>
        <div class="alert-time">${a.time}</div>
      </div>
    </div>
  `).join('');
  document.getElementById('alert-count-badge').textContent = alerts.filter(a=>a.type==='critical').length + ' Critical';

  const recs = [
    { title:'Install Wildlife Underpasses', detail:`Priority segments: ${EMERGING.map(e=>e.id).join(', ')}. Underpasses at 500m intervals recommended based on SHAP water proximity analysis.`, priority:'URGENT', color:'#ef4444' },
    { title:'Deploy Variable Speed Signage', detail:'Segments with speed limits >60 km/h and night traffic ratio >0.4 require dynamic speed reduction during dusk/dawn windows.', priority:'HIGH', color:'#f97316' },
    { title:'Install Roadside Wildlife Fencing', detail:'SEG-007, SEG-014, SEG-031 show vegetation density >85% at road margins. Channel crossings to underpasses.', priority:'HIGH', color:'#f97316' },
    { title:'Augment Camera Trap Network', detail:'3 cameras offline in Northern Zone. AI-powered cameras with real-time alert integration needed for continuous monitoring.', priority:'MODERATE', color:'#eab308' },
    { title:'Launch Driver Awareness Campaign', detail:'Night traffic corridors in Central Zone require signage and speed calming every 200m between 18:00–06:00.', priority:'MODERATE', color:'#eab308' },
  ];

  document.getElementById('recommendations-list').innerHTML = recs.map((r, i) => `
    <div class="rec-item" style="border-color:${r.color}">
      <div class="rec-num">0${i+1}</div>
      <div>
        <div class="rec-title">${r.title}</div>
        <div class="rec-detail">${r.detail}</div>
        <div class="rec-priority" style="color:${r.color}">● ${r.priority}</div>
      </div>
    </div>
  `).join('');

  // Alert timeline
  const days30 = Array.from({length:30},(_,i)=>`Day ${i+1}`);
  new Chart(document.getElementById('alertTimelineChart'), {
    type: 'bar',
    data: {
      labels: days30,
      datasets: [
        { label: 'Critical', data: days30.map((_,i) => Math.floor(Math.random()*2 + (i>20?1:0))),
          backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 2 },
        { label: 'Warning', data: days30.map(() => Math.floor(Math.random()*3)),
          backgroundColor: 'rgba(251,146,60,0.6)', borderRadius: 2 },
        { label: 'Info', data: days30.map(() => Math.floor(Math.random()*4)),
          backgroundColor: 'rgba(56,189,248,0.5)', borderRadius: 2 }
      ]
    },
    options: { responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{ position:'top' } },
      scales:{ x:{ stacked:true, grid:{ display:false }, ticks:{ maxTicksLimit:10 } },
        y:{ stacked:true, grid:{ color:'rgba(255,255,255,0.05)' } } } }
  });
}

// ============================================================
// 10. NAVIGATION
// ============================================================
const PAGE_TITLES = {
  overview: 'Mission Overview',
  map: 'Predictive Risk Map',
  hotspots: 'Future Hotspot Forecast',
  shap: 'SHAP Explainability',
  forecast: 'Forecast Engine',
  segments: 'Segment Analysis',
  alerts: 'Alert System'
};

const initialized = {};

function navigateTo(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`section-${id}`)?.classList.add('active');
  document.querySelector(`[data-section="${id}"]`)?.classList.add('active');
  document.getElementById('page-title').textContent = PAGE_TITLES[id] || id;

  if (!initialized[id]) {
    initialized[id] = true;
    if (id === 'overview') initOverview();
    if (id === 'map') { setTimeout(initMap, 100); }
    if (id === 'hotspots') initHotspots();
    if (id === 'shap') initShap();
    if (id === 'forecast') initForecast();
    if (id === 'segments') initSegmentsTable();
    if (id === 'alerts') initAlerts();
  }
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    navigateTo(item.dataset.section);
    if (window.innerWidth < 900) {
      document.getElementById('sidebar').classList.remove('open');
    }
  });
});

// SHAP tabs
document.querySelectorAll('.shap-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.shap-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.shap-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`shap-${tab.dataset.tab}`)?.classList.add('active');
    if (tab.dataset.tab === 'interaction') setTimeout(renderInteractionMatrix, 50);
  });
});

// Map layer buttons
document.querySelectorAll('.map-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.map-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (mapInstance) renderMapMarkers(btn.dataset.layer);
  });
});

// Mobile sidebar
document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('open');
});

// Live clock
function updateClock() {
  document.getElementById('live-time').textContent = new Date().toLocaleTimeString();
}
setInterval(updateClock, 1000);
updateClock();

// Last run time
document.getElementById('last-run-time').textContent = new Date(Date.now() - 3600000).toLocaleTimeString();

// ============================================================
// 11. MODEL RUN MODAL
// ============================================================
const MODAL_STEPS = [
  'Loading environmental feature matrix',
  'Preprocessing topographic & traffic data',
  'Running XGBoost classification (v2.1)',
  'Computing SHAP explanations',
  'Generating risk probability scores',
  'Identifying emerging hotspot signatures',
  'Updating dashboard outputs',
];

document.getElementById('runModelBtn').addEventListener('click', () => {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.add('active');
  const stepsEl = document.getElementById('modal-steps');
  stepsEl.innerHTML = MODAL_STEPS.map((s, i) =>
    `<div class="modal-step" id="modal-step-${i}">
      <div class="step-icon" id="step-icon-${i}">○</div>
      <span>${s}</span>
    </div>`
  ).join('');

  let step = 0;
  const bar = document.getElementById('modal-bar');
  const status = document.getElementById('modal-status');

  function runStep() {
    if (step > 0) {
      document.getElementById(`modal-step-${step-1}`).classList.add('done');
      document.getElementById(`step-icon-${step-1}`).textContent = '✓';
    }
    if (step >= MODAL_STEPS.length) {
      bar.style.width = '100%';
      status.textContent = 'Prediction complete. Dashboard updated.';
      setTimeout(() => { overlay.classList.remove('active'); }, 1200);
      return;
    }
    document.getElementById(`modal-step-${step}`).classList.add('active-step');
    document.getElementById(`step-icon-${step}`).textContent = '▶';
    status.textContent = MODAL_STEPS[step];
    bar.style.width = ((step + 1) / MODAL_STEPS.length * 100) + '%';
    step++;
    setTimeout(runStep, 500 + Math.random() * 400);
  }
  runStep();
});

// ============================================================
// 12. INIT
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  navigateTo('overview');
});

// Expose for inline handlers
window.jumpToSegment = jumpToSegment;
window.navigateTo = navigateTo;
