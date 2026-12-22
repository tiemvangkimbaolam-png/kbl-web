import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { widgetSnapshot, widgetState, widgetMoney, widgetClock, KBL_WIDGET_FEATURED } from '../lib/kbl/widget-core.mjs';

const root = new URL('../public/tien-ich/widget-kbl/', import.meta.url);

test('Android widget page, manifest, CSS and JS exist and obey strict CSP', () => {
  const html = fs.readFileSync(new URL('android.html', root), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(new URL('android.webmanifest', root), 'utf8'));
  const css = fs.readFileSync(new URL('android-widget.css', root), 'utf8');
  const js = fs.readFileSync(new URL('android-widget.js', root), 'utf8');

  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, /<script(?![^>]*src=)/i);
  assert.doesNotMatch(html, /\son(?:click|load|input)=/i);
  assert.match(html, /id="aw-refresh"/);
  assert.match(html, /rel="manifest" href="\.\/android\.webmanifest"/);
  assert.equal(manifest.display, 'standalone');
  assert.match(manifest.start_url, /\/tien-ich\/widget-kbl\/android\.html/);
  assert.ok(css.includes('.android-card'));
  assert.ok(js.includes('/api/public/prices'));
});

test('Android widget page renders live prices across small, medium and large sizes', async () => {
  const jsSource = fs.readFileSync(new URL('android-widget.js', root), 'utf8').replace(/^import .*;\r?\n/gm, '');
  const now = Date.now();
  const payload = {
    sourceAt: now,
    prices: [
      { code: '9999', buy: 11702000, sell: 12002000, unit: 'đồng/chỉ', capturedAt: now - 5000 },
      { code: '980', buy: 11320000, sell: 11820000, unit: 'đồng/chỉ', capturedAt: now - 5000 },
      { code: '750', buy: 8600000, sell: 9200000, unit: 'đồng/chỉ', capturedAt: now - 5000 },
      { code: '610', buy: 6870000, sell: 7470000, unit: 'đồng/chỉ', capturedAt: now - 5000 }
    ]
  };

  for (const sz of ['small', 'medium', 'large']) {
    const texts = [];
    const elements = new Map();
    const makeEl = (id) => {
      const el = {
        id,
        className: '',
        textContent: '',
        hidden: true,
        classList: { add() {}, remove() {} },
        children: [],
        replaceChildren() { this.children = []; },
        append(...items) {
          for (const item of items) {
            this.children.push(item);
            if (item && item.textContent) texts.push(item.textContent);
            if (item && Array.isArray(item.children)) {
              for (const c of item.children) if (c && c.textContent) texts.push(c.textContent);
            }
          }
        },
        addEventListener() {}
      };
      return el;
    };
    const getById = (id) => {
      if (!elements.has(id)) elements.set(id, makeEl(id));
      return elements.get(id);
    };
    const store = new Map();
    const ctx = {
      URLSearchParams,
      Date,
      Math,
      Number,
      JSON,
      Promise,
      AbortController,
      setTimeout: () => 0,
      clearTimeout() {},
      setInterval: () => 0,
      clearInterval() {},
      location: { search: '?size=' + sz, origin: 'https://tiemvangkimbaolam.id.vn' },
      localStorage: { getItem: (k) => store.get(k) || null, setItem: (k, v) => store.set(k, v) },
      document: {
        hidden: false,
        body: { classList: { add() {} } },
        getElementById: getById,
        createElement: () => makeEl(Symbol())
      },
      window: { addEventListener() {}, matchMedia: () => ({ matches: false }) },
      fetch: async () => ({ ok: true, text: async () => JSON.stringify(payload) }),
      widgetSnapshot,
      widgetState,
      widgetMoney,
      widgetClock,
      KBL_WIDGET_FEATURED
    };
    vm.createContext(ctx);
    vm.runInContext(jsSource, ctx);
    await new Promise(r => setTimeout(r, 25));

    assert.equal(getById('android-widget-card').className, 'android-card size-' + sz);
    assert.ok(texts.includes('12.002.000'), 'expected 999.9 sell price in size=' + sz);
    if (sz === 'small') assert.ok(!texts.includes('610') && !texts.includes('980'));
    if (sz === 'medium') { assert.ok(texts.includes('980')); assert.ok(texts.includes('610')); assert.ok(!texts.includes('750')); }
    if (sz === 'large') assert.ok(texts.includes('750'));
    assert.ok(store.has('kbl_android_widget_prices_v1'), 'expected cached snapshot in localStorage');
  }
});

test('Main widget setup page exposes Android platform switcher, copy URL and Play Store link', async () => {
  const html = fs.readFileSync(new URL('index.html', root), 'utf8');
  assert.match(html, /data-platform="android"/);
  assert.match(html, /id="android-card"/);
  assert.match(html, /id="copy-android-url"/);
  assert.match(html, /play\.google\.com\/store\/apps\/details\?id=com\.webwidget\.app/);

  const source = fs.readFileSync(new URL('page.js', root), 'utf8').replace(/^import .*;\r?\n/gm, '');
  const elements = new Map();
  const copied = [];
  const makeEl = (id) => {
    if (!elements.has(id)) {
      elements.set(id, {
        hidden: false,
        disabled: false,
        value: '',
        href: '',
        textContent: '',
        dataset: {},
        replaceChildren() {},
        append() {},
        setAttribute() {},
        addEventListener(ev, fn) { this[ev] = fn; }
      });
    }
    return elements.get(id);
  };
  const ctx = {
    URLSearchParams,
    document: { getElementById: makeEl, querySelectorAll: () => [], createElement: () => makeEl(Symbol()), hidden: false },
    window: { addEventListener() {} },
    location: { search: '?os=android', hash: '', origin: 'https://tiemvangkimbaolam.id.vn', reload() {} },
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14)', clipboard: { writeText: (v) => { copied.push(v); return Promise.resolve(); } } },
    AbortController,
    Date,
    Promise,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    readInstallSource: async () => ({ code: '// test', name: 'KBL Gia Vang Dong' }),
    widgetSnapshot() {},
    widgetState: () => ({ rows: [] }),
    widgetMoney() {},
    widgetClock() {},
    KBL_WIDGET_FEATURED: [],
    fetch: async () => { throw Error('offline'); }
  };
  vm.createContext(ctx);
  vm.runInContext(source, ctx);
  await new Promise(r => setTimeout(r, 25));

  assert.equal(makeEl('iphone-card').hidden, false);
  assert.equal(makeEl('android-card').hidden, false);
  assert.equal(makeEl('install-cards').dataset.activePlatform, 'android');
  assert.equal(makeEl('guide-stack').dataset.activePlatform, 'android');
  assert.equal(makeEl('android-widget-url').value, 'https://tiemvangkimbaolam.id.vn/tien-ich/widget-kbl/android.html?size=small');
  assert.match(makeEl('android-html-code').value, /https:\/\/tiemvangkimbaolam\.id\.vn\/tien-ich\/widget-kbl\/android\.html\?size=small/);
  assert.ok(fs.existsSync(new URL('KBL_Widget_Android.html', root)));
  assert.match(html, /id="copy-kwgt-formula"/);
  assert.match(html, /play\.google\.com\/store\/apps\/details\?id=org\.kustom\.widget/);
  makeEl('copy-android-url').click();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(copied, ['https://tiemvangkimbaolam.id.vn/tien-ich/widget-kbl/android.html?size=small']);
});
