

const COLOR = {
  black:  '#0a0a0a',
  dark:   '#333333',
  mid:    '#666666',
  grey:   '#999999',
  light:  '#cccccc',
  faint:  '#e6e6e6',
  pos:    '#16a34a',
  neg:    '#dc2626'
};

const GREY_SCALE = ['#0a0a0a', '#333333', '#555555', '#777777', '#909090', '#aaaaaa', '#c4c4c4', '#dddddd'];

/* ── CSV LOADER ──────────────────────────── */
function loadCSV(path) {
  return new Promise((resolve, reject) => {
    Papa.parse(path, {
      download: true,
      header: true,
      dynamicTyping: true,
      complete: r => resolve(r.data.filter(row => Object.values(row).some(v => v !== null && v !== ''))),
      error: reject
    });
  });
}

/* ── LINE / AREA CHART ───────────────────── */
function drawLineChart(selector, labels, values, color, yFormat) {
  const container = d3.select(selector);
  container.selectAll('*').remove();
  const node = container.node();
  const W = node.clientWidth || 360;
  const H = node.clientHeight || 150;
  const margin = { top: 8, right: 8, bottom: 22, left: 38 };
  const w = W - margin.left - margin.right;
  const h = H - margin.top - margin.bottom;

  const svg = container.append('svg').attr('width', W).attr('height', H);
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scalePoint().domain(labels).range([0, w]);
  const ext = d3.extent(values);
  const pad = (ext[1] - ext[0]) * 0.08 || ext[1] * 0.05;
  const y = d3.scaleLinear().domain([Math.max(0, ext[0] - pad), ext[1] + pad]).range([h, 0]);

  // y-axis grid
  g.append('g')
    .call(d3.axisLeft(y).ticks(4).tickFormat(yFormat).tickSize(-w))
    .call(ax => {
      ax.select('.domain').remove();
      ax.selectAll('line').attr('stroke', COLOR.faint).attr('stroke-dasharray', '2,3');
      ax.selectAll('text').attr('font-family', 'Inter').attr('font-size', '9px').attr('fill', COLOR.grey).attr('dx', '-2');
    });

  // x-axis
  const tickEvery = Math.ceil(labels.length / 7);
  g.append('g')
    .attr('transform', `translate(0,${h})`)
    .call(d3.axisBottom(x).tickValues(labels.filter((_, i) => i % tickEvery === 0 || i === labels.length - 1)).tickSize(0).tickPadding(6))
    .call(ax => {
      ax.select('.domain').attr('stroke', COLOR.faint);
      ax.selectAll('text').attr('font-family', 'Inter').attr('font-size', '9px').attr('fill', COLOR.grey);
    });

  // area + line
  const area = d3.area()
    .x((_, i) => x(labels[i]))
    .y0(h)
    .y1(d => y(d))
    .curve(d3.curveMonotoneX);

  const line = d3.line()
    .x((_, i) => x(labels[i]))
    .y(d => y(d))
    .curve(d3.curveMonotoneX);

  g.append('path').datum(values).attr('fill', color + '12').attr('d', area);
  g.append('path').datum(values).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 1.6).attr('d', line);

  // dots
  g.selectAll('circle')
    .data(values)
    .join('circle')
    .attr('cx', (_, i) => x(labels[i]))
    .attr('cy', d => y(d))
    .attr('r', 2)
    .attr('fill', color);
}

