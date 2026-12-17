import {CADENCE_POLICY,productDue} from './publication-schedule.mjs';
import {sql,get,list,settings,sha} from './store';import {publicationPlan} from './publication-plan';import {productsOf} from './social-caption.mjs';
import {PRODUCT_BATCH_POLICY,productBatchLabel} from './product-batch.mjs';
// Build the historical SKU set once, rather than rescanning every edition for
// every product. TEXT affinity matches the previous comparison to records.id;
// omit NULLs so a legacy/mixed edition cannot exclude the entire catalog.
// json_each.value compares without TEXT coercion: only its text values can
// equal records.id. Retain that distinction for malformed legacy arrays.
export const candidateQuery=`SELECT id,data FROM records p WHERE kind='product'
 AND NOT EXISTS(SELECT 1 FROM records u WHERE u.kind='product-used' AND u.id=p.id)
 AND p.id NOT IN (
  SELECT CAST(json_extract(e.data,'$.productId') AS TEXT) FROM records e
   WHERE e.kind='product-edition' AND json_extract(e.data,'$.productId') IS NOT NULL
  UNION
  SELECT j.value FROM records e,json_each(json_extract(e.data,'$.productIds')) j
   WHERE e.kind='product-edition' AND typeof(j.value)='text'
 )
 AND NOT EXISTS(SELECT 1 FROM records h WHERE h.kind='product-photo-hold' AND h.id=p.id||':'||json_extract(p.data,'$.imageIds[0]'))
 AND EXISTS(SELECT 1 FROM assets a WHERE a.id=json_extract(p.data,'$.imageIds[0]') AND a.purpose='product' AND a.deleted_at IS NULL AND a.mime LIKE 'image/%')
 ORDER BY created_at,id`;
