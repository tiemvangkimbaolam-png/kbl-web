import { widgetSnapshot, widgetState, widgetMoney, widgetClock, KBL_WIDGET_FEATURED } from './gold-core.mjs';

const STORAGE_KEY = 'kbl_android_widget_prices_v1';
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const rawSize = (params.get('size') || 'medium').toLowerCase();
const size = ['small', 'medium', 'large'].includes(rawSize) ? rawSize : 'medium';
const isStandaloneView =
  params.get('source') === 'pwa' ||
  params.get('view') === 'app' ||
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

if (isStandaloneView) document.body.classList.add('standalone-view');

const card = $('android-widget-card');
if (card) card.className = 'android-card size-' + size;

let snapshot = readCachedSnapshot();
let previewNow = 0;
let lastError = '';
let sequence = 0;
let pendingController = null;
let deferredInstallPrompt = null;

function readCachedSnapshot() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.version === 1 && Array.isArray(parsed.rows) ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedSnapshot(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

function node(tag, text, className = '') {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function render() {
  const body = $('aw-body');
  if (!body) return;
  body.replaceChildren();
  const baseNow = previewNow || Date.now();
  let state = widgetState(snapshot, baseNow, Boolean(lastError));
  if (!state.rows?.length && snapshot?.rows?.length && !state.expired) {
    state = { rows: snapshot.rows, stale: true, expired: false, sourceAt: Math.min(...snapshot.rows.map(r => r.capturedAt)) };
  }

  if (!state.rows.length) {
    body.append(node('p', lastError || 'Chưa có bảng giá mới. Chạm để mở website Kim Bảo Lâm.', 'aw-empty'));
  } else if (size === 'small') {
    const row = state.rows[0];
    body.append(node('p', 'Vàng 999.9', 'aw-small-label'));
    const grid = node('div', '', 'aw-small-grid');
    for (const [label, value] of [['Mua vào', row.buy], ['Bán ra', row.sell]]) {
      const col = node('div', '', 'aw-small-col');
      col.append(node('small', label), node('strong', widgetMoney(value)));
      grid.append(col);
    }
    body.append(grid);
  } else {
    const head = node('div', '', 'aw-table-head');
    ['Loại vàng', 'Mua vào', 'Bán ra'].forEach(label => head.append(node('span', label)));
    body.append(head);
    const rows = size === 'large'
      ? state.rows
      : KBL_WIDGET_FEATURED.flatMap(code => state.rows.filter(r => r.code === code));
    for (const row of rows) {
      const line = node('div', '', 'aw-row');
      ['Vàng ' + (row.code === '9999' ? '999.9' : row.code), widgetMoney(row.buy), widgetMoney(row.sell)]
        .forEach(val => line.append(node('span', val)));
      body.append(line);
    }
  }

  const freshEl = $('aw-freshness');
  const timeEl = $('aw-time');
  if (freshEl) {
    freshEl.textContent = !state.rows.length
      ? 'Chạm để mở website KBL'
      : (state.stale ? 'Bản lưu · Chạm ↻ để làm mới' : 'Giá tại tiệm Kim Bảo Lâm');
  }
  if (timeEl) {
    timeEl.textContent = state.sourceAt ? widgetClock(state.sourceAt) : '—';
  }
}

async function refreshPrices() {
  const current = ++sequence;
  pendingController?.abort();
  pendingController = new AbortController();
  const refreshBtn = $('aw-refresh');
  if (refreshBtn) refreshBtn.classList.add('spinning');
  const timer = setTimeout(() => pendingController?.abort(), 15000);
  try {
    const res = await fetch('/api/public/prices', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: pendingController.signal
    });
    if (!res.ok) throw Error('Chưa tải được giá mới.');
    const text = await res.text();
    if (text.length > 2000000) throw Error('Dữ liệu giá chưa sẵn sàng.');
    const parsed = JSON.parse(text);
    const refNow = Math.max(
      Date.now(),
      Number(parsed?.sourceAt) || 0,
      ...((parsed?.prices || []).map(p => Number(p?.capturedAt) || 0))
    );
    const next = widgetSnapshot(parsed, refNow);
    if (current !== sequence) return;
    snapshot = next;
    previewNow = refNow;
    lastError = '';
    saveCachedSnapshot(next);
  } catch {
    if (current !== sequence) return;
    lastError = 'Chưa kết nối được máy chủ giá.';
  } finally {
    clearTimeout(timer);
    if (refreshBtn) refreshBtn.classList.remove('spinning');
    if (current === sequence) render();
  }
}

$('aw-refresh')?.addEventListener('click', event => {
  event.preventDefault();
  event.stopPropagation();
  void refreshPrices();
});

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  const installBtn = $('aw-pwa-install');
  if (installBtn) installBtn.hidden = false;
});

$('aw-pwa-install')?.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  try { await deferredInstallPrompt.userChoice; } catch {}
  deferredInstallPrompt = null;
  const installBtn = $('aw-pwa-install');
  if (installBtn) installBtn.hidden = true;
});

render();
void refreshPrices();
const poller = setInterval(() => {
  if (!document.hidden) void refreshPrices();
}, 60000);
window.addEventListener('visibilitychange', () => {
  if (!document.hidden) void refreshPrices();
});
window.addEventListener('pagehide', () => {
  clearInterval(poller);
  pendingController?.abort();
});
