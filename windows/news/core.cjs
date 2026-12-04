'use strict';
const crypto = require('node:crypto');

const POLICY = 'api-local-news-v1';
const MEDIA_VERSION = 1;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const TOPICS = ['economy', 'usd', 'oil', 'shipping', 'rates', 'gold', 'vault', 'markets', 'inflation', 'jobs', 'geopolitics'];
const UNITS = { 'XAU/USD': ['USD/oz'], 'VANG-VN': ['VND/chỉ'] };
const HASH = /^[0-9a-f]{64}$/;
const digest = value => crypto.createHash('sha256').update(Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const clean = value => String(value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const fold = value => clean(value).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const words = value => fold(value).match(/[\p{L}\p{N}]+/gu) || [];
function httpsUrl(input) {
    const url = new URL(input);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) throw Error('URL nguồn chưa hợp lệ.');
    return url.href;
}
const isTime = at => Number.isSafeInteger(at) && at >= 946684800000 && at <= 4102444800000;
const number = n => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const timestamp = (at, opts = {}) => new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hourCycle: 'h23', ...opts
}).format(at);

function verifyFeed(input, { allowFixture = false } = {}) {
    if (!input || !(input.unit && UNITS[input.instrument]?.includes(input.unit)) || !clean(input.source) ||
        clean(input.source).length > 80 || input.usePermitted !== true ||
        (input.fixture && !allowFixture) || !isTime(input.asOf) ||
        !Number.isSafeInteger(input.intervalMs) || input.intervalMs < 1000 || input.intervalMs > 32 * 24 * HOUR ||
        !Array.isArray(input.points) || input.points.length > 5000) throw Error('Feed giá chưa đủ nguồn, đơn vị, quyền sử dụng hoặc thời điểm.');
    const sourceUrl = httpsUrl(input.sourceUrl), points = [];
    for (const p of input.points) {
        if (!isTime(p?.at) || p.at > input.asOf || p.at <= (points.at(-1)?.at ?? 0) ||
            !Number.isFinite(p.value) || p.value <= 0 || p.value > 1e10) throw Error('Mốc giá phải có số hợp lệ và tăng dần theo thời gian.');
        points.push({ at: p.at, value: p.value, sourceUrl: p.sourceUrl ? httpsUrl(p.sourceUrl) : sourceUrl });
    }
    return { instrument: input.instrument, unit: input.unit, source: clean(input.source), sourceUrl, usePermitted:true,
        asOf: input.asOf, asOfPrecision:input.asOfPrecision==='day'?'day':'instant', intervalMs: input.intervalMs, seriesLabel: clean(input.seriesLabel).slice(0,60), fixture: input.fixture === true, points };
}

function selectPrice(feed, window, editionAt, options = {}) {
    const { from, to, instrument, unit } = window || {};
    if (!isTime(from) || !isTime(to) || !isTime(editionAt) || from >= to || to > editionAt ||
        to - from > 93 * 24 * HOUR || !UNITS[instrument]?.includes(unit)) throw Error('Khoảng đo vàng chưa hợp lệ.');
    const base = { from, to, instrument, unit };
    if (!feed) return { ...base, type: 'missing', points: [] };
    feed = verifyFeed(feed, options);
    if (feed.asOf > editionAt || feed.instrument !== instrument || feed.unit !== unit) return { ...base, type: 'missing', points: [] };
    const all = feed.points.filter(p => p.at >= from && p.at <= to);
    if (!all.length) return { ...base, type: 'missing', points: [] };
    const threshold = Math.min(feed.intervalMs, Math.floor((to-from)/4));
    const aligned = all.length >= 2 && all[0].at-from <= threshold && to-all.at(-1).at <= threshold;
    const gapped = all.some((p,i) => i > 0 && p.at-all[i-1].at > feed.intervalMs*1.75);
    const type = !aligned ? 'fact' : all.length > 2 && !gapped && all.length <= 720 ? 'chart' : 'comparison';
    const points = type === 'chart' ? all : type === 'comparison' ? [all[0], all.at(-1)] : [all.at(-1)];
    const direction = type === 'chart' || type === 'comparison' ? Math.sign(points.at(-1).value-points[0].value) : null;
    return { ...base, type, direction, points, source: feed.source, sourceUrl: feed.sourceUrl, asOf: feed.asOf, asOfPrecision:feed.asOfPrecision, intervalMs: feed.intervalMs, seriesLabel:feed.seriesLabel, fixture:feed.fixture };
}

function priceLine(price) {
    if (price.direction == null) throw Error('Chưa đủ giá đối chiếu để đọc xu hướng.');
    const first = price.points[0], last = price.points.at(-1);
    const date = p => timestamp(p.at, price.intervalMs < 24*HOUR ? {hour:'2-digit',minute:'2-digit'} : {});
    const change = price.direction > 0 ? 'tăng từ '+number(first.value)+' lên '+number(last.value) :
        price.direction < 0 ? 'giảm từ '+number(first.value)+' xuống '+number(last.value) : 'giữ ở mức '+number(last.value);
    const unit = price.unit === 'USD/oz' ? 'đô la Mỹ mỗi ounce' : 'đồng mỗi chỉ';
    const market = price.instrument === 'XAU/USD' ? 'giá vàng thế giới' : 'giá vàng trong nước';
    const measured = price.seriesLabel ? market+' '+price.seriesLabel.toLowerCase() : market;
    return `Theo ${price.source}, ${measured} ${change} ${unit} giữa mốc ${date(first)} và ${date(last)}.`;
}

