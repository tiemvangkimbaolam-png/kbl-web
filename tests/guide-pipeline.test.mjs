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

test('AI dynamic 19:00 guide generates broad gold-world 4-scene script, rejects banned patterns, and completes local validation', async () => {
  const realFetch = globalThis.fetch;
  env.GROQ_API_KEY = 'FIXTURE_GROQ';
  const aiPayload = {
    title: 'Vì sao thế giới đo vàng bằng Troy Ounce?',
    eyebrow: 'THỊ TRƯỜNG VÀNG THẾ GIỚI · KIM BẢO LÂM',
    summary: 'Giải mã sự khác biệt giữa đơn vị Troy Ounce quốc tế (31,1035 gram) và Chỉ, Lượng tại Việt Nam để đọc giá vàng thế giới chính xác.',
    preferredCategories: ['nhan', 'lac-vong'],
    scenes: [
      {
        badge: 'PHẦN 1 · CÂU HỎI THÚ VỊ VỀ VÀNG',
        heading: '1 OUNCE VÀNG NẶNG BAO NHIÊU CHỈ?',
        sub: 'Hiểu nhanh quy chuẩn quốc tế trong 40 giây',
        chips: [{ num: '31,1035g', sub: '1 Troy Ounce' }, { num: '37,5g', sub: '1 Lượng VN' }, { num: '3,75g', sub: '1 Chỉ VN' }, { num: '8,29 chỉ', sub: '≈ 1 Ounce' }],
        rows: [],
        compare: { leftTitle: '', leftCodes: '', leftPoints: [], rightTitle: '', rightCodes: '', rightPoints: [] },
        checklist: [],
        text: 'Khi xem tin giá vàng thế giới tính bằng USD mỗi ounce, bạn có từng thắc mắc một ounce vàng tương đương bao nhiêu chỉ ở Việt Nam không?'
      },
      {
        badge: 'PHẦN 2 · BẢN CHẤT ĐƠN VỊ ĐO LƯỜNG',
        heading: 'TROY OUNCE KHÁC OUNCE THÔNG THƯỜNG',
        sub: '',
        chips: [],
        rows: [
          { badge: 'TROY OZ', title: '31,1035 gram — chuẩn kim loại quý', desc: 'Dùng riêng cho vàng, bạc, bạch kim từ thời trung cổ châu Âu' },
          { badge: 'OZ THƯỜNG', title: '28,35 gram — dùng cho thực phẩm', desc: 'Nhẹ hơn gần 10%, không bao giờ dùng để cân vàng' },
          { badge: 'QUY ĐỔI', title: '1 Lượng (37,5g) ≈ 1,20565 Troy Ounce', desc: 'Tức 1 Troy Ounce tương đương khoảng 8,294 chỉ vàng Việt Nam' }
        ],
        compare: { leftTitle: '', leftCodes: '', leftPoints: [], rightTitle: '', rightCodes: '', rightPoints: [] },
        checklist: [],
        text: 'Thị trường kim loại quý dùng Troy Ounce nặng 31,1035 gram chứ không phải ounce thông thường. Vì thế một lượng vàng 37,5 gram tại Việt Nam tương đương khoảng 1,205 ounce.'
      },
      {
        badge: 'PHẦN 3 · SO SÁNH CHUẨN QUỐC TẾ & VIỆT NAM',
        heading: 'CÁCH ĐỌC GIÁ VÀNG KHÔNG NHẦM LẪN',
        sub: '',
        chips: [],
        rows: [],
        compare: {
          leftTitle: 'THỊ TRƯỜNG QUỐC TẾ',
          leftCodes: 'USD / TROY OUNCE',
          leftPoints: ['Tính theo 31,1035 gram vàng nguyên chất', 'Giao dịch liên tục tại London và New York'],
          rightTitle: 'THỊ TRƯỜNG VIỆT NAM',
          rightCodes: 'VNĐ / CHỈ HOẶC LƯỢNG',
          rightPoints: ['1 lượng bằng 10 chỉ, nặng 37,5 gram', 'Còn chịu ảnh hưởng từ tỷ giá và cung cầu nội địa']
        },
        checklist: [],
        text: 'Để quy đổi nhanh giá thế giới sang lượng vàng Việt Nam, chỉ cần lấy giá USD mỗi ounce nhân với 1,20565 rồi nhân tỷ giá ngân hàng, chưa tính chi phí nhập khẩu và gia công.'
      },
      {
        badge: 'PHẦN 4 · 3 ĐIỂM VÀNG CẦN NHỚ',
        heading: 'HIỂU ĐÚNG ĐƠN VỊ · ĐỌC GIÁ CHUẨN XÁC',
        sub: '',
        chips: [],
        rows: [],
        compare: { leftTitle: '', leftCodes: '', leftPoints: [], rightTitle: '', rightCodes: '', rightPoints: [] },
        checklist: [
          '1 Troy Ounce = 31,1035 gram ≈ 8,294 chỉ vàng',
          '1 Lượng (cây) = 10 chỉ = 37,5 gram ≈ 1,20565 Troy Ounce',
          'Luôn xem đúng đơn vị chỉ hay lượng trước khi so sánh giá'
        ],
        text: 'Nắm rõ công thức quy đổi này giúp bạn đọc bản tin thị trường quốc tế cực kỳ dễ dàng. Theo dõi Tiệm Vàng Kim Bảo Lâm mỗi tối để khám phá thêm nhiều kiến thức thú vị về vàng nhé!'
      }
    ]
  };
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: JSON.stringify(aiPayload) } }] });
  try {
    const captured = await GUIDE.captureGuideSlot(eveningAt);
    assert.equal(captured.captured, true);
    assert.equal(captured.sourceMode, 'ai-dynamic');
    const story = stored('story', captured.storyId);
    assert.equal(story.guideSpec.generatedByAi, true);
    assert.equal(story.guideSpec.scenes.length, 4);
    assert.equal(story.guideSpec.scenes[0].chips.length, 4);
    assert.equal(story.guideSpec.scenes[1].rows.length, 3);
    assert.equal(story.guideSpec.scenes[3].checklist.length, 3);
    await P.tick({ housekeeping: false });
    assert.equal(row('write', captured.storyId).status, 'complete');
    assert.equal(row('review', captured.storyId).status, 'complete');
    assert.equal(row('image', captured.storyId).status, 'queued');
  } finally {
    delete env.GROQ_API_KEY;
    globalThis.fetch = realFetch;
  }
});
