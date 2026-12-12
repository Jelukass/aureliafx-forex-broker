const STORAGE_KEY = 'aureliafx_broker_state_v1';
const USD_BRL_RATE = 5.78;

const DEFAULT_STATE = {
  currency: 'USD',
  portfolio: {
    holder: 'Rafael Mendes',
    accountId: 'ECN • #884920-BR',
    consolidatedBalance: 48750.80,
    equityBase: 42000.00,
    floatingPnl: 2840.50,
    usedMargin: 4120.00,
    leverage: '1:200',
    kycStatus: 'Verificado Nível 2',
    dailyChangePct: 3.42
  },
  positions: [
    { id: 'pos-1', pair: 'EUR/USD', side: 'BUY', lots: 1.50, entry: 1.0812, current: 1.0884, pnl: 1080.00 },
    { id: 'pos-2', pair: 'XAU/USD', side: 'BUY', lots: 0.40, entry: 2634.50, current: 2668.25, pnl: 1350.00 },
    { id: 'pos-3', pair: 'USD/JPY', side: 'SELL', lots: 1.00, entry: 152.40, current: 151.78, pnl: 408.50 },
    { id: 'pos-4', pair: 'GBP/USD', side: 'BUY', lots: 0.80, entry: 1.2695, current: 1.2698, pnl: 24.00 },
    { id: 'pos-5', pair: 'USD/BRL', side: 'SELL', lots: 0.50, entry: 5.7640, current: 5.7820, pnl: -22.00 }
  ],
  withdrawals: [
    {
      id: 'SAQ-9045',
      date: '11/12/2026 16:42',
      method: 'PIX',
      destination: 'CPF ***.482.910-** (Banco Itaú)',
      amount: 3500.00,
      status: 'pending',
      reason: 'Em fila de verificação de liquidez institucional.'
    },
    {
      id: 'SAQ-9042',
      date: '09/12/2026 14:18',
      method: 'TED Bancária',
      destination: 'Ag 0001 • Cc 44910-2 (Terceiro)',
      amount: 6200.00,
      status: 'rejected',
      reason: 'Divergência de titularidade bancária: CPF do favorecido não coincide com o titular da conta.'
    },
    {
      id: 'SAQ-9038',
      date: '06/12/2026 11:05',
      method: 'PIX',
      destination: 'Chave E-mail r***@mendes.com.br',
      amount: 12500.00,
      status: 'rejected',
      reason: 'Limite diário de saque via PIX excedido para o nível de conta atual (máx. $10.000/dia).'
    },
    {
      id: 'SAQ-9034',
      date: '03/12/2026 09:50',
      method: 'USDT (TRC-20)',
      destination: 'TX9k...7mQp (Rede Tron)',
      amount: 4800.00,
      status: 'approved',
      reason: 'Liquidado na blockchain • Hash 0x94f...a12c.'
    },
    {
      id: 'SAQ-9029',
      date: '28/11/2026 18:22',
      method: 'Wire Transfer (SWIFT)',
      destination: 'IBAN DE89 3704 0044 •••• 00',
      amount: 8000.00,
      status: 'rejected',
      reason: 'Comprovante de residência expirado — atualização KYC necessária antes de remessa internacional.'
    },
    {
      id: 'SAQ-9021',
      date: '21/11/2026 15:10',
      method: 'PIX',
      destination: 'CPF ***.482.910-** (Nubank)',
      amount: 2450.00,
      status: 'approved',
      reason: 'Transferência concluída com sucesso.'
    }
  ]
};

