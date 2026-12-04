'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { HASH, digest, clean, fold, TOPICS, MEDIA_VERSION, HOUR } = require('./core.cjs');
const { allowedURL, get } = require('./http.cjs');

const COMMONS = ['commons.wikimedia.org'];
const UPLOAD = ['upload.wikimedia.org', 'thumb.wikimedia.org'];
const OPENVERSE = ['api.openverse.org'];
const EXTERNAL_LANDING = ['www.flickr.com', 'flickr.com', 'www.rawpixel.com', 'rawpixel.com', 'wordpress.org', 'stocksnap.io'];
const EXTERNAL_MEDIA = ['live.staticflickr.com', 'images.rawpixel.com', 'pd.w.org', 'cdn.stocksnap.io', 'api.openverse.org'];
const PHOTO_SOURCE_RE = /^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|(?:www\.)?flickr\.com\/photos\/|(?:www\.)?rawpixel\.com\/image\/|wordpress\.org\/photos\/photo\/|stocksnap\.io\/photo\/)[^\s]+$/;

const QUERIES = {
    gold: ['gold bullion bars', 'gold bars ingots', 'gold coins bullion', /\b(gold|bullion|ingots?|bars?|coins?|ounce|mint|karat)\b/],
    vault: ['bank vault door', 'gold vault reserve', 'central bank building', /\b(vault|safe|reserve|bullion|bank|central bank|treasury)\b/],
    markets: ['stock market trading', 'stock exchange board', 'wall street building', /\b(stock|market|exchange|trading|wall street|finance|financial|nyse|nasdaq)\b/],
    economy: ['financial district skyline', 'business district skyscrapers', 'modern city skyline', /\b(skyline|financial|business|district|skyscrapers?|downtown|commerce|city|port|container|cargo)\b/],
    usd: ['us dollar banknotes', 'dollar bills', 'hundred dollar bills', /\b(dollar|dollars|us currency|united states banknote|us banknote|usd|bills?|banknotes?)\b/],
    oil: ['oil pumpjack', 'oil refinery', 'petroleum refinery', /\b(oil|petroleum|refinery|pumpjack|pump jack|crude)\b/],
    shipping: ['oil tanker', 'crude tanker ship', 'cargo port cranes', /\b(oil tanker|crude tanker|petroleum tanker|tanker ship|cargo|container|port)\b/],
    rates: ['federal reserve building', 'marriner eccles building', 'central bank headquarters', /\b(federal reserve|marriner eccles|central bank|interest|washington)\b/],
    inflation: ['supermarket shopping', 'grocery store aisle', 'supermarket shelves', /\b(supermarket|grocery|shopping|aisle|retail|store|shelves|market)\b/],
    jobs: ['industrial manufacturing factory', 'construction cranes city', 'factory production line', /\b(factory|manufacturing|industrial|construction|cranes?|production|assembly|workers?)\b/],
    geopolitics: ['united nations flags', 'united states capitol building', 'international summit flags', /\b(united nations|capitol|parliament|summit|conference|diplomatic|flags?|assembly)\b/]
};

const REJECT = /\b(stuck|blocked|grounded|incident|accident|satellite|copernicus|sentinel|disaster|chatgpt|openai|mobile phone|smartphone|iphone|cell phone|bitcoin|cryptocurrency|portraits?|headshots?|selfies?|logos?|emblems?|paintings?|drawings?|posters?|advertisements?|ads?|advertis(?:ing|ement)|celebrit(?:y|ies)|supermodels?|sketch(?:es)?|caricatures?|vectors?|infographics?|book covers?|maps?|charts?|screenshots?|diagrams?|ai generated|protesters?|trump|biden|obama|powell|putin|xi jinping|wreck|attack|explosion|fire damage|oil spill|meme|cartoon|anime|tattoo|cosplay|toy|lego)\b/;
const PHOTO_HINT = /\b(photo(?:graph|graphs|graphy|graphed|s)?|camera|exif|taken|photographed|own work|view of)\b/;
const LIMIT = 7 * 1024 * 1024;
const MAX_PIXELS = 16_000_000;

