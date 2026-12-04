'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { HASH, digest, clean, fold, TOPICS, MEDIA_VERSION, HOUR } = require('./core.cjs');
const { allowedURL, get } = require('./http.cjs');

const COMMONS = ['commons.wikimedia.org'], UPLOAD = ['upload.wikimedia.org','thumb.wikimedia.org'], OPENVERSE = ['api.openverse.org'];
const QUERIES = {
    economy: ['container ship', 'cargo ship in port', /\b(port|terminal|container|cargo|harbour|harbor)\b/],
    usd: ['us dollar banknotes', 'dollar bills', /\b(dollar|dollars|us currency|united states banknote|us banknote|usd)\b/],
    oil: ['oil pumpjack', 'oil refinery', /\b(oil|petroleum|refinery|pumpjack|pump jack)\b/],
    shipping: ['oil tanker', 'crude tanker ship', /\b(oil tanker|crude tanker|petroleum tanker|tanker ship)\b/],
    rates: ['federal reserve building', 'marriner eccles building', /\b(federal reserve|marriner eccles)\b.*\b(building|headquarters|facade)\b|\b(building|headquarters|facade)\b.*\bfederal reserve\b/]
};
const REJECT = /\b(stuck|blocked|grounded|incident|accident|satellite|copernicus|sentinel|disaster|chatgpt|openai|mobile phone|smartphone|iphone|cell phone|bitcoin|cryptocurrency|portraits?|headshots?|selfies?|logos?|emblems?|paintings?|drawings?|posters?|advertisements?|ads?|advertis(?:ing|ement)|celebrit(?:y|ies)|supermodels?|sketch(?:es)?|caricatures?|vectors?|infographics?|book covers?|flags?|maps?|charts?|screenshots?|diagrams?|ai generated|protesters?|trump|biden|obama|powell|putin|xi jinping|wreck|attack|explosion|fire damage|oil spill)\b/;
const PHOTO_HINT = /\b(photo(?:graph|graphs|graphy|graphed|s)?|camera|exif|taken|photographed|own work|view of)\b/;
const LIMIT = 7 * 1024 * 1024;
const MAX_PIXELS = 12_000_000;

function atomic(file, data) {
    const suffix = '.tmp-' + crypto.randomUUID();
    fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
    fs.writeFileSync(file+suffix,data,{mode:0o600,flag:'wx'});
    try { fs.renameSync(file+suffix,file); } finally { fs.rmSync(file+suffix,{force:true}); }
}
function localAsset(root, hash, ext) {
    if (!HASH.test(hash) || !['jpg','png'].includes(ext)) throw Error('Định danh ảnh không hợp lệ.');
    const file = path.join(root,'objects',hash+'.'+ext);
    if (!fs.lstatSync(file).isFile()) throw Error('Ảnh đóng băng cần là file thường.');
    const realRoot = fs.realpathSync(root), realFile = fs.realpathSync(file);
    if (!realFile.startsWith(realRoot+path.sep) || fs.statSync(realFile).size>LIMIT) throw Error('Ảnh nằm ngoài cache hoặc vượt hạn mức.');
    if (digest(fs.readFileSync(realFile))!==hash) throw Error('Hash ảnh cache không khớp.');
    return realFile;
}

function decodeText(input) {
    return clean(String(input || '').replace(/<[^>]{0,500}>/g,' ').replace(/&(?:nbsp|amp|quot|lt|gt|apos|#\d+|#x[0-9a-f]+);/gi, ent => {
        const t=ent.slice(1,-1);
        if (t.startsWith('#')) {
            const n=t[1].toLowerCase()==='x'?parseInt(t.slice(2),16):Number(t.slice(1));
            return n>0&&n<=0x10FFFF?String.fromCodePoint(n):' ';
        }
        return {nbsp:' ',amp:'&',quot:'"',lt:'<',gt:'>',apos:"'"}[t.toLowerCase()];
    }));
}
function licenseInfo(meta) {
    const short = fold(meta.LicenseShortName?.value), long = fold(meta.UsageTerms?.value);
    const raw = clean(meta.LicenseUrl?.value);
    let u;
    try { u=new URL(raw); } catch { return null; }
    if (!['https:','http:'].includes(u.protocol)||u.hostname!=='creativecommons.org'||u.port||u.password||u.username||u.search||u.hash) return null;
    const match=(u.pathname.endsWith('/')?u.pathname:u.pathname+'/').match(/^\/(licenses\/by|publicdomain\/(?:zero|mark))\/(1\.0|2\.0|2\.5|3\.0|4\.0)\/(?:deed(?:\.[\w-]+)?)?$/);
    if (!match) return null;
    const [,type,version]=match;
    const id=type==='licenses/by'?'by':type.endsWith('zero')?'cc0':'pdm';
    const name=id==='by'?'CC BY '+version:id==='cc0'?'CC0 1.0':'PDM 1.0';
    const agrees=id==='by'?short==='cc by '+version&&!/share.alike|noncommercial|no.derivative/.test(long):
        version==='1.0'&&(id==='cc0'?/\bcc0\b/.test(short):/public domain|\bpdm\b/.test(short));
    // Files explicitly requiring additional credit text, or listing restrictions, need manual review.
    const restriction=fold(meta.Restrictions?.value);
    if (!agrees || (restriction && restriction!=='none') || (meta.Attribution?.value && id==='by' &&
        clean(decodeText(meta.Attribution.value))!==clean(decodeText(meta.Artist?.value)))) return null;
    return {id,name,url:'https://creativecommons.org/'+type+'/'+version+'/'};
}

