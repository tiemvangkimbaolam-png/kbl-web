'use strict';
const fs = require('node:fs'), path = require('node:path');
const { digest, fold } = require('./news/core.cjs');
const { findPhoto, freezeMedia, atomic } = require('./news/media.cjs');
const POLICY = 'openverse-price-v1';

function topic(text) {
 const s = fold(text);
 if (/hormuz|tau cho|van tai bien|shipping|tanker|eo bien/.test(s)) return 'shipping';
 if (/dau tho|gia dau|oil|petroleum|opec/.test(s)) return 'oil';
 if (/lam phat|cpi|pce|ppi|gia tieu dung|chi phi sinh hoat|ban le/.test(s)) return 'inflation';
 if (/viec lam|nonfarm|that nghiep|bang luong|jolts|san xuat|pmi|gdp/.test(s)) return 'jobs';
 if (/thue quan|tariff|trung phat|sanctions|dia chinh tri|xung dot|dam phan|ngung ban|trung dong/.test(s)) return 'geopolitics';
 if (/du tru vang|ngan hang trung uong mua|tru an|kho du tru|vault/.test(s)) return 'vault';
 if (/fed|fomc|lai suat|chinh sach tien te|ngan hang trung uong/.test(s)) return 'rates';
 if (/usd|do la|dollar|ty gia|dxy/.test(s)) return 'usd';
 if (/loi suat|trai phieu|treasury|chung khoan|pho wall|wall street|co phieu|thi truong tai chinh/.test(s)) return 'markets';
 if (/gia vang|vang the gioi|vang giao ngay|vang mieng|vang thoi|vang nhan|xau|bullion|kim loai quy|trang suc vang|\bvang\b/.test(s)) return 'gold';
 return 'economy';
}

function segmentsFor(write) {
 const script = write.script, claims = write.claims;
 if (!Array.isArray(claims) || claims.length < 2 || claims.length > 3) throw Error('Thiếu dữ kiện tin đã duyệt.');
 const parts = []; let cursor = 0;
 for (let i = 0; i < claims.length; i++) {
  const fact = claims[i].fact, start = script.indexOf(fact, cursor);
  if (start < cursor) throw Error('Không tìm thấy mốc dữ kiện trong lời đọc.');
  const prefix = script.slice(cursor, start).trim();
  if (prefix && !i) parts.push({ type: 'context', text: prefix, topic: 'gold' });
  const price = write.priceVisual?.claimIndex === i ? write.priceVisual.price : null;
  if (price && i && prefix) throw Error('Cảnh giá phải dùng dữ kiện mở đầu đã chốt.');
  parts.push({ type: price ? 'price' : 'context', text: i && prefix ? prefix + ' ' + fact : fact, topic: price ? null : topic(fact), price });
  cursor = start + fact.length;
 }
 if (write.outlook) for (const [k, label] of Object.entries({ up: 'Kịch bản tăng: ', down: 'Kịch bản giảm: ', watch: 'Yếu tố cần theo dõi: ' })) {
  const text = label + write.outlook[k], start = script.indexOf(text, cursor);
  if (start < 0 || script.slice(cursor, start).trim()) throw Error('Kịch bản khác lời đọc đã duyệt.');
  parts.push({ type: 'scenario', text, topic: null });
  cursor = start + text.length;
 }
 const suffix = script.slice(cursor).trim();
 if (suffix) parts.push({ type: 'context', text: suffix, topic: null });
 if (parts.map(p => p.text).join(' ') !== script || parts.length > 10) throw Error('Phân cảnh khác lời đọc đã duyệt.');
 return parts;
}

async function prepare({ story, write, workDir, request }) {
 if (story.newsVisualPolicy !== POLICY) return null;
 const root = path.join(workDir, 'news-openverse'), key = digest([POLICY, story.id || story.storyId, story.editionAt, write]), frozen = path.join(root, 'editions', key + '.json');
 if (fs.existsSync(frozen)) { const media = JSON.parse(fs.readFileSync(frozen, 'utf8')); require('./news-motion-data.cjs').checkMedia(media, write, story.editionAt, root); return { media, mediaRoot: root }; }
 const recentFile = path.join(root, 'recent-hashes.json');
 let recent = [];
 try { recent = JSON.parse(fs.readFileSync(recentFile, 'utf8')); if (!Array.isArray(recent)) recent = []; } catch {}
 const excludeHashes = new Set(recent.slice(-24));
 const segments = segmentsFor(write), segmentPhotos = [];
 for (let i = 0; i < segments.length; i++) {
  const s = segments[i];
  if (s.type === 'context' && s.topic) {
   const seed = digest([story.id || story.storyId || '', story.editionAt, i, s.topic, s.text]);
   let p = await findPhoto(s.topic, { root, request, excludeHashes, seed });
   if (!p) {
    const altTopic = s.topic !== 'gold' ? 'gold' : 'markets';
    p = await findPhoto(altTopic, { root, request, excludeHashes, seed: seed + ':alt' });
    if (p) s.topic = p.topic;
   }
   segmentPhotos[i] = p || null;
   if (p?.hash) { excludeHashes.add(p.hash); recent.push(p.hash); }
  } else {
   segmentPhotos[i] = null;
  }
 }
 try { atomic(recentFile, JSON.stringify([...new Set(recent)].slice(-36))); } catch {}
 const media = freezeMedia({ editionAt: story.editionAt, segments, segmentPhotos });
 require('./news-motion-data.cjs').checkMedia(media, write, story.editionAt, root);
 atomic(frozen, JSON.stringify(media));
 return { media, mediaRoot: root };
}

module.exports = { POLICY, topic, segmentsFor, prepare };
