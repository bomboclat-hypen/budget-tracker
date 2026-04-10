const API = '/api';
const MONTHS = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const CAT_LABELS = { necessita: 'Necessità', discrezionale: 'Discrezionale', investimenti: 'Investimenti' };
const CAT_ICONS  = { necessita: '🏠', discrezionale: '✨', investimenti: '📚', income: '💰' };
const CAT_COLORS = { necessita: '#6c7cff', discrezionale: '#f472b6', investimenti: '#3ecf8e' };

let currentDate = new Date();
let pieChart = null;
let allTransactions = [];
let limits = {};

async function api(path, opts = {}) {
  const res = await fetch(API + path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  if (!res.ok) throw await res.json();
  return res.json();
}

function fmt(n) { return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(n); }
function sign(n, type) { return type === 'income' ? '+' + fmt(n) : '-' + fmt(n); }

/* ── NAVIGATION ── */
document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('page-' + el.dataset.page).classList.add('active');
  });
});

/* ── MONTH NAV ── */
function updateMonthLabel() {
  document.getElementById('month-label').textContent =
    MONTHS[currentDate.getMonth()] + ' ' + currentDate.getFullYear();
}
document.getElementById('prev-month').addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1); updateMonthLabel(); loadDashboard();
});
document.getElementById('next-month').addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1); updateMonthLabel(); loadDashboard();
});

/* ── LOAD DASHBOARD ── */
async function loadDashboard() {
  const m = currentDate.getMonth() + 1;
  const y = currentDate.getFullYear();

  const [summary, txs, lims] = await Promise.all([
    api(`/transactions/summary?month=${m}&year=${y}`),
    api(`/transactions?month=${m}&year=${y}`),
    api('/limits')
  ]);

  allTransactions = txs;
  limits = lims;

  renderBalance(summary);
  renderStats(summary, lims);
  renderChart(summary);
  renderTransactions(txs);
  renderLimitsPage(summary, lims);
}

function renderBalance(s) {
  const bal = s.balance;
  document.getElementById('balance-amount').textContent = fmt(bal);
  document.getElementById('balance-amount').style.color = bal < 0 ? 'var(--red)' : '#fff';
  document.getElementById('total-income').textContent  = fmt(s.income);
  document.getElementById('total-expenses').textContent = fmt(s.total_expenses);
}

function renderStats(s, lims) {
  const cats = ['necessita', 'discrezionale', 'investimenti'];
  cats.forEach(c => {
    const spent = s[c] || 0;
    const limit = lims[c];
    const pct   = limit ? Math.min(spent / limit * 100, 100) : 0;
    const over  = limit && spent > limit;

    document.getElementById(`stat-${c}-val`).textContent = fmt(spent);
    const bar = document.getElementById(`stat-${c}-bar`);
    bar.style.width = pct + '%';
    bar.style.background = over ? 'var(--red)' : CAT_COLORS[c];

    const limEl = document.getElementById(`stat-${c}-limit`);
    if (limit) {
      limEl.textContent = `${Math.round(pct)}% di ${fmt(limit)}`;
      limEl.className   = 'stat-limit' + (over ? ' over-limit' : '');
    } else {
      limEl.textContent = 'nessun limite';
    }
  });

  const totalSpent = s.total_expenses || 0;
  const totalLimit = lims.total;
  const tPct = totalLimit ? Math.min(totalSpent / totalLimit * 100, 100) : 0;
  const tOver = totalLimit && totalSpent > totalLimit;
  document.getElementById('stat-total-bar').style.width = tPct + '%';
  document.getElementById('stat-total-bar').style.background = tOver ? 'var(--red)' : 'var(--amber)';
  const tLim = document.getElementById('stat-total-limit');
  if (totalLimit) {
    tLim.textContent = `${Math.round(tPct)}% di ${fmt(totalLimit)}`;
    tLim.className   = 'stat-limit' + (tOver ? ' over-limit' : '');
  } else { tLim.textContent = 'nessun limite totale'; }
}

function renderChart(s) {
  const cats  = ['necessita', 'discrezionale', 'investimenti'];
  const data  = cats.map(c => s[c] || 0);
  const total = data.reduce((a,b)=>a+b,0);
  const ctx   = document.getElementById('pie-chart').getContext('2d');

  if (pieChart) pieChart.destroy();

  if (total === 0) {
    document.getElementById('chart-legend').innerHTML = '<div style="color:var(--muted);font-size:13px">Nessuna spesa questo mese</div>';
    return;
  }

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: cats.map(c => CAT_LABELS[c]),
      datasets: [{
        data,
        backgroundColor: cats.map(c => CAT_COLORS[c]),
        borderWidth: 0,
        hoverOffset: 4
      }]
    },
    options: {
      cutout: '72%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      animation: { animateRotate: true, duration: 600 }
    }
  });

  const legendEl = document.getElementById('chart-legend');
  legendEl.innerHTML = cats.map((c, i) => {
    const pct = total ? Math.round(data[i] / total * 100) : 0;
    return `<div class="legend-item">
      <div class="legend-dot" style="background:${CAT_COLORS[c]}"></div>
      <span class="legend-label">${CAT_LABELS[c]}</span>
      <span class="legend-pct" style="color:${CAT_COLORS[c]}">${pct}%</span>
    </div>`;
  }).join('');
}

