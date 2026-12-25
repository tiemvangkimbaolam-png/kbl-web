import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const db = new DatabaseSync(':memory:');
let writeStatements = 0;
let rowsChanged = 0;

function resetCounters() {
  writeStatements = 0;
  rowsChanged = 0;
}

const isWriteSql = (q) => /^\s*(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(String(q || ''));

function stmt(q, args = []) {
  return {
    bind(...v) { return stmt(q, v); },
    async first() {
      const r = db.prepare(q).get(...args) ?? null;
      if (isWriteSql(q)) {
        writeStatements++;
        if (r) rowsChanged++;
      }
      return r;
    },
    async all() { return { results: db.prepare(q).all(...args) }; },
    async run() {
      const r = db.prepare(q).run(...args);
      if (isWriteSql(q)) {
        writeStatements++;
        rowsChanged += Number(r.changes || 0);
      }
      return { meta: { changes: Number(r.changes || 0) } };
    }
  };
}

const DB = {
  prepare: (q) => stmt(q),
  async batch(list) {
    db.exec('BEGIN');
    try {
      const out = [];
      for (const s of list) out.push(await s.run());
      db.exec('COMMIT');
      return out;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
};

const env = {
  DB,
  KBL_PRICE_ENCRYPTION_KEY: 'a'.repeat(64),
  KBL_SOCIAL_ENCRYPTION_KEY: 'b'.repeat(64)
};

let mods;
before(async () => {
  for (const f of fs.readdirSync('drizzle').filter((f) => f.endsWith('.sql')).sort()) {
    db.exec(fs.readFileSync(path.join('drizzle', f), 'utf8'));
  }
  globalThis.__D1_WRITE_BUDGET_ENV = env;
  fs.mkdirSync('.sites-runtime', { recursive: true });
  const { build } = createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild');
  await build({
    stdin: {
      contents: [
        "export * as CP from './lib/kbl/cloud-price';",
        "export * as POS from './lib/kbl/pos';",
        "export * as Z from './lib/kbl/zernio';",
        "export * as API from './lib/kbl/api';"
      ].join('\n'),
      resolveDir: process.cwd()
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: '.sites-runtime/d1-write-budget-tests.mjs',
    plugins: [{
      name: 'cf',
      setup(b) {
        b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'cf', namespace: 'cf' }));
        b.onLoad({ filter: /.*/, namespace: 'cf' }, () => ({ contents: 'export const env = globalThis.__D1_WRITE_BUDGET_ENV;' }));
      }
    }]
  });
  mods = await import(pathToFileURL(path.resolve('.sites-runtime/d1-write-budget-tests.mjs')) + '?' + Date.now());
});

test('0008 migration removes unused legacy browser AI accounts & commands while keeping POS worker and data intact', () => {
  const mdb = new DatabaseSync(':memory:');
  const files = fs.readdirSync('drizzle').filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    if (f.startsWith('0008_')) break;
    mdb.exec(fs.readFileSync(path.join('drizzle', f), 'utf8'));
  }
  const ins = mdb.prepare('INSERT INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)');
  ins.run('account', 'deepseek-1', JSON.stringify({ label: 'Bón', status: 'offline' }), 1, 1);
  ins.run('account', 'gemini-1', JSON.stringify({ label: 'Tủn', status: 'offline' }), 1, 1);
  ins.run('command', 'cmd-1', JSON.stringify({ operation: 'pair', status: 'pending' }), 1, 1);
  ins.run('worker', 'w-1', JSON.stringify({ label: 'POS Windows', status: 'online' }), 1, 1);
  ins.run('pos-binding', 'main', JSON.stringify({ workerId: 'w-1' }), 1, 1);
  ins.run('product', 'pos-sku1', JSON.stringify({ sku: 'KBL-01', published: true }), 1, 1);
  ins.run('price', 'pos-9999', JSON.stringify({ code: '9999', sell: 12000000 }), 1, 1);

  const m0008 = files.find((f) => f.startsWith('0008_'));
  assert.ok(m0008, '0008 migration exists');
  mdb.exec(fs.readFileSync(path.join('drizzle', m0008), 'utf8'));

  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM records WHERE kind='account'").get().n, 0);
  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM records WHERE kind='command'").get().n, 0);
  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM records WHERE kind='worker'").get().n, 1);
  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM records WHERE kind='pos-binding'").get().n, 1);
  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM records WHERE kind='product'").get().n, 1);
  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM records WHERE kind='price'").get().n, 1);
  mdb.close();
});

