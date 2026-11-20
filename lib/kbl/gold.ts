import {CADENCE_POLICY,dueTime,vietnamClock} from './publication-schedule.mjs';
import { publicationPlan,selectedPublicationConnections } from './publication-plan';
import { sql, get, list, settings, sha, id } from './store';
import {oldestUnfinishedStoryId,UNFINISHED_STORY_WHERE} from './story-order';
import {publicCloudPrices} from './cloud-price';

const CODES = ['9999', '980', '750', '610', '585', '416'];
const PRICE_URL = 'https://tiemvangkimbaolam.id.vn/bang-gia';
const FRESH_MS = 5 * 60000;
const recent = (value: any, at: number) => Number.isSafeInteger(value) && value > 0 && value <= at + 60000 && at - value <= FRESH_MS;
// Slot ids stay hourly so an unfinished edition expires cleanly, while the
// configured schedule decides when inside that hour capture may start.
function scheduledSlot(at: number, schedule: any) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at));
    const v = (k: string) => parts.find(x => x.type === k)?.value || '', hour = Number(v('hour')), nowMin = hour * 60 + Number(v('minute'));
    const times = (Array.isArray(schedule) ? schedule : ['08:00', '13:00', '19:00']).map((s: any) => { const m = String(s).match(/^([01]\d|2[0-3]):([0-5]\d)$/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }).filter((n: any) => n !== null) as number[];
    if (!times.some(t => nowMin >= t && nowMin < t + 60)) return null;
    return `${v('year')}-${v('month')}-${v('day')}-${hour}`;
}

// A price record's updated_at is deliberately not a price observation. Only the
// timestamp supplied by the read-only POS import and its matching sync count/hash
// can form an edition. Partial pushes must not mix in prices from an older push.
async function currentPosSnapshot(at: number) {
    const binding = await get('pos-binding', 'main'), sync = await get('pos-sync', 'price');
    if (!binding?.workerId || sync?.workerId !== binding.workerId || !recent(sync.receivedAt, at) || !Number.isSafeInteger(sync.revision) || sync.revision < 1 || !/^[a-f0-9]{64}$/.test(sync.digest || '')) return null;
    const prices = (await list('price', 200)).filter((p: any) => p.source === 'POS Kim Bảo Lâm');
    const observedAt = Math.max(0, ...prices.map((p: any) => Number(p.capturedAt) || 0));
    if (!recent(observedAt, at)) return null;
    const rows = prices.filter((p: any) => p.capturedAt === observedAt).sort((a: any, b: any) => CODES.indexOf(a.code) - CODES.indexOf(b.code));
    if (!rows.length || rows.length > CODES.length || rows.length !== sync.count || new Set(rows.map((p: any) => p.code)).size !== rows.length) return null;
    for (const row of rows) {
        if (!CODES.includes(row.code) || row.id !== 'pos-' + row.code || row.timestampKind !== 'received-from-pos' || row.unit !== 'đồng/chỉ' || typeof row.label !== 'string' || !row.label.trim() || row.label.length > 80 || ![row.buy, row.sell].every(n => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 1e12) || row.sell < row.buy) return null;
    }
    const incoming = rows.map((p: any) => ({ id: p.id, data: { code: p.code, label: p.label, buy: p.buy, sell: p.sell, unit: p.unit, source: p.source, capturedAt: p.capturedAt, timestampKind: p.timestampKind } }));
    if (await sha(JSON.stringify({ complete: false, rows: incoming })) !== sync.digest) return null;
    return { source: 'POS Kim Bảo Lâm', unit: 'đồng/chỉ', capturedAt: at, observedAt, syncedAt: sync.receivedAt, revision: sync.revision, digest: sync.digest, workerId: sync.workerId, rows: rows.map(({ code, label, buy, sell, unit }: any) => ({ code, label, buy, sell, unit })) };
}