function atomic(file, data) {
    const suffix = '.tmp-' + crypto.randomUUID();
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    fs.writeFileSync(file + suffix, data, { mode: 0o600, flag: 'wx' });
    try { fs.renameSync(file + suffix, file); } finally { fs.rmSync(file + suffix, { force: true }); }
}

function localAsset(root, hash, ext) {
    if (!HASH.test(hash) || !['jpg', 'png'].includes(ext)) throw Error('Định danh ảnh không hợp lệ.');
    const file = path.join(root, 'objects', hash + '.' + ext);
    if (!fs.lstatSync(file).isFile()) throw Error('Ảnh đóng băng cần là file thường.');
    const realRoot = fs.realpathSync(root), realFile = fs.realpathSync(file);
    if (!realFile.startsWith(realRoot + path.sep) || fs.statSync(realFile).size > LIMIT) throw Error('Ảnh nằm ngoài cache hoặc vượt hạn mức.');
    if (digest(fs.readFileSync(realFile)) !== hash) throw Error('Hash ảnh cache không khớp.');
    return realFile;
}

function decodeText(input) {
    return clean(String(input || '').replace(/<[^>]{0,500}>/g, ' ').replace(/&(?:nbsp|amp|quot|lt|gt|apos|#\d+|#x[0-9a-f]+);/gi, ent => {
        const t = ent.slice(1, -1);
        if (t.startsWith('#')) {
            const n = t[1].toLowerCase() === 'x' ? parseInt(t.slice(2), 16) : Number(t.slice(1));
            return n > 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : ' ';
        }
        return { nbsp: ' ', amp: '&', quot: '"', lt: '<', gt: '>', apos: "'" }[t.toLowerCase()];
    }));
}

function licenseInfo(meta) {
    const short = fold(meta.LicenseShortName?.value), long = fold(meta.UsageTerms?.value);
    const raw = clean(meta.LicenseUrl?.value);
    let u;
    try { u = new URL(raw); } catch { return null; }
    if (!['https:', 'http:'].includes(u.protocol) || u.hostname !== 'creativecommons.org' || u.port || u.password || u.username || u.search || u.hash) return null;
    const match = (u.pathname.endsWith('/') ? u.pathname : u.pathname + '/').match(/^\/(licenses\/by|publicdomain\/(?:zero|mark))\/(1\.0|2\.0|2\.5|3\.0|4\.0)\/(?:deed(?:\.[\w-]+)?)?$/);
    if (!match) return null;
    const [, type, version] = match;
    const id = type === 'licenses/by' ? 'by' : type.endsWith('zero') ? 'cc0' : 'pdm';
    const name = id === 'by' ? 'CC BY ' + version : id === 'cc0' ? 'CC0 1.0' : 'PDM 1.0';
    const agrees = id === 'by' ? short === 'cc by ' + version && !/share.alike|noncommercial|no.derivative/.test(long) :
        version === '1.0' && (id === 'cc0' ? /\bcc0\b/.test(short) : /public domain|\bpdm\b/.test(short));
    const restriction = fold(meta.Restrictions?.value);
    if (!agrees || (restriction && restriction !== 'none') || (meta.Attribution?.value && id === 'by' &&
        clean(decodeText(meta.Attribution.value)) !== clean(decodeText(meta.Artist?.value)))) return null;
    return { id, name, url: 'https://creativecommons.org/' + type + '/' + version + '/' };
}

function openverseLicense(entry) {
    const id = String(entry?.license || '').toLowerCase();
    const ver = String(entry?.license_version || '1.0').trim();
    if (!['by', 'cc0', 'pdm'].includes(id)) return null;
    if (id === 'by' && !/^(1\.0|2\.0|2\.5|3\.0|4\.0)$/.test(ver)) return null;
    if (id !== 'by' && ver !== '1.0') return null;
    const type = id === 'by' ? 'licenses/by' : id === 'cc0' ? 'publicdomain/zero' : 'publicdomain/mark';
    const name = id === 'by' ? 'CC BY ' + ver : id === 'cc0' ? 'CC0 1.0' : 'PDM 1.0';
    return { id, name, url: 'https://creativecommons.org/' + type + '/' + ver + '/' };
}