/* ── BAR CHART ───────────────────────────── */
function drawBarChart(selector, labels, values, colorFn, yFormat, dimSet) {
  const container = d3.select(selector);
  container.selectAll('*').remove();
  const node = container.node();
  const W = node.clientWidth || 360;
  const H = node.clientHeight || 150;
  const margin = { top: 8, right: 8, bottom: 22, left: 38 };
  const w = W - margin.left - margin.right;
  const h = H - margin.top - margin.bottom;

  const svg = container.append('svg').attr('width', W).attr('height', H);
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scaleBand().domain(labels).range([0, w]).padding(0.28);
  const y = d3.scaleLinear().domain([0, d3.max(values) * 1.08]).range([h, 0]);

  g.append('g')
    .call(d3.axisLeft(y).ticks(4).tickFormat(yFormat).tickSize(-w))
    .call(ax => {
      ax.select('.domain').remove();
      ax.selectAll('line').attr('stroke', COLOR.faint).attr('stroke-dasharray', '2,3');
      ax.selectAll('text').attr('font-family', 'Inter').attr('font-size', '9px').attr('fill', COLOR.grey).attr('dx', '-2');
    });

  const tickEvery = Math.ceil(labels.length / 8);
  g.append('g')
    .attr('transform', `translate(0,${h})`)
    .call(d3.axisBottom(x).tickValues(labels.filter((_, i) => i % tickEvery === 0 || i === labels.length - 1)).tickSize(0).tickPadding(6))
    .call(ax => {
      ax.select('.domain').attr('stroke', COLOR.faint);
      ax.selectAll('text').attr('font-family', 'Inter').attr('font-size', '9px').attr('fill', COLOR.grey);
    });

  g.selectAll('rect')
    .data(values)
    .join('rect')
    .attr('x', (_, i) => x(labels[i]))
    .attr('width', x.bandwidth())
    .attr('y', d => y(d))
    .attr('height', d => h - y(d))
    .attr('fill', (_, i) => colorFn(labels[i], i))
    .attr('opacity', (_, i) => (dimSet && dimSet.size && !dimSet.has(i)) ? 0.18 : 1)
    .style('transition', 'opacity .15s');
}

/* ── HORIZONTAL GROUPED BAR CHART (categorical) ─ */
function drawHorizontalBarChart(selector, labels, values, colorFn, yFormat) {
  const container = d3.select(selector);
  container.selectAll('*').remove();
  const node = container.node();
  const W = node.clientWidth || 360;
  const H = node.clientHeight || 150;
  const margin = { top: 8, right: 14, bottom: 22, left: 38 };
  const w = W - margin.left - margin.right;
  const h = H - margin.top - margin.bottom;

  const svg = container.append('svg').attr('width', W).attr('height', H);
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x = d3.scaleBand().domain(labels).range([0, w]).padding(0.32);
  const y = d3.scaleLinear().domain([0, d3.max(values) * 1.08]).range([h, 0]);

  g.append('g')
    .call(d3.axisLeft(y).ticks(4).tickFormat(yFormat).tickSize(-w))
    .call(ax => {
      ax.select('.domain').remove();
      ax.selectAll('line').attr('stroke', COLOR.faint).attr('stroke-dasharray', '2,3');
      ax.selectAll('text').attr('font-family', 'Inter').attr('font-size', '9px').attr('fill', COLOR.grey).attr('dx', '-2');
    });

  g.append('g')
    .attr('transform', `translate(0,${h})`)
    .call(d3.axisBottom(x).tickSize(0).tickPadding(6))
    .call(ax => {
      ax.select('.domain').attr('stroke', COLOR.faint);
      ax.selectAll('text').attr('font-family', 'Inter').attr('font-size', '9.5px').attr('fill', COLOR.txt2 || COLOR.mid);
    });

  g.selectAll('rect')
    .data(values)
    .join('rect')
    .attr('x', (_, i) => x(labels[i]))
    .attr('width', x.bandwidth())
    .attr('y', d => y(d))
    .attr('height', d => h - y(d))
    .attr('fill', (_, i) => colorFn(labels[i], i));
}

