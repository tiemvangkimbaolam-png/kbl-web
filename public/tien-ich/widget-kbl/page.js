import { widgetSnapshot, widgetState, widgetMoney, widgetClock, KBL_WIDGET_FEATURED } from './gold-core.mjs';
import { readInstallSource } from './install-flow.mjs';
const $ = id => document.getElementById(id);
const root = $('widget-preview');
const theme = 'copper';
let size = 'medium', snapshot = null, previewNow = 0, lastError = '', installSource = '';
let sequence = 0, pendingController = null;
const scriptName = () => 'KBL Gia Vang Dong';
const fileBase = () => 'KBL_Gia_Vang_Dong';
const labels = { small: 'nhỏ', medium: 'vừa', large: 'lớn' };
const androidSizeLabels = { small: 'Chỉ Vàng 999.9 (vừa khít khung)', medium: '3 loại (999.9 · 980 · 610)', large: 'Đủ bảng giá' };
const androidBgLabels = { peach: 'Nền Hồng đào', clear: 'Trong suốt chữ trắng', 'clear-dark': 'Trong suốt chữ tối' };
let platform = detectInitialPlatform();
let androidSize = 'small';
let androidBg = 'peach';
let deferredPwaPrompt = null;

function detectInitialPlatform() {
  try {
    const search = String(location?.search || '');
    const hash = String(location?.hash || '').toLowerCase();
    const osParam = new URLSearchParams(search).get('os')?.toLowerCase();
    if (osParam === 'android' || hash === '#android') return 'android';
    if (osParam === 'iphone' || osParam === 'ios' || hash === '#iphone') return 'iphone';
    if (/android/i.test(String(navigator?.userAgent || ''))) return 'android';
  } catch {}
  return 'iphone';
}

function androidWidgetUrl() {
  const origin = (location?.origin && /^https?:/i.test(location.origin)) ? location.origin : 'https://tiemvangkimbaolam.id.vn';
  return origin + '/tien-ich/widget-kbl/android.html?size=' + androidSize + (androidBg !== 'peach' ? '&bg=' + androidBg : '');
}

function androidHtmlSnippet() {
  const url = androidWidgetUrl();
  return '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body,iframe{margin:0;padding:0;width:100%;height:100%;border:0;overflow:hidden;background:transparent}</style></head><body><iframe src="' + url + '" title="Giá vàng Kim Bảo Lâm"></iframe></body></html>';
}

function syncAndroidControls() {
  const anSummary = $('android-summary');
  if (anSummary) anSummary.textContent = androidBgLabels[androidBg] + ' · ' + androidSizeLabels[androidSize];
  const anUrlInput = $('android-widget-url');
  if (anUrlInput) anUrlInput.value = androidWidgetUrl();
  const anHtmlArea = $('android-html-code');
  if (anHtmlArea) anHtmlArea.value = androidHtmlSnippet();
  const anPreview = $('open-android-preview');
  if (anPreview) anPreview.href = './android.html?size=' + androidSize + (androidBg !== 'peach' ? '&bg=' + androidBg : '') + '&view=app';
  document.querySelectorAll('[data-android-size]').forEach(el => el.setAttribute?.('aria-pressed', String(el.dataset?.androidSize === androidSize)));
  document.querySelectorAll('[data-android-bg]').forEach(el => el.setAttribute?.('aria-pressed', String(el.dataset?.androidBg === androidBg)));
}

function syncPlatformUI() {
  const cardsWrap = $('install-cards'), guideWrap = $('guide-stack');
  if (cardsWrap && cardsWrap.dataset) cardsWrap.dataset.activePlatform = platform;
  if (guideWrap && guideWrap.dataset) guideWrap.dataset.activePlatform = platform;
  const ipCard = $('iphone-card'), anCard = $('android-card');
  if (ipCard) ipCard.hidden = false;
  if (anCard) anCard.hidden = false;
  document.querySelectorAll('[data-platform]').forEach(el => el.setAttribute?.('aria-pressed', String(el.dataset?.platform === platform)));
  document.querySelectorAll('[data-guide-jump]').forEach(el => el.classList?.toggle('is-active', el.dataset?.guideJump === platform));
}