function fileTitle(u) {
    const url = allowedURL(u, COMMONS);
    if (url.pathname === '/w/index.php' && /^[1-9][0-9]{0,11}$/.test(url.searchParams.get('curid') || '') && [...url.searchParams.keys()].every(k => k === 'curid')) return 'pageid:' + url.searchParams.get('curid');
    const title = decodeURIComponent(url.pathname.replace(/^\/wiki\//, '')).replaceAll('_', ' ');
    if (!/^\/wiki\/File:/i.test(url.pathname) || !/^File:[^/\\\x00-\x1f]{4,190}\.(jpe?g|png)$/i.test(title)) throw Error('Chỉ lấy ảnh raster tại trang File Commons.');
    return title;
}

function dimensions(bytes, type) {
    if (type === 'image/png' && bytes.length >= 33 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
        bytes.toString('ascii', 12, 16) === 'IHDR' && bytes.indexOf('acTL') === -1) return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
    if (type === 'image/jpeg' && bytes.length > 12 && bytes[0] === 255 && bytes[1] === 216 && bytes.at(-2) === 255 && bytes.at(-1) === 217) {
        let i = 2;
        while (i + 9 < bytes.length && bytes[i] === 255) {
            const marker = bytes[i + 1], n = bytes.readUInt16BE(i + 2);
            if (marker === 255) { i++; continue; }
            if (n < 2 || i + 2 + n > bytes.length || marker === 218) break;
            if ([192, 193, 194].includes(marker) && n >= 8) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
            i += 2 + n;
        }
    }
    throw Error('Ảnh tải về không phải JPEG/PNG tĩnh hợp lệ.');
}

const topicPattern = topic => QUERIES[topic]?.at(-1);
const topicQueries = topic => (QUERIES[topic] || []).slice(0, -1);
function usablePhoto(value, topic) { const re = topicPattern(topic); return Boolean(re) && !REJECT.test(value) && re.test(value); }

function pickMetadata(candidate, page, topic) {
    const info = page?.imageinfo?.[0], meta = info?.extmetadata || {}, lic = licenseInfo(meta);
    if (!lic || (candidate && (lic.id !== String(candidate.license).toLowerCase() || (lic.id === 'by' && lic.name !== 'CC BY ' + candidate.license_version) ||
        (fileTitle(candidate.foreign_landing_url).startsWith('pageid:') ? page.pageid !== Number(fileTitle(candidate.foreign_landing_url).slice(7)) : page.title.replaceAll('_', ' ').normalize('NFC') !== fileTitle(candidate.foreign_landing_url).normalize('NFC')))) ||
        !['image/jpeg', 'image/png'].includes(info?.mime) || !['BITMAP', undefined].includes(info?.mediatype)) return null;
    if (!/^File:[^/\\\x00-\x1f]{4,190}\.(jpe?g|png)$/i.test(String(page?.title || '').replaceAll('_', ' '))) return null;
    const creator = decodeText(meta.Artist?.value || meta.Credit?.value), title = clean(page.title.replace(/^File:/i, '').replace(/\.(jpe?g|png)$/i, ''));
    const description = decodeText(meta.ImageDescription?.value), categories = decodeText(meta.Categories?.value);
    const context = fold([title, description, categories].join(' '));
    if (/review needed|check needed|no machine-readable author/.test(context) || topic === 'usd' && !/\b(united states|american|us dollar|usa|usd|dollar)\b/.test(context)) return null;
    if (!creator || creator.length > 100 || (lic.id === 'by' && /^(unknown|anonymous|uploader)$/i.test(creator)) || !usablePhoto(context, topic) ||
        !(PHOTO_HINT.test(context + ' ' + fold(meta.Credit?.value)) || info.commonmetadata?.some(row => ['Make', 'Model'].includes(row.name)))) return null;
    const sourceUrl = 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(page.title.replaceAll(' ', '_')).replace(/^File%3A/, 'File:');
    const downloadUrl = allowedURL(info.thumburl || info.url, UPLOAD).href;
    return { topic, title, creator, sourceUrl, downloadUrl, downloadHosts: UPLOAD, license: lic, mime: info.mime, changes: 'Thu nhỏ và căn khung video', label: 'Ảnh minh họa' };
}

function pickExternalOpenverse(entry, topic) {
    if (!entry || entry.mature || !['flickr', 'rawpixel', 'wordpress', 'stocksnap'].includes(String(entry.source || '').toLowerCase())) return null;
    const lic = openverseLicense(entry);
    if (!lic) return null;
    let landingUrl, dlUrl;
    try {
        landingUrl = allowedURL(entry.foreign_landing_url, EXTERNAL_LANDING).href;
        dlUrl = allowedURL(entry.url || entry.thumbnail, EXTERNAL_MEDIA).href;
    } catch { return null; }
    if (!PHOTO_SOURCE_RE.test(landingUrl)) return null;
    const creator = clean(decodeText(entry.creator || (lic.id === 'cc0' ? entry.source : '')));
    const title = clean(decodeText(entry.title || '')).slice(0, 180);
    if (!title || title.length < 4 || !creator || creator.length > 100 || /^(unknown|anonymous|uploader)$/i.test(creator)) return null;
    const tags = Array.isArray(entry.tags) ? entry.tags.slice(0, 16).map(t => t?.name || '').join(' ') : '';
    const context = fold(title + ' ' + tags);
    if (!usablePhoto(context, topic)) return null;
    if (entry.source === 'flickr' && /live\.staticflickr\.com\/[^/]+\/\d+_[a-f0-9]+\.jpg$/i.test(dlUrl) && Number(entry.width) >= 800) {
        dlUrl = dlUrl.replace(/\.jpg$/i, '_b.jpg');
    }
    return { topic, title, creator, sourceUrl: landingUrl, downloadUrl: dlUrl, downloadHosts: EXTERNAL_MEDIA, license: lic, mime: null, changes: 'Thu nhỏ và căn khung video', label: 'Ảnh minh họa' };
}

function storeObject(root, bytes, type) {
    const objects = path.join(root, 'objects');
    fs.mkdirSync(objects, { recursive: true, mode: 0o700 });
    const names = fs.readdirSync(objects).filter(f => /^[a-f0-9]{64}\.(jpg|png)$/.test(f));
    if (names.length >= 600) {
        const sorted = names.map(n => ({ n, m: fs.lstatSync(path.join(objects, n)).mtimeMs })).sort((a, b) => a.m - b.m);
        for (const old of sorted.slice(0, 50)) fs.rmSync(path.join(objects, old.n), { force: true });
    }
    const hash = digest(bytes), ext = type === 'image/jpeg' ? 'jpg' : 'png';
    const target = path.join(objects, hash + '.' + ext);
    if (!fs.existsSync(target)) atomic(target, bytes);
    return { hash, ext };
}

function seedNumber(seed) {
    if (!seed) return 0;
    const hex = HASH.test(String(seed)) ? String(seed).slice(0, 8) : digest(String(seed)).slice(0, 8);
    return parseInt(hex, 16) >>> 0;
}

async function downloadVerified(meta, { root, request, inspect }) {
    const { bytes, type } = await request(meta.downloadUrl, { hosts: meta.downloadHosts || UPLOAD, maxBytes: LIMIT, types: ['image/jpeg', 'image/png'] });
    const [w, h] = dimensions(bytes, type);
    if (w < 460 || h < 300 || w * h > MAX_PIXELS || w > 7500 || h > 7500) return null;
    if ((meta.mime && type !== meta.mime) || (inspect && !await inspect(meta, bytes))) return null;
    const { hash, ext } = storeObject(root, bytes, type);
    const { downloadHosts, ...cleanMeta } = meta;
    return { ...cleanMeta, mime: type, hash, ext, width: w, height: h, visuallyReviewed: Boolean(inspect) };
}

async function findPhoto(topic, { root, now = Date.now(), request = get, inspect, excludeHashes, seed } = {}) {
    if (!TOPICS.includes(topic)) return null;
    const excluded = excludeHashes instanceof Set ? excludeHashes : Array.isArray(excludeHashes) ? new Set(excludeHashes) : new Set();
    const rotate = Boolean(seed) || excluded.size > 0;
    const queryFile = path.join(root, 'queries', topic + '.json');
    let cachedPool = [];

    try {
        const saved = JSON.parse(fs.readFileSync(queryFile, 'utf8'));
        if (saved.at <= now && now - saved.at < (saved.photo || saved.pool?.length ? 12 * HOUR : 20 * 60_000)) {
            const rawPool = Array.isArray(saved.pool) && saved.pool.length ? saved.pool : saved.photo ? [saved.photo] : [];
            for (const p of rawPool) {
                try {
                    if (!usablePhoto(fold(p.title + ' ' + p.topic), topic)) continue;
                    if (inspect && p.visuallyReviewed !== true) continue;
                    localAsset(root, p.hash, p.ext);
                    cachedPool.push(p);
                } catch {}
            }
            if (!rotate) {
                if (cachedPool.length || saved.photo === null) return cachedPool[0] || null;
            } else {
                const fresh = cachedPool.filter(p => !excluded.has(p.hash));
                if (fresh.length >= 2 || (fresh.length === 1 && cachedPool.length >= 5)) {
                    return fresh[seedNumber(seed) % fresh.length];
                }
            }
        }
    } catch {}

    const queries = topicQueries(topic);
    const orderedQueries = rotate && queries.length > 1
        ? queries.map((_, i) => queries[(i + seedNumber(seed)) % queries.length])
        : queries;

    const searched = new Set();
    const collected = [...cachedPool];
    const targetCount = rotate ? 5 : 1;
    let budget = rotate ? 12 : 6;

    // Engine 1: Openverse Free Creative Commons Pool (Wikimedia + Flickr + Rawpixel + WordPress + StockSnap)
    for (const q of orderedQueries) {
        if (collected.filter(p => !excluded.has(p.hash)).length >= targetCount || budget <= 0) break;
        try {
            const params = new URLSearchParams({ q, license: 'cc0,pdm,by', page_size: rotate ? '20' : '12', ...(rotate ? {} : { source: 'wikimedia' }) });
            const data = JSON.parse((await request('https://api.openverse.org/v1/images/?' + params, { hosts: OPENVERSE, maxBytes: 450_000, types: ['application/json'] })).bytes);
            const entries = (data.results || []).slice(0, 20);
            const shift = rotate && entries.length > 1 ? seedNumber(seed) % entries.length : 0;
            const rotatedEntries = entries.map((_, i) => entries[(i + shift) % entries.length]);

            for (const entry of rotatedEntries) {
                if (collected.filter(p => !excluded.has(p.hash)).length >= targetCount || budget <= 0) break;
                if (!entry || entry.mature) continue;
                if (entry.source === 'wikimedia') {
                    let title;
                    try {
                        title = fileTitle(entry.foreign_landing_url);
                        if (!usablePhoto(fold([entry.title, ...(entry.tags || []).slice(0, 12).map(tag => tag.name)].join(' ')), topic)) continue;
                    } catch { continue; }
                    if (searched.has(title)) continue;
                    searched.add(title); budget--;
                    try {
                        const options = new URLSearchParams({
                            action: 'query', format: 'json', formatversion: '2',
                            ...(title.startsWith('pageid:') ? { pageids: title.slice(7) } : { titles: title }),
                            prop: 'imageinfo', iiprop: 'url|size|mime|mediatype|extmetadata|commonmetadata', iiurlwidth: '1280'
                        });
                        const raw = JSON.parse((await request('https://commons.wikimedia.org/w/api.php?' + options, { hosts: COMMONS, maxBytes: 350_000, types: ['application/json'] })).bytes);
                        const meta = pickMetadata(entry, raw.query?.pages?.[0], topic);
                        if (!meta) continue;
                        const savedPhoto = await downloadVerified(meta, { root, request, inspect });
                        if (savedPhoto && !collected.some(x => x.hash === savedPhoto.hash)) collected.push(savedPhoto);
                    } catch {}
                } else if (rotate) {
                    const meta = pickExternalOpenverse(entry, topic);
                    if (!meta || searched.has(meta.sourceUrl)) continue;
                    searched.add(meta.sourceUrl); budget--;
                    try {
                        const savedPhoto = await downloadVerified(meta, { root, request, inspect });
                        if (savedPhoto && !collected.some(x => x.hash === savedPhoto.hash)) collected.push(savedPhoto);
                    } catch {}
                }
            }
        } catch {}
    }

    // Engine 2: Direct Wikimedia Commons Bitmap Search fallback when rotating/building pool
    if (rotate && collected.filter(p => !excluded.has(p.hash)).length === 0) {
        for (const q of orderedQueries.slice(0, 2)) {
            if (collected.filter(p => !excluded.has(p.hash)).length >= 2) break;
            try {
                const options = new URLSearchParams({
                    action: 'query', format: 'json', formatversion: '2',
                    generator: 'search', gsrnamespace: '6', gsrsearch: 'filetype:bitmap ' + q, gsrlimit: '16',
                    prop: 'imageinfo', iiprop: 'url|size|mime|mediatype|extmetadata|commonmetadata', iiurlwidth: '1280'
                });
                const raw = JSON.parse((await request('https://commons.wikimedia.org/w/api.php?' + options, { hosts: COMMONS, maxBytes: 900_000, types: ['application/json'] })).bytes);
                const pages = raw.query?.pages || [];
                const shift = pages.length > 1 ? seedNumber(seed) % pages.length : 0;
                for (let k = 0; k < pages.length && collected.length < 8; k++) {
                    const page = pages[(k + shift) % pages.length];
                    const meta = pickMetadata(null, page, topic);
                    if (!meta || searched.has(meta.sourceUrl)) continue;
                    searched.add(meta.sourceUrl);
                    try {
                        const savedPhoto = await downloadVerified(meta, { root, request, inspect });
                        if (savedPhoto && !collected.some(x => x.hash === savedPhoto.hash)) collected.push(savedPhoto);
                    } catch {}
                }
            } catch {}
        }
    }

    if (collected.length) {
        const pool = collected.slice(0, 12);
        const unexcluded = pool.filter(p => !excluded.has(p.hash));
        const chosen = rotate
            ? (unexcluded.length ? unexcluded[seedNumber(seed) % unexcluded.length] : pool[seedNumber(seed) % pool.length])
            : pool[0];
        atomic(queryFile, JSON.stringify({ at: now, photo: pool[0], pool }));
        return chosen;
    }

    atomic(queryFile, JSON.stringify({ at: now, photo: null, pool: [] }));
    return null;
}

function checkPhoto(photo) {
    if (!photo || !TOPICS.includes(photo.topic) || !HASH.test(photo.hash) ||
        !['jpg', 'png'].includes(photo.ext) || !['pdm', 'cc0', 'by'].includes(photo.license?.id) ||
        !['title', 'creator', 'sourceUrl', 'changes'].every(k => clean(photo[k]) && clean(photo[k]).length <= 400) ||
        !PHOTO_SOURCE_RE.test(photo.sourceUrl) ||
        !/^https:\/\/creativecommons\.org\/(?:licenses\/by|publicdomain\/(?:zero|mark))\/[1-4]\.[05]\/$/.test(photo.license?.url)) throw Error('Ảnh chưa có hồ sơ nguồn và giấy phép.');
    if (photo.sourceUrl.startsWith('https://commons.wikimedia.org/')) fileTitle(photo.sourceUrl);
    return photo;
}

function freezeMedia({ editionAt, segments, photos = {}, segmentPhotos = null, fixture = false, preview = false }) {
    const manifest = {
        version: MEDIA_VERSION, editionAt, fixture, preview,
        segments: segments.map((r, idx) => ({
            type: r.type, text: r.text, topic: r.topic || null, price: r.price || null,
            photo: segmentPhotos?.[idx] ? checkPhoto(segmentPhotos[idx]) : (r.topic && photos[r.topic] ? checkPhoto(photos[r.topic]) : null)
        }))
    };
    return { ...manifest, hash: digest(manifest) };
}

function credits(media) {
    const unique = new Map();
    for (const row of media.segments) {
        if (row.photo) {
            const p = checkPhoto(row.photo);
            unique.set(p.hash, `Ảnh minh họa: ${p.title} — ${p.creator} — ${p.license.name} (${p.license.url}) — ${p.sourceUrl} — ${p.changes}.`);
        }
        if (row.price?.sourceUrl) unique.set(row.price.sourceUrl, `Dữ liệu giá: ${row.price.source} — ${row.price.sourceUrl}`);
    }
    return [...unique.values()];
}

module.exports = { atomic, localAsset, decodeText, findPhoto, freezeMedia, credits, checkPhoto, dimensions, licenseInfo, pickMetadata };