// The same owner-configured cloud fallback used by the public price board can
// supply a scheduled edition when POS has no recent observation. It is never
// described as a POS upload or used to rewrite a captured edition.
export async function currentSnapshot(at: number) {
    const pos=await currentPosSnapshot(at);if(pos)return pos;
    const [binding,config]=await Promise.all([get('pos-binding','main'),get('cloud-price-config','main')]);
    if(!binding?.workerId||config?.enabled!==true||config.workerId!==binding.workerId)return null;
    const view=await publicCloudPrices();
    if(!view.active||!view.fresh||!recent(view.fetchedAt,at)||!recent(view.observedAt??view.fetchedAt,at))return null;
    const saved=await get('cloud-price-snapshot','main');
    if(!saved||saved.fetchedAt!==view.fetchedAt||!saved.configIdentity)return null;
    const rows=view.prices.map(({code,label,buy,sell,unit}:any)=>({code,label,buy,sell,unit}));
    if(rows.length!==CODES.length||new Set(rows.map((r:any)=>r.code)).size!==CODES.length||rows.some((r:any)=>!CODES.includes(r.code)||r.unit!=='đồng/chỉ'||!r.label||![r.buy,r.sell].every(n=>Number.isFinite(n)&&n>0&&n<=1e12)||r.sell<r.buy)||JSON.stringify(rows)!==JSON.stringify(saved.rows))return null;
    return {snapshotKind:'cloud-shop',source:'Google BK/ASK',unit:'đồng/chỉ',capturedAt:at,observedAt:view.observedAt??view.fetchedAt,timestampKind:view.timestampKind,fetchedAt:view.fetchedAt,configVersion:config.version,snapshotVersion:saved.version,configIdentity:saved.configIdentity,workerId:binding.workerId,digest:await sha(JSON.stringify(rows)),rows};
}

export async function captureGoldSlot(at = Date.now()) {
    // Expire only unstarted editions. A captured story keeps running beyond its
    // hour with the same immutable observation; it is never silently refreshed.
    await sql().prepare("UPDATE editions SET data=json_set(data,'$.status','missed','$.message','Không có giá POS đủ mới trong giờ phát; không dựng bù giá lịch sử.') WHERE kind='gold' AND captured_at IS NULL AND json_extract(data,'$.status')='awaiting-price' AND created_at<?").bind(Math.floor(at / 3600000) * 3600000).run();
    const cfg = await settings(), fixed=cfg.publicationCadence===CADENCE_POLICY, due=fixed?dueTime(at,cfg.goldSchedule):null, slot=fixed?(due?vietnamClock(at).day+':'+due:null):scheduledSlot(at, (cfg as any).goldSchedule);
    if (!slot || !cfg.teamEnabled) return { waiting: true, reason: 'outside-slot-or-paused' };
    await sql().prepare("INSERT OR IGNORE INTO editions(id,kind,data,created_at) VALUES(?,'gold',?,?)").bind(slot, JSON.stringify({ status: 'awaiting-price', slot, message: 'Chờ giá thật POS được quan sát trong 5 phút; không điền giá lịch sử.' }), at).run();
    const existing = await sql().prepare('SELECT * FROM editions WHERE id=?').bind(slot).first<any>();
    if (existing.captured_at !== null) return { captured: true, duplicate: true, storyId: JSON.parse(existing.data).storyId, slot };
    if((fixed||(cfg as any).goldQueuePolicy==='latest-after-active')&&await oldestUnfinishedStoryId('gold'))return{waiting:true,reason:'awaiting-publication-receipts',slot};
    const snapshot = await currentSnapshot(at);
    if (!snapshot) return { waiting: true, reason: 'awaiting-fresh-pos-price', slot };
    return seedGoldEdition(slot,snapshot,at);
}