async function candidates(){const rows=(await sql().prepare(candidateQuery).all<any>()).results.map(x=>({...JSON.parse(x.data),id:x.id}));return rows.filter((p:any)=>p.source==='pos'&&p.published&&p.available&&!p.posMissing&&p.price>0&&p.weight>0&&p.sku&&p.name&&p.purity&&p.imageIds?.length>=1).filter((p:any,i:number,all:any[])=>all.findIndex(r=>r.imageIds[0]===p.imageIds[0])===i);}
export async function productPublicationStatus(at=Date.now()){
 const limit=(await settings()).publicationCadence===CADENCE_POLICY?1:3;
 const [sync,eligible,holds]=await Promise.all([get('pos-sync','product'),candidates(),list('product-photo-hold',5000)]);
 const fresh=!!sync&&at-sync.receivedAt<=300000&&sync.receivedAt<=at+60000;
 return {fresh,receivedAt:sync?.receivedAt||null,eligible:eligible.length,nextBatchCount:Math.min(limit,eligible.length),heldPhotos:holds.map((h:any)=>({sku:h.sku,assetId:h.assetId,reason:h.reason})),message:!fresh?'Chờ kho POS được xác minh lại trong 5 phút.':eligible.length?'Có '+Math.min(limit,eligible.length)+' sản phẩm đủ ảnh gốc cho lượt tiếp theo.':'Chưa có sản phẩm mới đủ ảnh gốc đúng mã, còn hàng và đang trưng bày. Ảnh bị giữ không được đăng tự động.'};
}
export async function captureProductSlot(at=Date.now()){
 const cfg=await settings() as any;if(!cfg.teamEnabled||!cfg.autoProducts)return {waiting:true};
 const fixed=cfg.publicationCadence===CADENCE_POLICY,due=fixed?productDue(cfg,at):null;if(fixed&&!due)return {waiting:true};
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(at)),v=(k:string)=>parts.find(x=>x.type===k)?.value,hour=Number(v('hour')),hours=Array.isArray(cfg.productHours)?cfg.productHours:[8,13,19];if(!fixed&&!hours.includes(hour))return {waiting:true};
 const slot=due?due.slot:`${v('year')}-${v('month')}-${v('day')}-${hour}`,sid=(await sha('KBL-PRODUCT:'+slot)).slice(0,32);if(await get('story',sid))return {duplicate:true,storyId:sid};
 const sync=await get('pos-sync','product');if(!sync||at-sync.receivedAt>300000||sync.receivedAt>at+60000)return {waiting:true,reason:'Chờ kho POS mới trong 5 phút.'};
 const selected=(await candidates()).slice(0,fixed?1:3);if(!selected.length)return {waiting:true,reason:'Chưa có sản phẩm mới đủ ảnh gốc đúng mã, còn hàng và đang trưng bày. Không đăng lại món cũ.'};
 const snapshots=selected.map((p:any)=>({id:p.id,sku:p.sku,name:p.name,purity:p.purity,weight:p.weight,price:p.price,imageIds:[p.imageIds[0]],capturedAt:at}));
 for(const p of snapshots){const asset=await sql().prepare("SELECT id FROM assets WHERE id=? AND purpose='product' AND deleted_at IS NULL AND mime LIKE 'image/%'").bind(p.imageIds[0]).first();if(!asset)return {waiting:true,reason:'Ảnh POS chưa đủ biên nhận.'};}
 const plan=await publicationPlan();if(due){plan.platforms=plan.platforms.filter((p:string)=>p==='website'||p===due.platform);plan.publicationConnections=Object.fromEntries(Object.entries(plan.publicationConnections).filter(([p])=>p===due.platform));plan.publicationFormats=Object.fromEntries(Object.entries(plan.publicationFormats).filter(([p])=>p===due.platform));if(plan.preparationConnections)plan.preparationConnections=Object.fromEntries(Object.entries(plan.preparationConnections).filter(([p])=>p===due.platform));}
 const story={...(due?{productSchedule:due}:{}),title:productBatchLabel(selected.length)+' trang sức tại Kim Bảo Lâm',topic:'Giới thiệu đúng '+selected.length+' SKU trong productSnapshots, đọc tên, tuổi vàng, trọng lượng, giá tham khảo từng món. Không bịa nguồn gốc/ưu đãi. Ảnh thật nguyên bản, không vẽ lại.',sourceUrl:'https://tiemvangkimbaolam.id.vn/san-pham/tat-ca',...plan,status:'working',kind:'product',productBatchPolicy:PRODUCT_BATCH_POLICY,editionAt:at,productSnapshots:snapshots,productSnapshot:snapshots[0]};
 const result={items:snapshots.map(p=>({title:p.name,url:'https://tiemvangkimbaolam.id.vn/vi/san-pham/'+encodeURIComponent(p.sku),excerpt:JSON.stringify(p),publishedAt:new Date(at).toISOString()})),evidenceKind:'pos-product-snapshot',capturedAt:at};
 // Reserve the entire frozen batch or none; the count is validated above.
 const marker=await sha('reserve:'+sid),used=JSON.stringify(snapshots.map(p=>p.id)),guard="(SELECT COUNT(*) FROM records WHERE kind='product-used' AND json_extract(data,'$.marker')=?)="+snapshots.length;
 const saved=await sql().batch([
 sql().prepare("WITH eligible AS MATERIALIZED (SELECT value FROM json_each(?) WHERE (SELECT COUNT(*) FROM records WHERE kind='story')<1000 AND NOT EXISTS(SELECT 1 FROM records WHERE kind='product-used' AND id IN (SELECT value FROM json_each(?)))) INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) SELECT 'product-used',value,?,?,? FROM eligible").bind(used,used,JSON.stringify({storyId:sid,slot,marker,status:'reserved'}),at,at),
 sql().prepare("INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) SELECT 'story',?,?,?,? WHERE "+guard).bind(sid,JSON.stringify(story),at,at,marker),
 sql().prepare("INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) SELECT 'product-edition',?,?,?,? WHERE "+guard).bind(sid,JSON.stringify({productIds:snapshots.map(p=>p.id),slot}),at,at,marker),
 sql().prepare("INSERT OR IGNORE INTO jobs(id,story_id,stage,status,owner,result,result_hash,created_at,updated_at) SELECT ?,?,'research','complete','pos-product',?,?,?,? WHERE "+guard).bind(`KBL-${sid}-research`,sid,JSON.stringify(result),await sha(JSON.stringify(result)),at,at,marker)
 ]);if(saved[1].meta.changes!==1)return (await get('story',sid))?{duplicate:true,storyId:sid}:{waiting:true,reason:'SKU vừa được lượt khác giữ.'};
 return {captured:true,storyId:sid};
}
export async function productImages(story:any,at=Date.now()){const rows=story.productSnapshots?productsOf(story).map((p:any)=>({assetId:p.imageIds[0],caption:'Ảnh gốc '+p.name+' · '+p.sku})):story.productSnapshot.imageIds.map((assetId:string)=>({assetId,caption:'Ảnh gốc '+story.productSnapshot.sku})),result={rows};await sql().prepare("INSERT OR IGNORE INTO jobs(id,story_id,stage,status,owner,result,result_hash,created_at,updated_at) VALUES(?,?,'image','complete','pos-original-photos',?,?,?,?)").bind(`KBL-${story.id}-image`,story.id,JSON.stringify(result),await sha(JSON.stringify(result)),at,at).run();}