const INITIAL_MARKETS = [
  { pair: 'EUR/USD', desc: 'Euro / Dólar Americano', bid: 1.0882, spread: 0.4, change: 0.34, decimals: 4 },
  { pair: 'GBP/USD', desc: 'Libra Esterlina / Dólar', bid: 1.2696, spread: 0.7, change: 0.18, decimals: 4 },
  { pair: 'USD/JPY', desc: 'Dólar / Iene Japonês', bid: 151.76, spread: 0.6, change: -0.41, decimals: 2 },
  { pair: 'XAU/USD', desc: 'Ouro Spot / Dólar', bid: 2668.10, spread: 1.8, change: 1.12, decimals: 2 },
  { pair: 'USD/BRL', desc: 'Dólar / Real Brasileiro', bid: 5.7815, spread: 2.1, change: 0.27, decimals: 4 },
  { pair: 'AUD/USD', desc: 'Dólar Australiano / Dólar', bid: 0.6542, spread: 0.8, change: -0.15, decimals: 4 },
  { pair: 'USD/CHF', desc: 'Dólar / Franco Suíço', bid: 0.8814, spread: 0.9, change: 0.09, decimals: 4 }
];

let state = loadState();
let markets = INITIAL_MARKETS.map(m => ({ ...m }));
let currentWithdrawalFilter = 'all';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      portfolio: { ...DEFAULT_STATE.portfolio, ...(parsed.portfolio || {}) },
      positions: Array.isArray(parsed.positions) ? parsed.positions : structuredClone(DEFAULT_STATE.positions),
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : structuredClone(DEFAULT_STATE.withdrawals)
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatMoney(usdValue, showSign = false) {
  const rate = state.currency === 'BRL' ? USD_BRL_RATE : 1;
  const symbol = state.currency === 'BRL' ? 'R$' : '$';
  const converted = Number(usdValue || 0) * rate;
  const absFormatted = Math.abs(converted).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (converted < 0) return `- ${symbol} ${absFormatted}`;
  if (showSign && converted > 0) return `+ ${symbol} ${absFormatted}`;
  return `${symbol} ${absFormatted}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3200);
}

/* Navigation */
const VIEW_META = {
  portfolio: {
    title: 'Portfólio Consolidado',
    subtitle: 'Visão geral de patrimônio, margem e posições abertas'
  },
  withdrawals: {
    title: 'Histórico de Saques',
    subtitle: 'Acompanhamento de solicitações aprovadas, pendentes e recusadas'
  },
  markets: {
    title: 'Mercado Forex',
    subtitle: 'Cotações institucionais ECN em tempo real'
  },
  admin: {
    title: 'Painel Administrativo',
    subtitle: 'Edite saldo consolidado, posições e histórico de saques'
  }
};

function switchView(viewName) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));

  const targetView = document.getElementById(`view-${viewName}`);
  const targetNav = document.querySelector(`.nav-item[data-view="${viewName}"]`);
  if (targetView) targetView.classList.add('active');
  if (targetNav) targetNav.classList.add('active');

  const meta = VIEW_META[viewName] || VIEW_META.portfolio;
  document.getElementById('page-title').textContent = meta.title;
  document.getElementById('page-subtitle').textContent = meta.subtitle;

  closeMobileSidebar();
}

function openMobileSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-backdrop').classList.add('open');
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-backdrop').classList.remove('open');
}

/* Render Portfolio */
function renderPortfolio() {
  const pf = state.portfolio;
  const freeMargin = Math.max(0, pf.consolidatedBalance - pf.usedMargin);
  const marginLevel = pf.usedMargin > 0 ? ((pf.consolidatedBalance / pf.usedMargin) * 100) : 0;

  document.getElementById('pf-consolidated-balance').textContent = formatMoney(pf.consolidatedBalance);
  document.getElementById('pf-equity-base').textContent = formatMoney(pf.equityBase);

  const pnlEl = document.getElementById('pf-floating-pnl');
  pnlEl.textContent = formatMoney(pf.floatingPnl, true);
  pnlEl.className = `mini-value mono ${pf.floatingPnl >= 0 ? 'positive' : 'danger'}`;

  document.getElementById('pf-free-margin').textContent = formatMoney(freeMargin);
  document.getElementById('pf-margin-level').textContent = pf.usedMargin > 0 ? `${marginLevel.toFixed(0)}%` : '∞';
  document.getElementById('pf-account-type').textContent = `Conta ECN Pro • ${pf.leverage}`;

  const deltaBadge = document.getElementById('pf-daily-pnl-pct');
  const pct = pf.equityBase > 0 ? ((pf.consolidatedBalance - pf.equityBase) / pf.equityBase) * 100 : 0;
  deltaBadge.textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
  deltaBadge.className = `delta-badge mono ${pct >= 0 ? 'positive' : 'danger'}`;

  // Sidebar & Summary
  const initials = pf.holder.split(' ').map(p => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'AF';
  document.getElementById('sidebar-avatar').textContent = initials;
  document.getElementById('sidebar-holder').textContent = pf.holder;
  document.getElementById('sidebar-account-id').textContent = pf.accountId;

  document.getElementById('sum-holder').textContent = pf.holder;
  document.getElementById('sum-account-id').textContent = pf.accountId;
  document.getElementById('sum-leverage').textContent = pf.leverage;
  document.getElementById('sum-used-margin').textContent = formatMoney(pf.usedMargin);

  const kycEl = document.getElementById('sum-kyc-status');
  kycEl.textContent = pf.kycStatus;
  kycEl.className = `badge ${pf.kycStatus.includes('Pendência') ? 'badge-pending' : 'badge-approved'}`;

  const totalApprovedWd = state.withdrawals
    .filter(w => w.status === 'approved')
    .reduce((acc, w) => acc + Number(w.amount || 0), 0);
  document.getElementById('sum-total-withdrawn').textContent = formatMoney(totalApprovedWd);

  renderPositionsTable();
  renderEquityChart(pf.equityBase, pf.consolidatedBalance);
}

function renderPositionsTable() {
  const tbody = document.getElementById('positions-tbody');
  if (!state.positions.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">Nenhuma posição aberta no momento.</td></tr>';
    return;
  }

  tbody.innerHTML = state.positions.map(pos => {
    const isBuy = pos.side === 'BUY';
    const pnlClass = pos.pnl >= 0 ? 'positive' : 'danger';
    return `
      <tr>
        <td><strong class="mono">${escapeHtml(pos.pair)}</strong></td>
        <td><span class="side-tag ${isBuy ? 'side-buy' : 'side-sell'}">${escapeHtml(pos.side)}</span></td>
        <td class="mono">${Number(pos.lots).toFixed(2)}</td>
        <td class="mono">${Number(pos.entry).toFixed(pos.entry > 50 ? 2 : 4)}</td>
        <td class="mono">${Number(pos.current).toFixed(pos.current > 50 ? 2 : 4)}</td>
        <td class="mono text-right ${pnlClass}"><strong>${formatMoney(pos.pnl, true)}</strong></td>
      </tr>
    `;
  }).join('');
}

function renderEquityChart(base, current) {
  const svg = document.getElementById('equity-chart');
  const start = Number(base) || 40000;
  const end = Number(current) || start;
  const pointsCount = 14;
  const series = [];

  for (let i = 0; i < pointsCount; i++) {
    const progress = i / (pointsCount - 1);
    const wave = Math.sin(i * 1.15) * 0.018 * start;
    const val = start + (end - start) * progress + (i === pointsCount - 1 ? 0 : wave);
    series.push(Math.max(100, val));
  }

  const minVal = Math.min(...series) * 0.992;
  const maxVal = Math.max(...series) * 1.008;
  const width = 520;
  const height = 170;
  const padX = 8;
  const padY = 14;

  const coords = series.map((val, idx) => {
    const x = padX + (idx / (series.length - 1)) * (width - padX * 2);
    const norm = (val - minVal) / (maxVal - minVal || 1);
    const y = height - padY - norm * (height - padY * 2);
    return [x, y];
  });

  const linePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1][0].toFixed(1)},${height} L${coords[0][0].toFixed(1)},${height} Z`;
  const strokeColor = end >= start ? '#10b981' : '#ef4444';

  const retPct = start > 0 ? ((end - start) / start) * 100 : 0;
  const badge = document.getElementById('chart-return-label');
  badge.textContent = `${retPct >= 0 ? '+' : ''}${retPct.toFixed(1)}%`;
  badge.style.color = strokeColor;
  badge.style.background = end >= start ? 'var(--accent-emerald-dim)' : 'var(--accent-red-dim)';

  svg.innerHTML = `
    <defs>
      <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.0"/>
      </linearGradient>
    </defs>
    <path d="${areaPath}" fill="url(#eqGrad)"></path>
    <path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
    <circle cx="${coords[coords.length - 1][0].toFixed(1)}" cy="${coords[coords.length - 1][1].toFixed(1)}" r="4.5" fill="${strokeColor}"></circle>
  `;
}