// Price changes during a story are coalesced into the latest *real* quote.
// Only a finished publication queue can start this follow-up; old snapshots,
// jobs, assets and receipts are never replaced by a newer price.
export async function captureGoldFollowup(at=Date.now()) {
    const cfg=await settings();
    if(cfg.publicationCadence===CADENCE_POLICY)return {waiting:true,reason:'scheduled-only'};
    if(!cfg.teamEnabled||!cfg.publicationEnabled||await oldestUnfinishedStoryId('gold'))return {waiting:true,reason:'awaiting-publication-receipts'};
    const row=await sql().prepare("SELECT id,data FROM records WHERE kind='story' AND json_extract(data,'$.kind')='gold' AND COALESCE(json_extract(data,'$.status'),'')<>'superseded' ORDER BY created_at DESC,id DESC LIMIT 1").first<any>();
    if(!row)return {waiting:true,reason:'awaiting-first-scheduled-edition'};
    const previous=JSON.parse(row.data);
    if(previous.status!=='published'||!Array.isArray(previous.priceSnapshot?.rows))return {waiting:true,reason:'awaiting-gold-publication'};
    const receipt=await sql().prepare("SELECT id FROM receipts WHERE story_id=? AND platform='website' AND external_id<>'' AND url<>''").bind(row.id).first<any>();
    const completed=await sql().prepare("SELECT id FROM jobs WHERE story_id=? AND stage='publish' AND status='complete'").bind(row.id).first<any>();
    if(!receipt||!completed)return {waiting:true,reason:'awaiting-publication-receipts'};
    const snapshot=await currentSnapshot(at);if(!snapshot)return {waiting:true,reason:'awaiting-fresh-pos-price'};
    const signature=(rows:any[])=>JSON.stringify(rows.map(({code,buy,sell,unit})=>({code,buy,sell,unit})).sort((a,b)=>a.code.localeCompare(b.code)));
    const value=signature(snapshot.rows),unchanged=value===signature(previous.priceSnapshot.rows);
    const newTargets=Object.entries(selectedPublicationConnections(cfg)).filter(([p,id])=>p==='tiktok'&&cfg.publicationStandbyEnabledAt?previous.preparationConnections?.[p]!==id:previous.publicationConnections?.[p]!==id).sort(([a],[b])=>a.localeCompare(b));
    const prepare=!!cfg.publicationStandbyEnabledAt&&previous.preparationEpoch!==cfg.publicationStandbyEnabledAt;
    if(unchanged&&!newTargets.length&&!prepare)return {waiting:true,reason:'quote-unchanged'};
    const cap=await sql().prepare("SELECT COUNT(*) n FROM records WHERE kind='story'").first<any>();if(cap.n>=1000)return {waiting:true,reason:'story-quota'};
    // A newly selected receiving channel gets one fresh real quote, even when
    // price values are unchanged. Never retrofit or resend a captured edition.
    const slot=(prepare?'prepare:':newTargets.length?'channel:':'change:')+row.id+':'+(await sha(prepare?JSON.stringify({value,epoch:cfg.publicationStandbyEnabledAt}):newTargets.length?JSON.stringify({value,newTargets}):value)).slice(0,32);
    await sql().prepare("INSERT OR IGNORE INTO editions(id,kind,data,created_at) VALUES(?,'gold',?,?)").bind(slot,JSON.stringify({status:'awaiting-price',slot}),at).run();
    const existing=await sql().prepare('SELECT captured_at,data FROM editions WHERE id=?').bind(slot).first<any>();
    if(existing?.captured_at!=null)return {captured:true,duplicate:true,storyId:JSON.parse(existing.data).storyId,slot};
    return seedGoldEdition(slot,snapshot,at,row.id);
}

