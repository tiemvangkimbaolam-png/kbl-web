import { test, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { webcrypto } from 'node:crypto';
import { GUIDE_SCHEDULE_POLICY } from '../lib/kbl/guide-catalog.mjs';

const { build } = createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild');
let GUIDE, P, TPL, db;
const env = {}, realNow = Date.now;
const eveningAt = Date.parse('2026-12-06T12:02:00Z'); // 19:02 in Vietnam (UTC+7)
const photoHash = 'a'.repeat(64);

function record(kind, id, data) {
  db.prepare('INSERT INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)').run(kind, id, JSON.stringify(data), eveningAt, eveningAt);
}
function stored(kind, id) {
  const r = db.prepare('SELECT data FROM records WHERE kind=? AND id=?').get(kind, id);
  return r ? JSON.parse(r.data) : null;
}
function row(stage, story) {
  return db.prepare('SELECT * FROM jobs WHERE story_id=? AND stage=?').get(story, stage);
}

before(async () => {
  globalThis.crypto ||= webcrypto;
  globalThis.__KBL_GUIDE_TEST_ENV = env;
  fs.mkdirSync('.sites-runtime', { recursive: true });
  await build({
    stdin: {
      contents: "export * as GUIDE from './lib/kbl/guide-schedule'; export * as P from './lib/kbl/pipeline'; export * as TPL from './lib/kbl/local-template';",
      resolveDir: process.cwd(),
      loader: 'ts'
    },
    outfile: '.sites-runtime/guide-pipeline.mjs',
    bundle: true,
    format: 'esm',
    platform: 'node',
    plugins: [{
      name: 'test-env',
      setup(b) {
        b.onResolve({ filter: /^cloudflare:workers$/ }, () => ({ path: 'env', namespace: 'test-env' }));
        b.onLoad({ filter: /.*/, namespace: 'test-env' }, () => ({ contents: 'export const env=globalThis.__KBL_GUIDE_TEST_ENV;', loader: 'js' }));
      }
    }]
  });
  ({ GUIDE, P, TPL } = await import(pathToFileURL(path.resolve('.sites-runtime/guide-pipeline.mjs')).href + '?v=' + realNow()));
});

beforeEach(() => {
  Date.now = () => eveningAt;
  db = new DatabaseSync(':memory:');
  for (const name of fs.readdirSync('drizzle').filter(n => n.endsWith('.sql')).sort()) {
    db.exec(fs.readFileSync('drizzle/' + name, 'utf8').replaceAll('--> statement-breakpoint', ''));
  }
  let lock = Promise.resolve();
  env.DB = {
    prepare(query) {
      let params = [];
      const stmt = {
        bind(...args) { params = args; return stmt; },
        async first() { return db.prepare(query).get(...params) || null; },
        async all() { return { results: db.prepare(query).all(...params) }; },
        async run() { return { meta: { changes: Number(db.prepare(query).run(...params).changes) } }; }
      };
      return stmt;
    },
    batch(statements) {
      const result = lock.then(async () => {
        db.exec('BEGIN');
        try {
          const results = [];
          for (const s of statements) results.push(await s.run());
          db.exec('COMMIT');
          return results;
        } catch (e) {
          db.exec('ROLLBACK');
          throw e;
        }
      });
      lock = result.catch(() => {});
      return result;
    }
  };
  env.BUCKET = { async delete() {} };
  record('settings', 'main', {
    teamEnabled: true,
    publicationEnabled: true,
    publicationCadence: 'scheduled-and-events-v1',
    goldSchedule: ['08:00', '13:00', '19:30']
  });
  record('product', 'KBL-NHAN-01', {
    id: 'KBL-NHAN-01',
    sku: 'KBL-NHAN-01',
    name: 'Nhẫn Trơn 999.9',
    category: 'nhan',
    purity: '999.9',
    weight: 1,
    price: 14100000,
    published: true,
    available: true,
    source: 'pos',
    imageIds: [photoHash]
  });
});

afterEach(() => {
  db.close();
  Date.now = realNow;
});

test('evening 19:00 guide schedule migrates goldSchedule cleanly, captures 9:16 4-scene guide story, and passes local content + image validation', async () => {
  await GUIDE.ensureEveningGuideSchedule();
  const settings = stored('settings', 'main');
  assert.deepEqual(settings.goldSchedule, ['08:00', '13:00']);
  assert.deepEqual(settings.guideSchedule, ['19:00']);
  assert.equal(settings.guideSchedulePolicy, GUIDE_SCHEDULE_POLICY);

  const captured = await GUIDE.captureGuideSlot(eveningAt);
  assert.equal(captured.captured, true);
  assert.equal(captured.slot, 'guide:2026-12-06:19:00');

  const story = stored('story', captured.storyId);
  assert.equal(story.kind, 'guide');
  assert.equal(story.guideSpec.scenes.length, 4);
  assert.equal(story.guideProducts.length, 1);
  assert.equal(story.guideProducts[0].imageIds[0], photoHash);

  await P.tick({ housekeeping: false });
  assert.equal(row('write', captured.storyId).status, 'complete');
  assert.equal(row('review', captured.storyId).status, 'complete');
  assert.equal(row('image', captured.storyId).status, 'queued');

  const writeResult = JSON.parse(row('write', captured.storyId).result);
  assert.match(writeResult.headline, /Cẩm nang ngành vàng/);
  assert.ok(writeResult.script.length > 100);

  const assetIds = ['b'.repeat(64), 'c'.repeat(64), 'd'.repeat(64)];
  for (const aid of assetIds) {
    db.prepare("INSERT INTO assets(id,story_id,mime,bytes,purpose,public,created_at) VALUES(?,?,?,95000,'social-card',1,?)")
      .run(aid, captured.storyId, 'image/jpeg', eveningAt);
  }
  const approved = await TPL.validateLocalImages({ id: captured.storyId, ...story }, assetIds.map(assetId => ({ assetId })));
  assert.equal(approved, true);
  assert.equal(row('image-review', captured.storyId).status, 'complete');

  const duplicate = await GUIDE.captureGuideSlot(eveningAt + 30000);
  assert.equal(duplicate.duplicate, true);
});