/* Render Withdrawals */
function getStatusBadge(status) {
  if (status === 'approved') return '<span class="badge badge-approved">Aprovado</span>';
  if (status === 'pending') return '<span class="badge badge-pending">Pendente</span>';
  return '<span class="badge badge-rejected">Recusado</span>';
}

function renderWithdrawals() {
  const list = state.withdrawals;
  const approved = list.filter(w => w.status === 'approved');
  const pending = list.filter(w => w.status === 'pending');
  const rejected = list.filter(w => w.status === 'rejected');

  const sum = arr => arr.reduce((a, b) => a + Number(b.amount || 0), 0);

  document.getElementById('wd-stat-approved').textContent = formatMoney(sum(approved));
  document.getElementById('wd-count-approved').textContent = `${approved.length} solicitações`;

  document.getElementById('wd-stat-pending').textContent = formatMoney(sum(pending));
  document.getElementById('wd-count-pending').textContent = `${pending.length} solicitações`;

  document.getElementById('wd-stat-rejected').textContent = formatMoney(sum(rejected));
  document.getElementById('wd-count-rejected').textContent = `${rejected.length} solicitações`;

  document.getElementById('nav-rejected-count').textContent = rejected.length;

  const filtered = currentWithdrawalFilter === 'all'
    ? list
    : list.filter(w => w.status === currentWithdrawalFilter);

  const tbody = document.getElementById('withdrawals-tbody');
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">Nenhum saque encontrado para este filtro.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(w => `
    <tr>
      <td>
        <div class="mono" style="font-weight:600;">${escapeHtml(w.id)}</div>
        <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(w.date)}</div>
      </td>
      <td>
        <div style="font-weight:600;">${escapeHtml(w.method)}</div>
        <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(w.destination)}</div>
      </td>
      <td class="mono"><strong>${formatMoney(w.amount)}</strong></td>
      <td>${getStatusBadge(w.status)}</td>
      <td>
        <div class="reason-box ${w.status === 'rejected' ? 'is-rejected' : ''}">
          ${escapeHtml(w.reason || '—')}
        </div>
      </td>
    </tr>
  `).join('');
}

/* Render Markets & Ticker */
function renderMarkets() {
  const tickerTrack = document.getElementById('market-ticker');
  const itemsHtml = markets.map(m => {
    const cls = m.change >= 0 ? 'positive' : 'danger';
    const sign = m.change >= 0 ? '+' : '';
    return `
      <span class="ticker-item">
        <span class="ticker-pair">${m.pair}</span>
        <span class="ticker-price">${m.bid.toFixed(m.decimals)}</span>
        <span class="ticker-change ${cls}">${sign}${m.change.toFixed(2)}%</span>
      </span>
    `;
  }).join('');
  tickerTrack.innerHTML = itemsHtml + itemsHtml;

  const tbody = document.getElementById('markets-tbody');
  tbody.innerHTML = markets.map(m => {
    const pip = m.decimals === 2 ? 0.01 : 0.0001;
    const ask = m.bid + m.spread * pip;
    const cls = m.change >= 0 ? 'positive' : 'danger';
    const sign = m.change >= 0 ? '+' : '';
    return `
      <tr>
        <td><strong class="mono">${m.pair}</strong></td>
        <td style="color:var(--text-secondary);">${m.desc}</td>
        <td class="mono">${m.bid.toFixed(m.decimals)}</td>
        <td class="mono">${ask.toFixed(m.decimals)}</td>
        <td class="mono">${m.spread.toFixed(1)} pips</td>
        <td class="mono text-right ${cls}"><strong>${sign}${m.change.toFixed(2)}%</strong></td>
      </tr>
    `;
  }).join('');
}

function tickMarkets() {
  markets = markets.map(m => {
    const pip = m.decimals === 2 ? 0.02 : 0.0002;
    const delta = (Math.random() - 0.49) * pip * 3;
    const newBid = Math.max(0.01, m.bid + delta);
    const newChange = m.change + (Math.random() - 0.5) * 0.04;
    return { ...m, bid: newBid, change: newChange };
  });
  renderMarkets();
}

/* Render Admin Panel */
function renderAdmin() {
  const pf = state.portfolio;
  document.getElementById('adm-holder').value = pf.holder;
  document.getElementById('adm-account-id').value = pf.accountId;
  document.getElementById('adm-balance').value = pf.consolidatedBalance;
  document.getElementById('adm-equity-base').value = pf.equityBase;
  document.getElementById('adm-floating-pnl').value = pf.floatingPnl;
  document.getElementById('adm-used-margin').value = pf.usedMargin;
  document.getElementById('adm-leverage').value = pf.leverage;
  document.getElementById('adm-kyc').value = pf.kycStatus;

  const posList = document.getElementById('admin-positions-list');
  if (!state.positions.length) {
    posList.innerHTML = '<div style="color:var(--text-muted);font-size:12px;">Nenhuma posição cadastrada.</div>';
  } else {
    posList.innerHTML = state.positions.map(pos => `
      <div class="admin-pos-item">
        <div>
          <strong class="mono">${escapeHtml(pos.pair)}</strong>
          <span class="side-tag ${pos.side === 'BUY' ? 'side-buy' : 'side-sell'}" style="margin:0 6px;">${escapeHtml(pos.side)}</span>
          <span class="mono">${Number(pos.lots).toFixed(2)} lotes</span>
          <span class="mono ${pos.pnl >= 0 ? 'positive' : 'danger'}" style="margin-left:8px;">(${formatMoney(pos.pnl, true)})</span>
        </div>
        <button class="btn btn-danger-outline btn-sm" onclick="deletePosition('${escapeHtml(pos.id)}')">Remover</button>
      </div>
    `).join('');
  }

  const wdTbody = document.getElementById('admin-withdrawals-tbody');
  wdTbody.innerHTML = state.withdrawals.map(w => `
    <tr>
      <td>
        <div class="mono" style="font-weight:600;">${escapeHtml(w.id)}</div>
        <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(w.date)}</div>
      </td>
      <td>
        <div style="font-weight:600;">${escapeHtml(w.method)}</div>
        <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(w.destination)}</div>
      </td>
      <td class="mono"><strong>$ ${Number(w.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong></td>
      <td>${getStatusBadge(w.status)}</td>
      <td><div class="reason-box ${w.status === 'rejected' ? 'is-rejected' : ''}">${escapeHtml(w.reason || '—')}</div></td>
      <td class="text-right">
        <div class="action-btn-group">
          <button class="btn btn-secondary btn-sm" onclick="openEditWithdrawalModal('${escapeHtml(w.id)}')">Editar</button>
          <button class="btn btn-danger-outline btn-sm" onclick="deleteWithdrawal('${escapeHtml(w.id)}')">Excluir</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderAll() {
  renderPortfolio();
  renderWithdrawals();
  renderAdmin();
}

/* Admin Actions */
window.deletePosition = function(id) {
  state.positions = state.positions.filter(p => p.id !== id);
  saveState();
  renderAll();
  showToast('Posição removida do portfólio.');
};

window.deleteWithdrawal = function(id) {
  state.withdrawals = state.withdrawals.filter(w => w.id !== id);
  saveState();
  renderAll();
  showToast('Registro de saque excluído.');
};

/* Modal Logic */
function openModal({ mode, wd = null }) {
  const backdrop = document.getElementById('modal-backdrop');
  const title = document.getElementById('modal-title');
  const statusGroup = document.getElementById('m-status-group');
  const dateGroup = document.getElementById('m-date-group');
  const reasonGroup = document.getElementById('m-reason-group');

  document.getElementById('modal-mode').value = mode;
  document.getElementById('modal-wd-id').value = wd ? wd.id : '';

  if (mode === 'user-request') {
    title.textContent = 'Solicitar Saque (Simulação)';
    statusGroup.style.display = 'none';
    dateGroup.style.display = 'none';
    reasonGroup.style.display = 'none';
    document.getElementById('m-amount').value = '1000.00';
    document.getElementById('m-method').value = 'PIX';
    document.getElementById('m-destination').value = '';
    document.getElementById('m-reason').value = '';
  } else {
    title.textContent = mode === 'admin-edit' ? `Editar Saque ${wd.id}` : 'Novo Registro de Saque (Admin)';
    statusGroup.style.display = 'flex';
    dateGroup.style.display = 'flex';
    reasonGroup.style.display = 'flex';

    const now = new Date();
    const formattedNow = now.toLocaleDateString('pt-BR') + ' ' + now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    document.getElementById('m-amount').value = wd ? wd.amount : '2500.00';
    document.getElementById('m-method').value = wd ? wd.method : 'PIX';
    document.getElementById('m-destination').value = wd ? wd.destination : '';
    document.getElementById('m-status').value = wd ? wd.status : 'rejected';
    document.getElementById('m-date').value = wd ? wd.date : formattedNow;
    document.getElementById('m-reason').value = wd ? (wd.reason || '') : 'Divergência de dados bancários na validação.';
  }

  backdrop.hidden = false;
}

function closeModal() {
  document.getElementById('modal-backdrop').hidden = true;
}

window.openEditWithdrawalModal = function(id) {
  const wd = state.withdrawals.find(w => w.id === id);
  if (wd) openModal({ mode: 'admin-edit', wd });
};

/* Event Listeners */
document.addEventListener('DOMContentLoaded', () => {
  // Navigation
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('goto-admin-positions').addEventListener('click', () => switchView('admin'));
  document.getElementById('goto-admin-withdrawals').addEventListener('click', () => switchView('admin'));

  // Mobile sidebar
  document.getElementById('open-sidebar-btn').addEventListener('click', openMobileSidebar);
  document.getElementById('close-sidebar-btn').addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);

  // Currency Toggle
  document.querySelectorAll('.currency-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.currency = btn.dataset.currency;
      document.querySelectorAll('.currency-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      saveState();
      renderAll();
    });
  });

  // Sync initial currency button state
  document.querySelectorAll('.currency-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.currency === state.currency);
  });

  // Withdrawal Filters
  document.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      currentWithdrawalFilter = pill.dataset.filter;
      document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      renderWithdrawals();
    });
  });

  // Topbar Withdraw Button & Admin New Withdrawal Button
  document.getElementById('topbar-withdraw-btn').addEventListener('click', () => openModal({ mode: 'user-request' }));
  document.getElementById('admin-new-wd-btn').addEventListener('click', () => openModal({ mode: 'admin-create' }));
  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-cancel-btn').addEventListener('click', closeModal);

  // Modal Form Submit
  document.getElementById('modal-form').addEventListener('submit', e => {
    e.preventDefault();
    const mode = document.getElementById('modal-mode').value;
    const amount = parseFloat(document.getElementById('m-amount').value);
    const method = document.getElementById('m-method').value;
    const destination = document.getElementById('m-destination').value.trim();

    if (mode === 'user-request') {
      const now = new Date();
      const dateStr = now.toLocaleDateString('pt-BR') + ' ' + now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const newId = 'SAQ-' + Math.floor(9050 + Math.random() * 900);
      state.withdrawals.unshift({
        id: newId,
        date: dateStr,
        method,
        destination,
        amount,
        status: 'pending',
        reason: 'Solicitação recebida. Aguardando análise de compliance.'
      });
      saveState();
      renderAll();
      closeModal();
      switchView('withdrawals');
      showToast(`Saque ${newId} solicitado e enviado para análise.`);
    } else if (mode === 'admin-create') {
      const newId = 'SAQ-' + Math.floor(9050 + Math.random() * 900);
      state.withdrawals.unshift({
        id: newId,
        date: document.getElementById('m-date').value.trim(),
        method,
        destination,
        amount,
        status: document.getElementById('m-status').value,
        reason: document.getElementById('m-reason').value.trim()
      });
      saveState();
      renderAll();
      closeModal();
      showToast(`Registro ${newId} adicionado ao histórico.`);
    } else if (mode === 'admin-edit') {
      const id = document.getElementById('modal-wd-id').value;
      const idx = state.withdrawals.findIndex(w => w.id === id);
      if (idx !== -1) {
        state.withdrawals[idx] = {
          ...state.withdrawals[idx],
          amount,
          method,
          destination,
          status: document.getElementById('m-status').value,
          date: document.getElementById('m-date').value.trim(),
          reason: document.getElementById('m-reason').value.trim()
        };
        saveState();
        renderAll();
        closeModal();
        showToast(`Saque ${id} atualizado com sucesso.`);
      }
    }
  });

  // Admin Portfolio Form (auto-sync on input/change + explicit save button)
  const syncPortfolioFromAdminForm = () => {
    state.portfolio = {
      ...state.portfolio,
      holder: document.getElementById('adm-holder').value.trim() || state.portfolio.holder,
      accountId: document.getElementById('adm-account-id').value.trim() || state.portfolio.accountId,
      consolidatedBalance: parseFloat(document.getElementById('adm-balance').value) || 0,
      equityBase: parseFloat(document.getElementById('adm-equity-base').value) || 0,
      floatingPnl: parseFloat(document.getElementById('adm-floating-pnl').value) || 0,
      usedMargin: parseFloat(document.getElementById('adm-used-margin').value) || 0,
      leverage: document.getElementById('adm-leverage').value,
      kycStatus: document.getElementById('adm-kyc').value
    };
    saveState();
    renderPortfolio();
  };

  const adminPortfolioForm = document.getElementById('admin-portfolio-form');
  adminPortfolioForm.addEventListener('input', syncPortfolioFromAdminForm);
  adminPortfolioForm.addEventListener('change', syncPortfolioFromAdminForm);
  adminPortfolioForm.addEventListener('submit', e => {
    e.preventDefault();
    syncPortfolioFromAdminForm();
    renderAdmin();
    showToast('Dados do portfólio atualizados!');
  });

  // Admin Add Position Form
  document.getElementById('admin-position-form').addEventListener('submit', e => {
    e.preventDefault();
    const newPos = {
      id: 'pos-' + Date.now(),
      pair: document.getElementById('adm-pos-pair').value.trim().toUpperCase(),
      side: document.getElementById('adm-pos-side').value,
      lots: parseFloat(document.getElementById('adm-pos-lots').value) || 1,
      entry: parseFloat(document.getElementById('adm-pos-entry').value) || 1,
      current: parseFloat(document.getElementById('adm-pos-current').value) || 1,
      pnl: parseFloat(document.getElementById('adm-pos-pnl').value) || 0
    };
    state.positions.unshift(newPos);
    saveState();
    renderAll();
    showToast(`Posição ${newPos.pair} adicionada.`);
  });

  // Admin Reset Data
  document.getElementById('admin-reset-btn').addEventListener('click', () => {
    state = structuredClone(DEFAULT_STATE);
    saveState();
    renderAll();
    showToast('Dados restaurados para o padrão inicial.', 'success');
  });

  // Mobile keyboard helper: keep focused field visible above virtual keyboard
  const scrollFocusedIntoView = () => {
    const el = document.activeElement;
    if (!el || !['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return;
    if (window.innerWidth <= 900) {
      setTimeout(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 280);
    }
  };

  document.addEventListener('focusin', scrollFocusedIntoView);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scrollFocusedIntoView);
  }

  renderAll();
  renderMarkets();
  setInterval(tickMarkets, 2500);
});