async function seedGoldEdition(slot:string,snapshot:any,at:number,followupOf?:string) {
    const storyId = (await sha('KBL-GOLD:' + slot)).slice(0, 32), marker = id();
    const label = new Date(at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
    const title = 'Bản tin giá vàng · ' + label;
    const cloud=snapshot.snapshotKind==='cloud-shop',sourceDescription=cloud?'Google BK/ASK với mức cộng và chênh lệch do POS bàn giao':'POS Kim Bảo Lâm đồng bộ chỉ đọc',evidenceKind=cloud?'cloud-price-snapshot':'pos-price-snapshot';
    const story = { title, topic: 'Bản tin giá vàng cửa hàng từ '+sourceDescription+'. Nêu đúng giá mua/bán đồng/chỉ, tuổi vàng, thời điểm nguồn. Không bịa lịch sử, nguyên nhân hoặc dự báo đầu tư. Giá đã chốt phải được giữ nguyên cho đến khi hoàn thành.', sourceUrl: PRICE_URL, ...await publicationPlan('gold'), status: 'working', kind: 'gold', editionSlot: slot, editionAt: at, priceSnapshot: snapshot, ...(followupOf?{followupOf}:{}) };
    const excerpt = 'Bản chụp giá từ '+sourceDescription+', đơn vị đồng/chỉ. '+(cloud&&snapshot.timestampKind==='fetched-from-relay'?'Lấy từ Relay lúc ':'Quan sát nguồn lúc ') + new Date(snapshot.observedAt).toISOString() + '. ' + snapshot.rows.map((r: any) => `${r.label}: mua ${r.buy}, bán ${r.sell} ${r.unit}`).join('; ') + '. Không có dữ liệu so sánh lịch sử hoặc dự báo.';
    const research = { items: [{ title, url: PRICE_URL, excerpt, publishedAt: new Date(snapshot.observedAt).toISOString() }], evidenceKind, sourceEvidence: [{ kind:evidenceKind, verifiedBy:cloud?'cloud-relay-pos-config':'pos-import-contract', url: PRICE_URL, contentHash: await sha(JSON.stringify(snapshot)), ...snapshot }], priceSnapshot: snapshot, capturedAt: at };
    const edition = { status: 'captured', slot, storyId, captureMarker: marker, priceSnapshot: snapshot };
    const guard = "EXISTS(SELECT 1 FROM editions WHERE id=? AND json_extract(data,'$.captureMarker')=?)";
    const policyGuard=" AND (NOT EXISTS(SELECT 1 FROM records WHERE kind='settings' AND id='main' AND (json_extract(data,'$.goldQueuePolicy')='latest-after-active' OR json_extract(data,'$.publicationCadence')='scheduled-and-events-v1')) OR NOT EXISTS(SELECT 1 FROM records s WHERE "+UNFINISHED_STORY_WHERE+" AND json_extract(s.data,'$.kind')='gold'))";
    const followupGuard=followupOf?" AND EXISTS(SELECT 1 FROM jobs WHERE story_id=? AND stage='publish' AND status='complete') AND EXISTS(SELECT 1 FROM receipts WHERE story_id=? AND platform='website' AND external_id<>'' AND url<>'') AND NOT EXISTS(SELECT 1 FROM records s WHERE "+UNFINISHED_STORY_WHERE+" AND json_extract(s.data,'$.kind')='gold')":'';
    const sourceGuard=cloud?"EXISTS(SELECT 1 FROM records WHERE kind='cloud-price-snapshot' AND id='main' AND version=? AND json_extract(data,'$.fetchedAt')=? AND json_extract(data,'$.configIdentity')=?) AND EXISTS(SELECT 1 FROM records WHERE kind='cloud-price-config' AND id='main' AND version=? AND json_extract(data,'$.enabled')=1 AND json_extract(data,'$.workerId')=?) AND NOT EXISTS(SELECT 1 FROM records WHERE kind='cloud-price-state' AND id='main' AND json_extract(data,'$.lastError') IS NOT NULL)":"EXISTS(SELECT 1 FROM records WHERE kind='pos-sync' AND id='price' AND json_extract(data,'$.revision')=? AND json_extract(data,'$.digest')=? AND json_extract(data,'$.receivedAt')=? AND json_extract(data,'$.workerId')=?)";
    const sourceArgs=cloud?[snapshot.snapshotVersion,snapshot.fetchedAt,snapshot.configIdentity,snapshot.configVersion,snapshot.workerId]:[snapshot.revision,snapshot.digest,snapshot.syncedAt,snapshot.workerId];
    const saved = await sql().batch([
        sql().prepare("UPDATE editions SET captured_at=?,data=? WHERE id=? AND kind='gold' AND captured_at IS NULL AND NOT EXISTS(SELECT 1 FROM records WHERE kind='story' AND id=?) AND (SELECT COUNT(*) FROM records WHERE kind='story')<1000 AND "+sourceGuard+" AND EXISTS(SELECT 1 FROM records WHERE kind='pos-binding' AND id='main' AND json_extract(data,'$.workerId')=?) AND EXISTS(SELECT 1 FROM records WHERE kind='settings' AND id='main' AND json_extract(data,'$.teamEnabled')=1)"+followupGuard+policyGuard).bind(at, JSON.stringify(edition), slot, storyId,...sourceArgs,snapshot.workerId,...(followupOf?[followupOf,followupOf]:[])),
        sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'story',?,?,?,? WHERE " + guard).bind(storyId, JSON.stringify(story), at, at, slot, marker),
        sql().prepare("INSERT INTO jobs(id,story_id,stage,status,owner,result,result_hash,created_at,updated_at) SELECT ?,?,'research','complete',?,?,?,?,? WHERE " + guard).bind(`KBL-${storyId}-research`, storyId,cloud?'cloud-price-config':'pos-readonly', JSON.stringify(research), await sha(JSON.stringify(research)), at, at, slot, marker),
        sql().prepare("INSERT INTO jobs(id,story_id,stage,status,created_at,updated_at) SELECT ?,?,'write','queued',?,? WHERE " + guard).bind(`KBL-${storyId}-write`, storyId, at, at, slot, marker)
    ]);
    if (saved[0].meta.changes !== 1) {
        const live = await sql().prepare('SELECT captured_at,data FROM editions WHERE id=?').bind(slot).first<any>();
        return live?.captured_at != null ? { captured: true, duplicate: true, storyId: JSON.parse(live.data).storyId, slot } : { waiting: true, reason: 'snapshot-changed-or-quota', slot };
    }
    return { captured: true, storyId, slot };
}