function renderTransactions(txs) {
  const el = document.getElementById('tx-list');
  if (!txs.length) {
    el.innerHTML = `<div class="empty"><div class="empty-icon">📭</div><p>Nessuna transazione questo mese</p></div>`;
    return;
  }
  el.innerHTML = txs.map(t => {
    const isIncome = t.type === 'income';
    const icon     = isIncome ? '💰' : (CAT_ICONS[t.category] || '💸');
    const catLabel = isIncome ? 'Entrata' : CAT_LABELS[t.category] || '';
    const amtClass = isIncome ? 'income' : 'expense';
    const amtText  = (isIncome ? '+' : '−') + fmt(t.amount);
    const bgColor  = isIncome ? 'rgba(62,207,142,.12)' : `rgba(${hexToRgb(CAT_COLORS[t.category]||'#888')},0.12)`;
    return `<div class="tx-item">
      <div class="tx-icon" style="background:${bgColor}">${icon}</div>
      <div class="tx-info">
        <div class="tx-desc">${escHtml(t.description)}</div>
        <div class="tx-meta">${catLabel} · ${formatDate(t.date)}</div>
      </div>
      <div class="tx-amount ${amtClass}">${amtText}</div>
      <button class="tx-del" data-id="${t.id}" title="Elimina">✕</button>
    </div>`;
  }).join('');

  el.querySelectorAll('.tx-del').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Eliminare questa transazione?')) return;
      await api(`/transactions/${btn.dataset.id}`, { method: 'DELETE' });
      loadDashboard();
    });
  });
}

function renderLimitsPage(summary, lims) {
  const scopes = [
    { key: 'total',         label: '💳 Spese totali',      color: 'var(--amber)' },
    { key: 'necessita',     label: '🏠 Necessità',          color: 'var(--cat-nec)' },
    { key: 'discrezionale', label: '✨ Discrezionale',       color: 'var(--cat-dis)' },
    { key: 'investimenti',  label: '📚 Investimenti',        color: 'var(--cat-inv)' }
  ];

  const progressEl = document.getElementById('limits-progress');
  progressEl.innerHTML = scopes.map(s => {
    const lim  = lims[s.key];
    const spent = s.key === 'total' ? (summary.total_expenses || 0) : (summary[s.key] || 0);
    const pct   = lim ? Math.min(spent / lim * 100, 100) : 0;
    const over  = lim && spent > lim;
    if (!lim) return '';
    return `<div class="limit-progress">
      <div class="limit-progress-label">
        <span>${s.label}</span>
        <span class="${over ? 'over-limit' : ''}">${fmt(spent)} / ${fmt(lim)}</span>
      </div>
      <div class="limit-progress-bar">
        <div class="limit-progress-fill" style="width:${pct}%;background:${over?'var(--red)':s.color}"></div>
      </div>
    </div>`;
  }).join('');

  scopes.forEach(s => {
    const inp = document.getElementById(`limit-${s.key}`);
    if (inp && lims[s.key]) inp.value = lims[s.key];
  });
}

/* ── ADD FORM ── */
let selectedType = 'expense';
let selectedCat  = 'necessita';

document.querySelectorAll('.type-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedType = btn.dataset.type;
    document.querySelectorAll('.type-btn').forEach(b => b.className = 'type-btn');
    btn.classList.add(selectedType === 'expense' ? 'active-expense' : 'active-income');
    document.getElementById('cat-section').style.display = selectedType === 'expense' ? 'block' : 'none';
  });
});

document.querySelectorAll('.cat-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    selectedCat = btn.dataset.cat;
    document.querySelectorAll('.cat-btn').forEach(b => b.className = 'cat-btn');
    btn.classList.add(`active-${selectedCat.slice(0,3)}`);
  });
});

document.getElementById('add-form').addEventListener('submit', async e => {
  e.preventDefault();
  const desc   = document.getElementById('f-desc').value.trim();
  const amount = parseFloat(document.getElementById('f-amount').value);
  const date   = document.getElementById('f-date').value;

  if (!desc || !amount) return;

  await api('/transactions', {
    method: 'POST',
    body: JSON.stringify({
      type: selectedType,
      amount,
      category: selectedType === 'expense' ? selectedCat : undefined,
      description: desc,
      date
    })
  });

  document.getElementById('add-form').reset();
  document.getElementById('f-date').value = todayStr();
  showToast('Transazione aggiunta!');
  loadDashboard();
  // switch back to dashboard
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelector('[data-page="dashboard"]').classList.add('active');
  document.getElementById('page-dashboard').classList.add('active');
});

/* ── LIMITS FORM ── */
document.querySelectorAll('.limit-save-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const scope = btn.dataset.scope;
    const val   = parseFloat(document.getElementById(`limit-${scope}`).value);
    if (!val || val <= 0) return;
    await api('/limits', { method: 'POST', body: JSON.stringify({ scope, amount: val }) });
    showToast('Limite salvato!');
    loadDashboard();
  });
});

document.querySelectorAll('.limit-del-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const scope = btn.dataset.scope;
    try {
      await api(`/limits/${scope}`, { method: 'DELETE' });
      document.getElementById(`limit-${scope}`).value = '';
      showToast('Limite rimosso');
      loadDashboard();
    } catch (_) {}
  });
});

/* ── HELPERS ── */
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2200);
}

function todayStr() { return new Date().toISOString().split('T')[0]; }

function formatDate(d) {
  const [y,m,day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function hexToRgb(hex) {
  const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r ? `${parseInt(r[1],16)},${parseInt(r[2],16)},${parseInt(r[3],16)}` : '128,128,128';
}

/* ── INIT ── */
document.getElementById('f-date').value = todayStr();
updateMonthLabel();
loadDashboard();