function fileTitle(u) {
    const url=allowedURL(u,COMMONS);
    if(url.pathname==='/w/index.php'&&/^[1-9][0-9]{0,11}$/.test(url.searchParams.get('curid')||'')&&[...url.searchParams.keys()].every(k=>k==='curid'))return 'pageid:'+url.searchParams.get('curid');
    const title=decodeURIComponent(url.pathname.replace(/^\/wiki\//,'')).replaceAll('_',' ');
    if (!/^\/wiki\/File:/i.test(url.pathname) || !/^File:[^/\\\x00-\x1f]{4,190}\.(jpe?g|png)$/i.test(title)) throw Error('Chỉ lấy ảnh raster tại trang File Commons.');
    return title;
}
function dimensions(bytes,type) {
    if (type==='image/png' && bytes.length>=33 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) &&
        bytes.toString('ascii',12,16)==='IHDR' && bytes.indexOf('acTL')===-1) return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
    if (type==='image/jpeg' && bytes.length>12 && bytes[0]===255 && bytes[1]===216 && bytes.at(-2)===255 && bytes.at(-1)===217) {
        let i=2;
        while (i+9<bytes.length && bytes[i]===255) {
            const marker=bytes[i+1], n=bytes.readUInt16BE(i+2);
            if (marker===255) { i++; continue; }
            if (n<2 || i+2+n>bytes.length || marker===218) break;
            if ([192,193,194].includes(marker) && n>=8) return [bytes.readUInt16BE(i+7),bytes.readUInt16BE(i+5)];
            i+=2+n;
        }
    }
    throw Error('Ảnh tải về không phải JPEG/PNG tĩnh hợp lệ.');
}
function usablePhoto(value, topic) { return !REJECT.test(value) && QUERIES[topic][2].test(value); }
function pickMetadata(candidate, page, topic) {
    const info=page?.imageinfo?.[0], meta=info?.extmetadata || {}, lic=licenseInfo(meta);
    if (!lic || lic.id!==String(candidate.license).toLowerCase() || (lic.id==='by' && lic.name!=='CC BY '+candidate.license_version) ||
        (fileTitle(candidate.foreign_landing_url).startsWith('pageid:')?page.pageid!==Number(fileTitle(candidate.foreign_landing_url).slice(7)):page.title.replaceAll('_',' ').normalize('NFC')!==fileTitle(candidate.foreign_landing_url).normalize('NFC')) ||
        !['image/jpeg','image/png'].includes(info.mime) || !['BITMAP', undefined].includes(info.mediatype)) return null;
    const creator=decodeText(meta.Artist?.value || meta.Credit?.value), title=clean(page.title.replace(/^File:/i,'').replace(/\.(jpe?g|png)$/i,''));
    const description=decodeText(meta.ImageDescription?.value), categories=decodeText(meta.Categories?.value);
    const context=fold([title,description,categories].join(' '));
    if(/review needed|check needed|no machine-readable author/.test(context)||topic==='usd'&&!/\b(united states|american|us dollar|usa|usd)\b/.test(context))return null;
    if (!creator || creator.length>100 || (lic.id==='by' && /^(unknown|anonymous|uploader)$/i.test(creator)) || !usablePhoto(context,topic) ||
        !(PHOTO_HINT.test(context+' '+fold(meta.Credit?.value)) || info.commonmetadata?.some(row => ['Make','Model'].includes(row.name)))) return null;
    const sourceUrl='https://commons.wikimedia.org/wiki/'+encodeURIComponent(page.title.replaceAll(' ','_')).replace(/^File%3A/,'File:');
    const downloadUrl=allowedURL(info.thumburl||info.url,UPLOAD).href;
    return { topic, title, creator, sourceUrl, downloadUrl, license:lic, mime:info.mime, changes:'Thu nhỏ và căn khung video', label:'Ảnh minh họa' };
}

async function findPhoto(topic, {root, now=Date.now(), request=get, inspect}={}) {
    if (!TOPICS.includes(topic)) return null;
    const queryFile=path.join(root,'queries',topic+'.json');
    try {
        const saved=JSON.parse(fs.readFileSync(queryFile,'utf8'));
        if (saved.at<=now && now-saved.at<(saved.photo?24*HOUR:20*60_000)) {
            if (saved.photo) {
                if(!usablePhoto(fold(saved.photo.title),topic))throw Error('Ảnh cache không còn khớp bộ lọc chủ đề.');
                if (inspect && saved.photo.visuallyReviewed!==true) throw Error('Ảnh cache chưa qua kiểm tra nội dung.');
                localAsset(root,saved.photo.hash,saved.photo.ext);
            }
            return saved.photo;
        }
    } catch {}
    const searched=[];
    let budget=6;
    for (const q of QUERIES[topic].slice(0,2)) {
        try {
            const params=new URLSearchParams({q, license:'cc0,pdm,by', source:'wikimedia', page_size:'12'});
            const data=JSON.parse((await request('https://api.openverse.org/v1/images/?'+params,{hosts:OPENVERSE,maxBytes:256_000,types:['application/json']})).bytes);
            const candidates=(data.results||[]).slice(0,12).filter(entry=>{
                try { return entry.source==='wikimedia'&&!entry.mature && fileTitle(entry.foreign_landing_url) &&
                    usablePhoto(fold([entry.title,...(entry.tags||[]).slice(0,12).map(tag=>tag.name)].join(' ')),topic); } catch { return false; }
            });
            for (const candidate of candidates.slice(0,3)) {
                if (budget<=0) break;
                const title=fileTitle(candidate.foreign_landing_url);
                if (searched.includes(title)) continue;
                searched.push(title); budget--;
                try {
                    const options=new URLSearchParams({action:'query',format:'json',formatversion:'2',...(title.startsWith('pageid:')?{pageids:title.slice(7)}:{titles:title}),prop:'imageinfo',
                        iiprop:'url|size|mime|mediatype|extmetadata|commonmetadata',iiurlwidth:'1280'});
                    const raw=JSON.parse((await request('https://commons.wikimedia.org/w/api.php?'+options,{hosts:COMMONS,maxBytes:350_000,types:['application/json']})).bytes);
                    const photo=pickMetadata(candidate,raw.query?.pages?.[0],topic);
                    if (!photo) continue;
                    const {bytes,type}=await request(photo.downloadUrl,{hosts:UPLOAD,maxBytes:LIMIT,types:['image/jpeg','image/png']});
                    const [w,h]=dimensions(bytes,type);
                    if (w<480 || h<300 || w*h>MAX_PIXELS || w>6500 || h>6500) continue;
                    if (type!==photo.mime || (inspect && !await inspect(photo,bytes))) continue;
                    const objects=path.join(root,'objects');
                    const names=fs.existsSync(objects)?fs.readdirSync(objects).filter(f=>/^[a-f0-9]{64}\.(jpg|png)$/.test(f)):[];
                    if (names.length>=256 || names.reduce((total,name)=>total+fs.lstatSync(path.join(objects,name)).size,0)+bytes.length>256*1024*1024) {
                        throw Error('Cache ảnh đạt giới hạn lưu trữ.');
                    }
                    const hash=digest(bytes), ext=type==='image/jpeg'?'jpg':'png';
                    const result={...photo,hash,ext,width:w,height:h,visuallyReviewed:Boolean(inspect)};
                    atomic(path.join(root,'objects',hash+'.'+ext),bytes);
                    atomic(queryFile,JSON.stringify({at:now,photo:result}));
                    return result;
                } catch {}
            }
        } catch {}
    }
    atomic(queryFile,JSON.stringify({at:now,photo:null}));
    return null;
}
function checkPhoto(photo) {
    if (!photo || !TOPICS.includes(photo.topic) || !HASH.test(photo.hash) ||
        !['jpg','png'].includes(photo.ext) || !['pdm','cc0','by'].includes(photo.license?.id) ||
        !['title','creator','sourceUrl','changes'].every(k=>clean(photo[k]) && clean(photo[k]).length<=400) ||
        !/^https:\/\/creativecommons\.org\/(?:licenses\/by|publicdomain\/(?:zero|mark))\/[1-4]\.[05]\/$/.test(photo.license?.url)) throw Error('Ảnh chưa có hồ sơ nguồn và giấy phép.');
    fileTitle(photo.sourceUrl);
    return photo;
}
function freezeMedia({editionAt,segments,photos={},fixture=false,preview=false}) {
    const manifest={version:MEDIA_VERSION,editionAt,fixture,preview,
        segments:segments.map(r=>({type:r.type,text:r.text,topic:r.topic||null,price:r.price||null,
            photo:r.topic&&photos[r.topic]?checkPhoto(photos[r.topic]):null}))};
    return {...manifest,hash:digest(manifest)};
}
function credits(media) {
    const unique=new Map();
    for (const row of media.segments) {
        if (row.photo) {
            const p=checkPhoto(row.photo);
            unique.set(p.hash,`Ảnh minh họa: ${p.title} — ${p.creator} — ${p.license.name} (${p.license.url}) — ${p.sourceUrl} — ${p.changes}.`);
        }
        if (row.price?.sourceUrl) unique.set(row.price.sourceUrl,`Dữ liệu giá: ${row.price.source} — ${row.price.sourceUrl}`);
    }
    return [...unique.values()];
}
module.exports={atomic,localAsset,decodeText,findPhoto,freezeMedia,credits,checkPhoto,dimensions,licenseInfo,pickMetadata};