/* ── DONUT CHART ─────────────────────────── */
function drawDonut(selector, values, colors, dimSet) {
  const container = d3.select(selector);
  container.selectAll('*').remove();
  const node = container.node();
  const size = Math.min(node.clientWidth || 110, node.clientHeight || 110);

  const svg = container.append('svg').attr('width', size).attr('height', size);
  const radius = size / 2;
  const arc = d3.arc().innerRadius(radius * 0.62).outerRadius(radius * 0.96);
  const pie = d3.pie().value(d => d).sort(null)(values);

  const g = svg.append('g').attr('transform', `translate(${radius},${radius})`);
  g.selectAll('path')
    .data(pie)
    .join('path')
    .attr('d', arc)
    .attr('fill', (_, i) => colors[i])
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5)
    .attr('opacity', (_, i) => (dimSet && dimSet.size && !dimSet.has(i)) ? 0.18 : 1)
    .style('transition', 'opacity .15s');
}

/* ── PIE CHART ───────────────────────────── */
function drawPie(selector, values, colors) {
  const container = d3.select(selector);
  container.selectAll('*').remove();
  if (!values.length) return;
  const node = container.node();
  const size = Math.min(node.clientWidth || 160, node.clientHeight || 160);

  const svg = container.append('svg').attr('width', size).attr('height', size);
  const radius = size / 2;
  const arc = d3.arc().innerRadius(0).outerRadius(radius * 0.95);
  const pie = d3.pie().value(d => d).sort(null)(values);

  const g = svg.append('g').attr('transform', `translate(${radius},${radius})`);
  g.selectAll('path')
    .data(pie)
    .join('path')
    .attr('d', arc)
    .attr('fill', (_, i) => colors[i])
    .attr('stroke', '#fff')
    .attr('stroke-width', 1.5);
}

/* ── LEGEND BUILDER ──────────────────────── */
function buildLegend(containerId, labels, values, colors, total, onClick, activeSet) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  labels.forEach((label, i) => {
    const pct = ((values[i] / total) * 100).toFixed(1);
    const row = document.createElement('div');
    row.className = 'legend-row' + (onClick ? ' clickable' : '');
    if (activeSet && activeSet.size && !activeSet.has(i)) row.classList.add('off');
    row.innerHTML = `
      <div class="legend-sw" style="background:${colors[i]}"></div>
      <div class="legend-label">${label}</div>
      <div class="legend-val">${values[i].toLocaleString()} <span class="legend-pct">(${pct}%)</span></div>
    `;
    if (onClick) row.addEventListener('click', () => onClick(i));
    el.appendChild(row);
  });
}

/* ── PIE LEGEND (compact horizontal) ─────── */
function buildPieLegend(containerId, labels, colors, onClick, hiddenSet) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  labels.forEach((label, i) => {
    const item = document.createElement('div');
    item.className = 'filter-pill' + (hiddenSet && hiddenSet.has(label) ? ' off' : '');
    item.innerHTML = `<div class="legend-sw" style="background:${colors[i]}"></div><span>${label}</span>`;
    if (onClick) item.addEventListener('click', () => onClick(label));
    el.appendChild(item);
  });
}

/* ── HORIZONTAL BAR LIST (jurisdictions) ─── */
function buildHBarList(containerId, labels, values, colors, total) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  if (!labels.length) { el.innerHTML = '<div style="font-size:11px;color:var(--txt3);padding:8px 0;">No jurisdictions selected.</div>'; return; }
  const grandTotal = total !== undefined ? total : d3.sum(values);
  const max = d3.max(values);
  labels.forEach((label, i) => {
    const pct = ((values[i] / grandTotal) * 100).toFixed(1);
    const widthPct = ((values[i] / max) * 100).toFixed(1);
    const row = document.createElement('div');
    row.className = 'hbar-row';
    row.innerHTML = `
      <div class="hbar-label">${label}</div>
      <div class="hbar-track"><div class="hbar-fill" style="width:${widthPct}%; background:${colors[i]};">${values[i].toLocaleString()}</div></div>
      <div class="hbar-pct">${pct}%</div>
    `;
    el.appendChild(row);
  });
}