test('unchanged pollCloudPrice cron ticks execute 0 D1 writes inside the freshness window', async () => {
  const at = 1798000000000;
  db.prepare("INSERT OR REPLACE INTO records(kind,id,data,created_at,updated_at) VALUES('pos-binding','main',?,?,?)")
    .run(JSON.stringify({ workerId: 'w-main' }), at, at);
  await mods.CP.configureCloudPrice('w-main', {
    revision: 1,
    config: {
      enabled: true,
      relayUrl: 'https://script.google.com/macros/s/FIXTURE_BUDGET_123456/exec',
      relayToken: 'FIXTURE_TOKEN_1234567890',
      markupVnd: 100000,
      pollMs: 12000,
      spreads: { '9999': 300000, '980': 300000, '750': 500000, '610': 400000, '585': 500000, '416': 500000 }
    }
  });
  const okResp = () => new Response(JSON.stringify({ status: 'success', symbol: 'BK', ask: '120,000' }), { headers: { 'content-type': 'application/json' } });

  // Initial poll writes snapshot + state (only 2 writes, no lock churn)
  resetCounters();
  await mods.CP.pollCloudPrice({ now: at, fetcher: async () => okResp() });
  assert.equal(writeStatements, 2);

  // Next 2 minutes with unchanged price: 0 D1 writes!
  resetCounters();
  await mods.CP.pollCloudPrice({ now: at + 60000, fetcher: async () => okResp() });
  await mods.CP.pollCloudPrice({ now: at + 120000, fetcher: async () => okResp() });
  assert.equal(writeStatements, 0, 'Unchanged cron ticks within freshness window must perform 0 D1 writes');

  // After 3.5 min (210s), refreshes freshness stamp cleanly with only 2 writes
  resetCounters();
  await mods.CP.pollCloudPrice({ now: at + 220000, fetcher: async () => okResp() });
  assert.equal(writeStatements, 2);
});

test('POS product snapshot with 1 changed item out of 20 only updates the 1 changed product row', async () => {
  const makeItems = (priceOfFirst) => Array.from({ length: 20 }, (_, i) => ({
    sku: `SKU-${String(i).padStart(3, '0')}`,
    name: `Nhẫn mẫu ${i}`,
    category: 'nhan',
    purity: '610',
    weight: 1.0,
    price: i === 0 ? priceOfFirst : 7500000 + i * 10000,
    available: true,
    published: true
  }));

  await mods.POS.products('w-main', { complete: true, revision: 10, products: makeItems(7500000) });

  resetCounters();
  await mods.POS.products('w-main', { complete: true, revision: 11, products: makeItems(7600000) });
  // Only 1 product changed + marker insert/delete + pos-sync + pos-stock = <= 6 rows changed (NOT 20+!)
  assert.ok(rowsChanged <= 6, `Expected <= 6 changed rows when 1/20 product changed, got ${rowsChanged}`);
});

test('idle processZernio executes 0 D1 writes (no publishing-lock churn)', async () => {
  const at = Date.now();
  db.prepare("INSERT OR REPLACE INTO records(kind,id,data,created_at,updated_at) VALUES('settings','main',?,?,?)")
    .run(JSON.stringify({ publicationEnabled: true }), at, at);
  db.prepare("INSERT OR REPLACE INTO records(kind,id,data,created_at,updated_at) VALUES('zernio-config','tiktok',?,?,?)")
    .run(JSON.stringify({ enabled: true, accountId: 'acc-1', enabledAt: at - 60000 }), at, at);

  resetCounters();
  await mods.Z.processZernio('https://tiemvangkimbaolam.id.vn');
  assert.equal(writeStatements, 0, 'Idle processZernio must not acquire/delete publishing-lock');
});