function mentionsMovement(value) {
    const s = fold(value);
    return /(?:gia vang|vang (?:the gioi|trong nuoc|giao ngay)|xau\s*[/ -]?\s*usd|\bvang\b).{0,58}\b(tang|giam|roi|lao doc|sut|di len|di xuong|leo|dut|but pha|nhich|phuc hoi|len|xuong|mat moc|luon song)\b|\b(tang|giam|roi|lao doc|sut|phuc hoi|vuot moc)\b.{0,28}(?:gia vang|\bxau\b)/.test(s);
}

function validatedWrite(raw, evidence, prices) {
    const headline = clean(raw?.headline), summary = clean(raw?.summary);
    if (headline.length < 12 || headline.length > 180 || summary.length < 40 || summary.length > 1600 ||
        !Array.isArray(raw.segments) || raw.segments.length < 2 || raw.segments.length > 10 ||
        !Array.isArray(raw.claims) || !raw.claims.length || raw.claims.length > 12) throw Error('Bản viết thiếu cấu trúc biên tập.');
    const byUrl = new Map(evidence.map(item => [item.url, clean(item.excerpt)]));
    const claims = raw.claims.map(c => {
        const fact = clean(c?.fact), quote = clean(c?.quote), sourceUrl = httpsUrl(c?.sourceUrl);
        if (fact.length < 10 || fact.length > 300 || quote.length < 12 || quote.length > 420 || !byUrl.get(sourceUrl)?.includes(quote)) {
            throw Error('Trích dẫn chưa khớp bằng chứng tải từ nguồn.');
        }
        return { fact, sourceUrl, quote };
    });
    if ( [headline, summary, ...claims.map(c => c.fact)].some(mentionsMovement)) throw Error('Chưa có giá để xác nhận lời khẳng định vàng tăng/giảm.');
    const segments = raw.segments.map(r => {
        if (r?.type === 'price' || r?.type === 'price-fact') {
            if (!Number.isInteger(r.priceIndex) || r.priceIndex < 0 || !prices[r.priceIndex]) throw Error('Thiếu dữ liệu cho cảnh giá.');
            const price = prices[r.priceIndex];
            if (r.type === 'price') return { type:'price', text:priceLine(price), price };
            if (price.type === 'missing' || !price.points.length) throw Error('Chưa có mốc giá xác minh.');
            const p=price.points.at(-1), unit=price.unit==='USD/oz'?'đô la Mỹ mỗi ounce':'đồng mỗi chỉ';
            const fact={...price,type:'fact',direction:null,points:[p]};
            return { type:'price-fact', text:`Theo ${price.source}, giá vàng tại mốc ${timestamp(p.at)} là ${number(p.value)} ${unit}.`, price:fact };
        }
        const text = clean(r?.text), topic = TOPICS.includes(r?.topic) ? r.topic : null;
        if (text.length < 12 || text.length > 460 || !['context','scenario','missing'].includes(r?.type)) throw Error('Lời đọc cảnh không hợp lệ.');
        if (mentionsMovement(text) && (r.type !== 'scenario' || !/\b(neu|kich ban|co the|gia su)\b/.test(fold(text)))) throw Error('Phải dùng cảnh dữ liệu khi đọc giá vàng tăng/giảm.');
        return { type:r.type, text, topic };
    });
    const script = segments.map(row => row.text).join(' ');
    if (script.length < 80 || script.length > 3000) throw Error('Lời đọc cần từ 80 đến 3.000 ký tự.');
    return { write: { headline, summary, script, claims, sourceUrls: [...new Set([...claims.map(c => c.sourceUrl),
        ...segments.flatMap(r => r.price?.points.map(p => p.sourceUrl) || [])])] }, segments };
}

function detectorPolicy(config) {
    if (config?.enabled !== true) return null;
    const { percent, minutes } = config;
    if (!Number.isFinite(percent) || percent < .3 || percent > 5 || !Number.isInteger(minutes) || minutes < 5 || minutes > 60) throw Error('Cấu hình detector ngoài giới hạn 0,3–5% / 5–60 phút.');
    return { percent, minutes };
}
function detectDrop(config, input, at) {
    const policy = detectorPolicy(config);
    if (!policy || !input || input.usePermitted !== true || input.fixture) return null;
    const feed = verifyFeed(input);
    if (feed.asOf > at || at-feed.asOf > 2*MINUTE || feed.intervalMs > 2*MINUTE) return null;
    const end = feed.points.at(-1);
    if (!end || at-end.at > 2*MINUTE) return null;
    const from = end.at-policy.minutes*MINUTE, start = feed.points.find(p => p.at >= from);
    if (!start || start.at-from > Math.min(feed.intervalMs,MINUTE)) return null;
    const window = { from:start.at, to:end.at, instrument:feed.instrument, unit:feed.unit };
    const price = selectPrice(feed, window, at);
    if (price.type !== 'chart' || (1-end.value/start.value)*100 < policy.percent) return null;
    return { window, price, percent:(1-end.value/start.value)*100 };
}
module.exports = { POLICY, MEDIA_VERSION, MINUTE, HOUR, TOPICS, HASH, digest, clean, fold, words, httpsUrl, isTime, number, timestamp,
    verifyFeed, selectPrice, detectorPolicy, detectDrop, mentionsMovement, validatedWrite };