/* ── RANKED BAR LIST (age groups) ────────── */
function buildRankList(containerId, labels, values, colors) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  const sorted = labels.map((l, i) => ({ label: l, value: values[i], color: colors[i] }))
    .sort((a, b) => b.value - a.value);
  const max = sorted[0].value;
  sorted.forEach(item => {
    const widthPct = ((item.value / max) * 100).toFixed(1);
    const row = document.createElement('div');
    row.className = 'rank-row';
    row.innerHTML = `
      <div class="rank-label">${item.label}</div>
      <div class="rank-track"><div class="rank-fill" style="width:${widthPct}%; background:${item.color};"></div></div>
      <div class="rank-val">${item.value.toLocaleString()}</div>
    `;
    el.appendChild(row);
  });
}

/* ═══════════════════════════════════════════
   SORTABLE / FILTERABLE TABLES — global state
═══════════════════════════════════════════ */
const TABLES = {};   // tableKey -> { rows, originalOrder, sortCol, sortDir, render }

function registerTable(key, rows, render) {
  TABLES[key] = { rows, originalOrder: rows.slice(), sortCol: null, sortDir: 1, render };
  render(rows);
}

function sortTable(key, col) {
  const t = TABLES[key];
  if (!t) return;
  if (t.sortCol === col) {
    t.sortDir = -t.sortDir;
  } else {
    t.sortCol = col;
    t.sortDir = 1;
  }
  const sorted = t.rows.slice().sort((a, b) => {
    const av = a[col], bv = b[col];
    if (typeof av === 'string') return av.localeCompare(bv) * t.sortDir;
    return (av - bv) * t.sortDir;
  });
  t.render(sorted);
  updateSortIndicators(key, col, t.sortDir);
}

function resetTable(key) {
  const t = TABLES[key];
  if (!t) return;
  t.sortCol = null;
  t.sortDir = 1;
  t.render(t.originalOrder.slice());
  updateSortIndicators(key, null, 1);
}

function updateSortIndicators(key, activeCol, dir) {
  document.querySelectorAll(`th.sortable[data-table="${key}"]`).forEach(th => {
    th.classList.remove('asc', 'desc');
    if (th.dataset.col === activeCol) th.classList.add(dir === 1 ? 'asc' : 'desc');
  });
}

// wire up header clicks once on load
document.addEventListener('click', (e) => {
  const th = e.target.closest('th.sortable');
  if (th) sortTable(th.dataset.table, th.dataset.col);
});

/* ═══════════════════════════════════════════
   TABLE RENDERERS
═══════════════════════════════════════════ */
function buildAlcoholTables(years, breathVols, breathYears, breathPos, rates) {
  const rows = breathYears.map((yr, i) => ({
    year: yr,
    tests: breathVols[years.indexOf(yr)],
    positives: breathPos[i],
    rate: rates[i]
  }));
  const render = (data) => {
    const mid = Math.ceil(data.length / 2);
    const fill = (id, slice) => {
      const el = document.getElementById(id);
      el.innerHTML = '';
      slice.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><strong>${r.year}</strong></td><td class="num">${(r.tests / 1e6).toFixed(1)}M</td><td class="num">${r.positives.toLocaleString()}</td><td class="num">${r.rate}%</td>`;
        el.appendChild(tr);
      });
    };
    fill('alc-table-1', data.slice(0, mid));
    fill('alc-table-2', data.slice(mid));
  };
  registerTable('alc', rows, render);
}

function buildDrugTables(years, drugVols, drugYears, drugS1) {
  const rows = drugYears.map((yr, i) => ({
    year: yr,
    tests: drugVols[years.indexOf(yr)],
    positives: drugS1[i]
  }));
  const render = (data) => {
    const mid = Math.ceil(data.length / 2);
    const fill = (id, slice) => {
      const el = document.getElementById(id);
      el.innerHTML = '';
      slice.forEach(r => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td><strong>${r.year}</strong></td><td class="num">${r.tests.toLocaleString()}</td><td class="num">${r.positives.toLocaleString()}</td>`;
        el.appendChild(tr);
      });
    };
    fill('drug-table-1', data.slice(0, mid));
    fill('drug-table-2', data.slice(mid));
  };
  registerTable('drug', rows, render);
}

