'use strict';
const { allowedURL } = require('./http.cjs');
const { decodeText } = require('./media.cjs');
const { clean, digest, MINUTE, HOUR, isTime } = require('./core.cjs');

const BLS = 'https://www.bls.gov';
const FED = 'https://www.federalreserve.gov';
const FED_CAL = FED+'/monetarypolicy/fomccalendars.htm';
const BLS_CAL = BLS+'/schedule/news_release/bls.ics';
const FEEDS = [
    { id:'fed', url:FED+'/feeds/press_all.xml', host:'www.federalreserve.gov' },
    { id:'cpi', url:BLS+'/feed/cpi.rss', host:'www.bls.gov' },
    { id:'jobs', url:BLS+'/feed/empsit.rss', host:'www.bls.gov' },
    { id:'eia', url:'https://www.eia.gov/rss/todayinenergy.xml', host:'www.eia.gov' }
];
const EXTRA_HOSTS = ['www.imf.org','www.iea.org','www.gold.org','www.maritime.dot.gov','www.reuters.com','apnews.com','www.worldbank.org','www.sbv.gov.vn','www.chinhphu.vn','baochinhphu.vn'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const xml = value => decodeText(String(value || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<\/?(?:p|li|br)\b[^>]*>/gi,' '));
function tag(chunk,key) { return (chunk.match(new RegExp('<'+key+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+key+'>','i'))||[])[1]; }
function parseFeed(raw, source, now) {
    return [...raw.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].slice(0,30).flatMap(([,_,b]) => {
        try {
            const link=xml(tag(b,'link') || b.match(/<link\s[^>]*href=["']([^"']+)["']/i)?.[1]);
            const u=allowedURL(link,source.hosts||[source.host]);
            // RSS tracking keys must not create distinct article IDs.
            for (const key of [...u.searchParams.keys()]) if (/^utm_|^(fbclid|gclid)$/i.test(key)) u.searchParams.delete(key);
            const url=u.href, title=xml(tag(b,'title')).slice(0,240), publishedAt=Date.parse(xml(tag(b,'pubDate')||tag(b,'published')||tag(b,'dc:date')));
            const excerpt=xml(tag(b,'description')||tag(b,'content')||tag(b,'summary')).slice(0,3300);
            if (!title || excerpt.length<24 || !isTime(publishedAt) || publishedAt>now || now-publishedAt>14*24*HOUR) return [];
            return [{id:digest(url),url,title,publishedAt,excerpt,publisher:u.hostname,sourceId:source.id}];
        } catch { return []; }
    });
}
const ny = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function easternParts(at) {
    const p=Object.fromEntries(ny.formatToParts(at).map(x=>[x.type,x.value]));
    return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`;
}
function easternStamp(raw) {
    const p=raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
    if (!p) return null;
    const t=Date.UTC(+p[1],+p[2]-1,+p[3],+p[4],+p[5],+p[6]);
    if (p[7]) return new Date(t).toISOString().replace(/[-:]|\.000/g,'')===raw?t:null;
    return [t+4*HOUR,t+5*HOUR].find(at=>easternParts(at)===raw)??null;
}
function parseBls(raw) {
    if (!raw.includes('BEGIN:VCALENDAR')) return [];
    return [...raw.replace(/\r?\n[ \t]/g,'').matchAll(/BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g)].slice(0,1600).flatMap(([,b])=>{
        if (/^STATUS:CANCELLED\s*$/m.test(b)) return [];
        const title=b.match(/^SUMMARY:(.+)$/m)?.[1]?.trim(), id=b.match(/^UID:([a-zA-Z0-9.-]+)\s*$/m)?.[1];
        const type=title==='Consumer Price Index'?'cpi':title==='Employment Situation'?'jobs':null;
        const stamp=b.match(/^DTSTART(?:;TZID=(?:US-Eastern|America\/New_York))?:(\d{8}T\d{6}Z?)\s*$/m)?.[1];
        const at=stamp&&easternStamp(stamp);
        if (!type || !at || !id) return [];
        return [{id:'bls-'+id,type,at,title,url:BLS+'/schedule/'+(type==='cpi'?'news_release/cpi.htm':'news_release/empsit.htm')}];
    });
}
function parseFed(raw) {
    const rows=[];
    for (const year of raw.split(/(?=\d{4} FOMC Meetings<\/a>)/i).slice(1,10)) {
        const y=Number(year.slice(0,4));
        const months=[...year.matchAll(/fomc-meeting__month[^>]*>\s*<strong>([A-Za-z/]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>([0-9*–—\-/\s]+)<\//g)].slice(0,14);
        for (const [_,mon,date] of months) {
            const month=MONTHS.indexOf(mon.split('/').at(-1))+1, end=date.trim().match(/(\d{1,2})\s*\*?$/)?.[1];
            if (!month || !end) continue;
            const key=''+y+String(month).padStart(2,'0')+end.padStart(2,'0');
            const at=easternStamp(key+'T140000');
            if (at) rows.push({id:'fed-'+key,type:'fed',at,title:'FOMC policy statement (scheduled 2 p.m. ET)',url:FED_CAL,releaseKey:key});
        }
    }
    return rows;
}
function calendarEvidence(event, at) {
    const timestamp=new Date(event.at).toISOString();
    const excerpt=event.title+' — Scheduled release: '+timestamp+'. Schedule is subject to change.';
    return {id:digest([event.id,event.at]),title:event.title,url:event.url,publishedAt:at,excerpt,publisher:new URL(event.url).hostname,sourceId:'calendar'};
}
const localEasternDay = t => easternParts(t).slice(0,8);
function releaseFor(event, items, at) {
    if (at<event.at || at-event.at>4*HOUR) return null;
    return items.find(i => i.sourceId===event.type && i.publishedAt>=event.at-45*MINUTE && i.publishedAt<=at &&
        localEasternDay(i.publishedAt)===localEasternDay(event.at) &&
        (event.type==='fed' ? i.url.endsWith('/monetary'+event.releaseKey+'a.htm') && /fomc statement|federal open market committee/i.test(i.title) :
            i.url.endsWith('/archives/'+(event.type==='cpi'?'cpi':'empsit')+'_'+localEasternDay(event.at).slice(4)+localEasternDay(event.at).slice(0,4)+'.htm')));
}

const BIG = [
    ['gold-policy',/\b(?:gold.{0,40}(?:export ban|import ban|embargo|emergency restrictions)|(?:ban|embargo).{0,35}gold imports?)\b/i],
    ['hormuz-closure',/\b(?:strait of hormuz|hormuz strait).{0,55}(?:clos(?:e[ds]?|ure)|shut|blocked)|(?:clos(?:e[ds]?|ure)|blocked).{0,45}strait of hormuz\b/i],
    ['emergency-rates',/\b(?:emergency rate (?:cut|hike)|unscheduled rate (?:cut|hike)|emergency interest rate)\b/i]
];
function breakingCandidates(items, at) {
    return BIG.flatMap(([key,r])=>{
        const all=items.filter(a=>at>=a.publishedAt && at-a.publishedAt<=2*HOUR && r.test(a.title))
            .sort((a,b)=>b.publishedAt-a.publishedAt);
        if (!all.length) return [];
        const distinct=[...new Map(all.filter(a=>all[0].publishedAt-a.publishedAt<75*MINUTE).map(a=>[a.publisher,a])).values()];
        return distinct.length>=2 ? [{key,items:distinct.slice(0,4)}] : [];
    });
}
function relevant(item) {
    return ['cpi','jobs'].includes(item.sourceId) ||
        /\b(gold|bullion|fomc|interest rate|monetary policy|inflation|crude|oil|gasoline|tanker|strait|tariff|treasury yield|usd|dollar|employment|jobs)\b/i.test(item.title+' '+item.excerpt) ||
        /giá vàng|thị trường vàng|lãi suất|lạm phát|giá dầu/i.test(item.title+' '+item.excerpt);
}
// Only approved publisher origins use this reader. The image downloader has
// a separate transport with DNS pinning for all third-party media candidates.
async function getPublicFeed(url, {hosts,maxBytes,timeout}) {
    const u=allowedURL(url,hosts);
    if (![...FEEDS.map(x=>x.host),...EXTRA_HOSTS].includes(u.hostname)) throw Error('Nguồn tin nằm ngoài danh sách xuất bản.');
    const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'KBL-News/1.0 (tiemvangkimbaolam.id.vn)'}});
    if (!r.ok || !r.body || Number(r.headers.get('content-length'))>maxBytes) throw Error('Nguồn tin HTTP '+r.status+'.');
    const reader=r.body.getReader(), chunks=[];
    let bytes=0;
    try {
        while (true) {
            const result=await reader.read();
            if(result.done) break;
            bytes+=result.value.length;
            if(bytes>maxBytes) throw Error('Nguồn tin vượt giới hạn tải.');
            chunks.push(Buffer.from(result.value));
        }
    } finally {await reader.cancel().catch(()=>{});}
    return {bytes:Buffer.concat(chunks)};
}
function collectSources({request=getPublicFeed, extraFeeds=[]}={}) {
    const feeds=[...FEEDS,...extraFeeds.slice(0,4).map((row,i)=>{
        const u=allowedURL(row.url,EXTRA_HOSTS);
        return {id:'extra-'+i,url:u.href,host:u.hostname};
    })];
    let itemsCache=[], eventsCache=[], refreshed=-Infinity, calendarAt=-Infinity, pending, calendarPending;
    const read=async(url,hosts,maxBytes) => (await request(url,{hosts,maxBytes,timeout:9000})).bytes.toString('utf8');
    async function items(at) {
        if (at-refreshed<MINUTE) return itemsCache;
        if (!pending) pending = Promise.allSettled(feeds.map(async f=>parseFeed(await read(f.url,[f.host],600_000),f,at))).then(results=>{
            const good=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
            if (good.length) itemsCache=[...new Map([...itemsCache,...good].map(i=>[i.url,i])).values()]
                .filter(i=>at-i.publishedAt<=14*24*HOUR).sort((a,b)=>b.publishedAt-a.publishedAt).slice(0,140);
            refreshed=at;
            return itemsCache;
        }).finally(()=>{pending=null;});
        return pending;
    }
    async function events(at) {
        if (at-calendarAt<10*MINUTE) return eventsCache;
        if (!calendarPending) calendarPending=Promise.allSettled([
            read(BLS_CAL,['www.bls.gov'],350_000).then(parseBls), read(FED_CAL,['www.federalreserve.gov'],900_000).then(parseFed)
        ]).then(results=>{
            const prior=eventsCache;
            eventsCache=results.flatMap((r,i)=>r.status==='fulfilled'&&r.value.length?r.value:prior.filter(e=>i===1?e.type==='fed':e.type!=='fed'))
                .filter(e=>e.at>=at-8*HOUR&&e.at<=at+21*24*HOUR).sort((a,b)=>a.at-b.at).slice(0,35);
            calendarAt=at; return eventsCache;
        }).finally(()=>{calendarPending=null;});
        return calendarPending;
    }
    return {items,events};
}

module.exports={ FEEDS, BLS_CAL, FED_CAL, parseFeed, parseBls, parseFed, easternStamp, calendarEvidence, releaseFor,
    breakingCandidates, relevant, collectSources };