function node(tag, text, className = '') { const el = document.createElement(tag); el.textContent = text; el.className = className; return el; }
function render() {
  root.dataset.theme = theme; root.className = 'gold-widget ' + size;
  const baseNow = previewNow || Date.now();
  let state = widgetState(snapshot, baseNow, Boolean(lastError));
  if (!state.rows?.length && snapshot?.rows?.length) {
    state = { rows: snapshot.rows, stale: true, expired: false, sourceAt: Math.min(...snapshot.rows.map(r => r.capturedAt)) };
  }
  const body = $('widget-body'); body.replaceChildren();
  if (!state.rows.length) body.append(node('p', lastError || 'Chưa có bảng giá được công bố.', 'preview-empty'));
  else if (size === 'small') {
    const row = state.rows[0]; body.append(node('p', 'Vàng 999.9', 'small-price-label'));
    for (const [label, value] of [['Mua vào', row.buy], ['Bán ra', row.sell]]) { const line = node('div', '', 'small-price-line'); line.append(node('small', label), node('strong', widgetMoney(value))); body.append(line); }
  } else {
    const head = node('div', '', 'widget-table-head'); ['Loại vàng', 'Mua vào', 'Bán ra'].forEach(label => head.append(node('span', label))); body.append(head);
    const rows = size === 'large' ? state.rows : KBL_WIDGET_FEATURED.flatMap(code => state.rows.filter(row => row.code === code));
    for (const row of rows) { const line = node('div', '', 'widget-row'); ['Vàng ' + (row.code === '9999' ? '999.9' : row.code), widgetMoney(row.buy), widgetMoney(row.sell)].forEach(value => line.append(node('span', value))); body.append(line); }
  }
  $('widget-freshness').textContent = state.rows.length ? 'Giá tại tiệm KBL' : 'Chạm widget để mở website';
  $('widget-time').textContent = state.sourceAt ? widgetClock(state.sourceAt) : '—';
  $('selection-summary').textContent = 'Hồng đào vàng đồng' + ' · Cỡ ' + labels[size] + ' đang xem trước';
  syncAndroidControls();
  $('download-widget').href = './' + fileBase() + '.js'; $('download-widget').download = fileBase() + '.js';
  $('view-code').href = './' + fileBase() + '.js'; $('script-name').textContent = scriptName();
  $('open-widget').href = 'scriptable:///run/' + encodeURIComponent(scriptName());
  syncPlatformUI();
}
async function prepareInstall() {
  const button = $('copy-widget'); button.disabled = true;
  try {
    const source = await readInstallSource(); installSource = source.code;
    $('install-code').value = installSource;
    button.disabled = false; button.textContent = 'Sao chép mã widget';
    $('download-status').textContent = 'Mã đã sẵn sàng. Sao chép rồi dán vào script mới trong Scriptable.';
  } catch (error) {
    button.textContent = 'Mã chưa sẵn sàng'; $('download-status').textContent = error.message;
  }
}
async function refreshPrices() {
  const current = ++sequence; pendingController?.abort(); pendingController = new AbortController();
  const timer = setTimeout(() => pendingController?.abort(), 15000);
  try {
    const response = await fetch('/api/public/prices', { headers: { Accept: 'application/json' }, cache: 'no-store', signal: pendingController.signal });
    if (!response.ok) throw Error('Chưa lấy được giá. Xem bảng giá tại website của tiệm.');
    const data = await response.text(); if (data.length > 2000000) throw Error('Bảng giá chưa sẵn sàng.');
    const parsed = JSON.parse(data);
    const refNow = Math.max(Date.now(), Number(parsed?.sourceAt) || 0, ...((parsed?.prices || []).map(p => Number(p?.capturedAt) || 0)));
    const next = widgetSnapshot(parsed, refNow);
    if (current !== sequence) return; snapshot = next; previewNow = refNow; lastError = '';
  } catch (error) { if (current !== sequence) return; lastError = 'Chưa lấy được giá mới. Bản cài widget vẫn có thể tải bên dưới.'; }
  finally { clearTimeout(timer); if (current === sequence) render(); }
}
document.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => {
  size = button.dataset.size;
  document.querySelectorAll('[data-size]').forEach(el => el.setAttribute('aria-pressed', String(el === button))); render();
}));
document.querySelectorAll('[data-platform]').forEach(button => button.addEventListener('click', () => {
  platform = button.dataset.platform === 'android' ? 'android' : 'iphone';
  syncPlatformUI();
  $(platform === 'android' ? 'android-card' : 'iphone-card')?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
}));
document.querySelectorAll('[data-android-size]').forEach(button => button.addEventListener('click', () => {
  androidSize = button.dataset.androidSize || 'small';
  size = androidSize;
  document.querySelectorAll('[data-size]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.size === size)));
  render();
}));
document.querySelectorAll('[data-android-bg]').forEach(button => button.addEventListener('click', () => {
  androidBg = button.dataset.androidBg || 'peach';
  syncAndroidControls();
}));
$('copy-kwgt-formula')?.addEventListener('click', () => {
  const field = $('kwgt-formula');
  const text = field?.value || '';
  const status = $('kwgt-status');
  if (!text) return;
  const fallbackSelect = () => {
    if (field) { field.focus?.(); field.select?.(); field.setSelectionRange?.(0, text.length); }
    if (status) status.textContent = 'Đã chọn sẵn công thức KWGT ở ô trên. Nhấn giữ → Sao chép rồi dán vào Text trong KWGT.';
  };
  let req;
  try {
    if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
    req = navigator.clipboard.writeText(text);
  } catch (_) { fallbackSelect(); return; }
  Promise.resolve(req).then(() => {
    if (status) status.textContent = 'Đã sao chép công thức KWGT (Chỉ Vàng 999.9 · Trong suốt 100%). Mở KWGT → Create → dấu + → Text → Dán → Lưu!';
  }).catch(fallbackSelect);
});
$('copy-android-url')?.addEventListener('click', () => {
  const url = androidWidgetUrl();
  const field = $('android-widget-url');
  const status = $('android-status');
  const fallbackSelect = () => {
    if (field) { field.focus?.(); field.select?.(); field.setSelectionRange?.(0, url.length); }
    if (status) status.textContent = 'Đã chọn sẵn đường dẫn ở ô trên. Nhấn giữ → Sao chép rồi dán vào ứng dụng AnyWidget.';
  };
  let req;
  try {
    if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
    req = navigator.clipboard.writeText(url);
  } catch (_) { fallbackSelect(); return; }
  Promise.resolve(req).then(() => {
    if (status) status.textContent = 'Đã sao chép link Widget Android (' + androidSizeLabels[androidSize] + '). Dán vào ô URL trong AnyWidget là xong!';
  }).catch(fallbackSelect);
});
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault?.();
  deferredPwaPrompt = event;
  const pwaBtn = $('install-android-pwa');
  if (pwaBtn) pwaBtn.hidden = false;
});
$('install-android-pwa')?.addEventListener('click', async () => {
  if (!deferredPwaPrompt) return;
  deferredPwaPrompt.prompt();
  try { await deferredPwaPrompt.userChoice; } catch {}
  deferredPwaPrompt = null;
  const pwaBtn = $('install-android-pwa');
  if (pwaBtn) pwaBtn.hidden = true;
});
$('download-widget').addEventListener('click', () => {
  $('download-status').textContent = 'Tệp .js dành cho iCloud Drive → Scriptable. Nếu chia sẻ tệp báo lỗi UTI, dùng Sao chép mã widget và dán trong ứng dụng.';
});
$('copy-widget').addEventListener('click', () => {
  if (!installSource) return;
  // The source is preloaded, so Safari's clipboard call stays inside the user gesture.
  let request;
  try {
    if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
    request = navigator.clipboard.writeText(installSource);
  } catch (_) { showManualCopy(); return; }
  Promise.resolve(request).then(() => {
    $('add-widget').hidden = false;
    $('download-status').textContent = 'Đã sao chép mã. Mở Scriptable → dán vào trang trắng → đặt tên KBL Gia Vang Dong → bấm ▶ để xem thử.';
  }).catch(showManualCopy);
});
function showManualCopy() {
  $('manual-copy').open = true;
  const field = $('install-code'); field.focus(); field.select(); field.setSelectionRange(0, field.value.length);
  $('add-widget').hidden = false;
  $('download-status').textContent = 'Safari chưa cho sao chép tự động. Nhấn giữ vùng mã bên dưới → Chọn tất cả → Sao chép, rồi mở Scriptable để dán.';
}
render(); void refreshPrices(); void prepareInstall();
const poller = setInterval(() => { if (!document.hidden) void refreshPrices(); }, 60000);
window.addEventListener('pagehide', () => { clearInterval(poller); pendingController?.abort(); });
window.addEventListener('pageshow', event => { if (event.persisted) { location.reload(); } });