function buildDemoTable(labels, values) {
  const total = d3.sum(values);
  const rankByValue = labels.map((l, i) => values[i])
    .map((v) => v)
    .slice();
  // precompute rank (1 = highest detections), fixed regardless of sort order
  const order = labels.map((l, i) => ({ label: l, value: values[i] })).sort((a, b) => b.value - a.value);
  const rankMap = {};
  order.forEach((r, i) => { rankMap[r.label] = i + 1; });

  const rows = labels.map((l, i) => ({
    label: l,
    value: values[i],
    pct: +((values[i] / total) * 100).toFixed(1),
    rank: rankMap[l]
  }));

  const render = (data) => {
    const el = document.getElementById('demo-table');
    el.innerHTML = '';
    data.forEach(r => {
      const tr = document.createElement('tr');
      tr.dataset.label = r.label;
      tr.innerHTML = `<td><strong>${r.label}</strong></td><td class="num">${r.value.toLocaleString()}</td><td class="num">${r.pct}%</td><td class="num">${r.rank}</td>`;
      el.appendChild(tr);
    });
    applyDemoHighlight();
  };
  registerTable('demo', rows, render);
}

function buildJurTable(labels, values, colors, total) {
  const grandTotal = total !== undefined ? total : d3.sum(values);
  const order = labels.map((l, i) => ({ label: l, value: values[i] })).sort((a, b) => b.value - a.value);
  const rankMap = {};
  order.forEach((r, i) => { rankMap[r.label] = i + 1; });
  const colorMap = {};
  labels.forEach((l, i) => { colorMap[l] = colors[i]; });

  const rows = labels.map((l, i) => ({
    label: l,
    value: values[i],
    pct: +((values[i] / grandTotal) * 100).toFixed(1),
    rank: rankMap[l]
  }));

  const render = (data) => {
    const el = document.getElementById('jur-table');
    el.innerHTML = '';
    if (!data.length) {
      el.innerHTML = '<tr><td colspan="4" style="color:var(--txt3);font-weight:300;padding:14px 10px;">No jurisdictions selected — toggle one on above.</td></tr>';
      return;
    }
    data.forEach(r => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="num">${r.rank}</td>
        <td><span style="display:inline-block;width:8px;height:8px;background:${colorMap[r.label]};margin-right:7px;"></span><strong>${r.label}</strong></td>
        <td class="num">${r.value.toLocaleString()}</td>
        <td class="num">${r.pct}%</td>
      `;
      el.appendChild(tr);
    });
  };
  registerTable('jur', rows, render);
  return rows;
}

/* ═══════════════════════════════════════════
   DEMOGRAPHICS — click-to-isolate filter
═══════════════════════════════════════════ */
let DEMO = null; // { labels, values, colors, active: index|null }

function applyDemoHighlight() {
  if (!DEMO) return;
  const dimSet = DEMO.active === null ? new Set() : new Set([DEMO.active]);

  drawBarChart('#chart-demo-bar', DEMO.labels, DEMO.values, (l, i) => DEMO.colors[i], v => (v / 1000).toFixed(0) + 'K', dimSet);
  drawDonut('#chart-demo-donut', DEMO.values, DEMO.colors, dimSet);

  // rank list highlight
  document.querySelectorAll('#demo-rank .rank-row').forEach(row => {
    const label = row.dataset.label;
    const idx = DEMO.labels.indexOf(label);
    row.style.opacity = (DEMO.active === null || idx === DEMO.active) ? '1' : '0.3';
  });

  // legend highlight
  document.querySelectorAll('#demo-legend .legend-row').forEach((row, i) => {
    row.classList.toggle('off', DEMO.active !== null && i !== DEMO.active);
  });

  // table row highlight
  document.querySelectorAll('#demo-table tr').forEach(tr => {
    const idx = DEMO.labels.indexOf(tr.dataset.label);
    tr.style.opacity = (DEMO.active === null || idx === DEMO.active) ? '1' : '0.35';
    tr.style.background = (DEMO.active !== null && idx === DEMO.active) ? 'var(--bg2)' : '';
  });

  // filter pills active state
  document.querySelectorAll('#demo-filters .filter-pill').forEach((pill, i) => {
    pill.classList.toggle('off', DEMO.active !== null && i !== DEMO.active);
  });
}

function toggleDemoFilter(index) {
  DEMO.active = (DEMO.active === index) ? null : index;
  applyDemoHighlight();
}

function buildDemoFilters(labels, colors) {
  const el = document.getElementById('demo-filters');
  el.innerHTML = '';
  labels.forEach((label, i) => {
    const pill = document.createElement('div');
    pill.className = 'filter-pill';
    pill.innerHTML = `<div class="legend-sw" style="background:${colors[i]}"></div><span>${label}</span>`;
    pill.addEventListener('click', () => toggleDemoFilter(i));
    el.appendChild(pill);
  });
  const reset = document.createElement('button');
  reset.className = 'reset-link';
  reset.textContent = 'Show all groups';
  reset.style.marginLeft = '4px';
  reset.addEventListener('click', () => toggleDemoFilter(null));
  el.appendChild(reset);
}

/* ═══════════════════════════════════════════
   JURISDICTIONS — toggle states on/off
═══════════════════════════════════════════ */
let JUR = null; // { labels, values, colors, hidden: Set<label> }

function redrawJur() {
  const visibleIdx = JUR.labels.map((l, i) => i).filter(i => !JUR.hidden.has(JUR.labels[i]));
  const visLabels = visibleIdx.map(i => JUR.labels[i]);
  const visValues = visibleIdx.map(i => JUR.values[i]);
  const visColors = visibleIdx.map(i => JUR.colors[i]);
  const nationalTotal = d3.sum(JUR.values);

  buildHBarList('jur-hbars', visLabels, visValues, visColors, nationalTotal);
  drawPie('#chart-jur-pie', visValues, visColors);
  buildJurTable(visLabels, visValues, visColors, nationalTotal);

  // update pill states
  document.querySelectorAll('#jur-filters .filter-pill').forEach(pill => {
    pill.classList.toggle('off', JUR.hidden.has(pill.dataset.label));
  });
}

function toggleJurFilter(label) {
  if (JUR.hidden.has(label)) JUR.hidden.delete(label);
  else JUR.hidden.add(label);
  redrawJur();
}

function buildJurFilters(labels, colors) {
  const el = document.getElementById('jur-filters');
  el.innerHTML = '';
  labels.forEach((label, i) => {
    const pill = document.createElement('div');
    pill.className = 'filter-pill';
    pill.dataset.label = label;
    pill.innerHTML = `<div class="legend-sw" style="background:${colors[i]}"></div><span>${label}</span>`;
    pill.addEventListener('click', () => toggleJurFilter(label));
    el.appendChild(pill);
  });
  const reset = document.createElement('button');
  reset.className = 'reset-link';
  reset.textContent = 'Show all states';
  reset.style.marginLeft = '4px';
  reset.addEventListener('click', () => { JUR.hidden.clear(); redrawJur(); });
  el.appendChild(reset);
}

/* ═══════════════════════════════════════════
   ALCOHOL — year-range filter
═══════════════════════════════════════════ */
let ALC = null; // { years, breathVols, breathYears, breathPos, breathRate, from, to }

function populateYearSelects(fromId, toId, years, onChange) {
  const fromEl = document.getElementById(fromId);
  const toEl = document.getElementById(toId);
  years.forEach(y => {
    fromEl.appendChild(new Option(y, y));
    toEl.appendChild(new Option(y, y));
  });
  fromEl.value = years[0];
  toEl.value = years[years.length - 1];
  fromEl.addEventListener('change', onChange);
  toEl.addEventListener('change', onChange);
}

function redrawAlc() {
  const from = +document.getElementById('alc-from').value;
  const to = +document.getElementById('alc-to').value;

  const volIdx = ALC.years.map((y, i) => i).filter(i => ALC.years[i] >= from && ALC.years[i] <= to);
  const volYears = volIdx.map(i => ALC.years[i]);
  const volVals = volIdx.map(i => +(ALC.breathVols[i] / 1e6).toFixed(2));

  const posIdx = ALC.breathYears.map((y, i) => i).filter(i => ALC.breathYears[i] >= from && ALC.breathYears[i] <= to);
  const posYears = posIdx.map(i => ALC.breathYears[i]);
  const posVals = posIdx.map(i => ALC.breathPos[i]);
  const rateVals = posIdx.map(i => ALC.breathRate[i]);

  drawBarChart('#chart-alc-volume', volYears, volVals,
    (l) => (l === 2020 || l === 2021) ? COLOR.light : COLOR.black,
    v => v + 'M'
  );
  if (posYears.length) {
    drawLineChart('#chart-alc-positive', posYears, posVals, COLOR.black, v => (v / 1000).toFixed(0) + 'K');
    drawLineChart('#chart-alc-rate', posYears, rateVals, COLOR.mid, v => v + '%');
  } else {
    d3.select('#chart-alc-positive').selectAll('*').remove();
    d3.select('#chart-alc-rate').selectAll('*').remove();
  }

  buildAlcoholTables(volYears.map(y => y), volIdx.map(i => ALC.breathVols[i]), posYears, posVals, rateVals);

  const result = document.getElementById('alc-range-result');
  result.textContent = `Showing ${from}–${to} (${volYears.length} year${volYears.length === 1 ? '' : 's'})`;
}

function resetAlcRange() {
  document.getElementById('alc-from').value = ALC.years[0];
  document.getElementById('alc-to').value = ALC.years[ALC.years.length - 1];
  redrawAlc();
}

/* ═══════════════════════════════════════════
   DRUG TESTING — year-range filter
═══════════════════════════════════════════ */
let DRUG = null; // { years, drugVols, drugYears, drugS1, from, to }

function redrawDrug() {
  const from = +document.getElementById('drug-from').value;
  const to = +document.getElementById('drug-to').value;

  const volIdx = DRUG.years.map((y, i) => i).filter(i => DRUG.years[i] >= from && DRUG.years[i] <= to);
  const volYears = volIdx.map(i => DRUG.years[i]);
  const volVals = volIdx.map(i => DRUG.drugVols[i]);

  const s1Idx = DRUG.drugYears.map((y, i) => i).filter(i => DRUG.drugYears[i] >= from && DRUG.drugYears[i] <= to);
  const s1Years = s1Idx.map(i => DRUG.drugYears[i]);
  const s1Vals = s1Idx.map(i => DRUG.drugS1[i]);

  if (volYears.length) {
    drawLineChart('#chart-drug-volume', volYears, volVals, COLOR.black, v => (v / 1000).toFixed(0) + 'K');
  } else {
    d3.select('#chart-drug-volume').selectAll('*').remove();
  }
  if (s1Years.length) {
    drawLineChart('#chart-drug-stage1', s1Years, s1Vals, COLOR.mid, v => (v / 1000).toFixed(0) + 'K');
  } else {
    d3.select('#chart-drug-stage1').selectAll('*').remove();
  }

  buildDrugTables(volYears, volVals, s1Years, s1Vals);

  const result = document.getElementById('drug-range-result');
  result.textContent = `Showing ${from}–${to} (${volYears.length} year${volYears.length === 1 ? '' : 's'})`;
}

function resetDrugRange() {
  document.getElementById('drug-from').value = DRUG.years[0];
  document.getElementById('drug-to').value = DRUG.years[DRUG.years.length - 1];
  redrawDrug();
}

/* ═══════════════════════════════════════════
   MAIN INIT
═══════════════════════════════════════════ */
async function init() {
  const [tests, breath, drugStage1, ageGroups, jurisdictions, methods] = await Promise.all([
    loadCSV('data/tests_by_year.csv'),
    loadCSV('data/positive_breath_by_year.csv'),
    loadCSV('data/positive_drug_stage1_by_year.csv'),
    loadCSV('data/age_groups.csv'),
    loadCSV('data/jurisdictions_2024.csv'),
    loadCSV('data/detection_methods_2024.csv')
  ]);

  // ── derived series ──
  const years        = tests.map(r => r.year);
  const breathVols   = tests.map(r => r.breath_tests);
  const drugVols     = tests.map(r => r.drug_tests);
  const breathYears  = breath.map(r => r.year);
  const breathPos    = breath.map(r => r.positive_breath_tests);
  const drugYears    = drugStage1.map(r => r.year);
  const drugS1       = drugStage1.map(r => r.positive_drug_stage1);
  const ageLabels    = ageGroups.map(r => r.age_group.replace('65 and over', '65+'));
  const ageVals      = ageGroups.map(r => r.detections);
  const jurLabels    = jurisdictions.map(r => r.jurisdiction);
  const jurVals      = jurisdictions.map(r => r.positive_drug_tests);
  const methodVals   = methods.map(r => r.count);

  // positive rate %
  const breathRate = breath.map(r => {
    const row = tests.find(t => t.year === r.year);
    return row ? +((r.positive_breath_tests / row.breath_tests) * 100).toFixed(3) : null;
  });

  // ── ALCOHOL ──
  ALC = { years, breathVols, breathYears, breathPos, breathRate };
  populateYearSelects('alc-from', 'alc-to', years, redrawAlc);
  redrawAlc();

  // ── DRUGS ──
  DRUG = { years, drugVols, drugYears, drugS1 };
  populateYearSelects('drug-from', 'drug-to', years, redrawDrug);
  redrawDrug();

  const methodColors = [COLOR.black, COLOR.mid, COLOR.light];
  drawDonut('#chart-drug-donut', methodVals, methodColors);
  const methodTotal = d3.sum(methodVals);
  buildLegend('drug-methods-legend',
    ['Stage 1 — Indicator', 'Stage 3 — Laboratory', 'Stage 2 — Confirmatory'],
    methodVals,
    methodColors,
    methodTotal
  );

  // ── DEMOGRAPHICS ──
  const ageColors = ['#dddddd', '#888888', '#0a0a0a', '#444444', '#aaaaaa'];
  DEMO = { labels: ageLabels, values: ageVals, colors: ageColors, active: null };
  drawBarChart('#chart-demo-bar', ageLabels, ageVals, (l, i) => ageColors[i], v => (v / 1000).toFixed(0) + 'K');
  drawDonut('#chart-demo-donut', ageVals, ageColors);
  const ageTotal = d3.sum(ageVals);
  buildLegend('demo-legend', ageLabels, ageVals, ageColors, ageTotal, toggleDemoFilter, null);
  buildRankList('demo-rank', ageLabels, ageVals, ageColors);
  // tag rank rows with their label for highlight lookups
  document.querySelectorAll('#demo-rank .rank-row').forEach((row, i) => {
    const sorted = ageLabels.map((l, j) => ({ l, v: ageVals[j] })).sort((a, b) => b.v - a.v);
    row.dataset.label = sorted[i].l;
  });
  buildDemoFilters(ageLabels, ageColors);
  buildDemoTable(ageLabels, ageVals);

  // ── JURISDICTIONS ──
  JUR = { labels: jurLabels, values: jurVals, colors: GREY_SCALE.slice(0, jurLabels.length), hidden: new Set() };
  buildJurFilters(jurLabels, JUR.colors);
  redrawJur();
}

/* ── NAV ─────────────────────────────────── */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
  });
});

/* ── BOOT ────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  init().catch(err => console.error('Failed to load dashboard data:', err));
});
