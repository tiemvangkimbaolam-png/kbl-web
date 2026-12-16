import {env} from 'cloudflare:workers';
import {CADENCE_POLICY,dueTime,vietnamClock} from './publication-schedule.mjs';
import {GUIDE_POLICY,GUIDE_SCHEDULE_POLICY,GUIDE_DEFAULT_TIMES,GUIDE_TOPICS,selectGuideTopic,pickGuideAngle,normalizeAndValidateGuideSpec} from './guide-catalog.mjs';
import {newsTargets,callNewsJSON} from './news-api-provider';
import {publicationPlan} from './publication-plan';
import {oldestUnfinishedStoryId,UNFINISHED_STORY_WHERE} from './story-order';
import {productFacts} from './product-view.mjs';
import * as S from './store';

const GUIDE_URL='https://tiemvangkimbaolam.id.vn/tin-tuc';
const str={type:'string'},obj=(properties:any)=>({type:'object',properties,required:Object.keys(properties)});
const guideSpecSchema=obj({
 title:str,
 eyebrow:str,
 summary:str,
 preferredCategories:{type:'array',items:str},
 scenes:{
  type:'array',
  items:obj({
   badge:str,
   heading:str,
   sub:str,
   chips:{type:'array',items:obj({num:str,sub:str})},
   rows:{type:'array',items:obj({badge:str,title:str,desc:str})},
   compare:obj({leftTitle:str,leftCodes:str,leftPoints:{type:'array',items:str},rightTitle:str,rightCodes:str,rightPoints:{type:'array',items:str}}),
   checklist:{type:'array',items:str},
   text:str
  })
 }
});

async function generateAiGuideSpec(dayIndex:number,recentTitles:string[]){
 const e=env as any;
 if(!e?.GEMINI_API_KEY&&!e?.GROQ_API_KEY)return null;
 const angle=pickGuideAngle(dayIndex,recentTitles);
 let targets:any[]=[];
 try{targets=(await newsTargets()).slice(0,3);}catch{return null;}
 if(!targets.length)return null;

 const prompt=`Bạn là chủ tiệm vàng giàu kinh nghiệm & chuyên gia kim hoàn tại Việt Nam. Hãy tự sáng tạo MỘT kịch bản video ngắn dọc 9:16 (ngắn gọn, cuốn hút 28-38 giây, gồm ĐÚNG 4 phân cảnh) chia sẻ mẹo hay hoặc kiến thức ngành vàng thực tế cho người xem đại chúng.

NHÓM KIẾN THỨC HÔM NAY: ${angle.pillar.label}
GỢI Ý CHỦ ĐỀ (bạn có thể triển khai sâu chủ đề này HOẶC chọn một góc nhìn mới hấp dẫn khác trong cùng nhóm kiến thức ngành vàng, miễn không trùng các bài gần đây): ${angle.seed}
CÁC BÀI ĐÃ ĐĂNG GẦN ĐÂY (TUYỆT ĐỐI KHÔNG TRÙNG CHỦ ĐỀ): ${JSON.stringify(recentTitles.slice(0,25))}

YÊU CẦU CHẤT LƯỢNG & PHÁP LÝ BẮT BUỘC:
1. Kiến thức chính xác về khoa học, lịch sử, kinh tế, kim hoàn hoặc kinh nghiệm đời sống về vàng (không gò bó vào quy định riêng của tiệm; chỉ nhắc tên "Tiệm Vàng Kim Bảo Lâm" tự nhiên, thân thiện ở câu kết Phân cảnh 4).
2. TUYỆT ĐỐI KHÔNG dẫn nguồn hoặc nhắc tên báo Việt Nam (VnExpress, Tuổi Trẻ, CafeF, VietnamNet, Thanh Niên...). Không bịa giá vàng hiện tại, không khuyến nghị mua bán hay cam kết lợi nhuận.
3. HOOK 2 GIÂY ĐẦU CỰC MẠNH: Phân cảnh 1 PHẢI mở bằng một câu hỏi trúng tâm lý hoặc sự thật bất ngờ người mua vàng hay nhầm (TUYỆT ĐỐI KHÔNG mở đầu kiểu "Xin chào quý khách", "Hôm nay tiệm vàng xin chia sẻ"). Nói ngắn gọn, đời thường như người làm nghề kể chuyện thật.
4. Cấu trúc JSON cho ĐÚNG 4 phân cảnh khớp giao diện thẻ 1080x1920:
   - title: tiêu đề hấp dẫn, gây tò mò 20-58 ký tự.
   - eyebrow: dòng phụ in hoa ngắn gọn <= 42 ký tự (ví dụ: "${angle.pillar.eyebrow}").
   - summary: tóm tắt 1-2 câu (80-180 ký tự).
   - preferredCategories: mảng 2-3 mã trong ["nhan","day-chuyen","lac-vong","bong-tai"].
   - scenes[0] (Hook 2-3 giây gây tò mò ngay lập tức): badge "PHẦN 1 · ...", heading in hoa ngắn <= 48 ký tự, sub 1 câu ngắn, chips gồm ĐÚNG 4 thẻ {num (<=12 ký tự), sub (<=18 ký tự)}, text lời đọc ngắn sắc bén 75-135 ký tự. (rows=[], checklist=[], compare các chuỗi rỗng).
   - scenes[1] (Giải mã nhanh sự thật thú vị): badge "PHẦN 2 · ...", heading in hoa ngắn, rows gồm ĐÚNG 3 mục {badge (<=12 ký tự), title (<=46 ký tự), desc (<=88 ký tự)}, text lời đọc 85-155 ký tự.
   - scenes[2] (So sánh thực tế dễ nhớ): badge "PHẦN 3 · ...", heading in hoa ngắn, compare gồm leftTitle, leftCodes, leftPoints (2-3 ý ngắn <=70 ký tự), rightTitle, rightCodes, rightPoints (2-3 ý ngắn <=70 ký tự), text lời đọc 85-155 ký tự.
   - scenes[3] (Chốt 3 mẹo vàng + CTA tự nhiên): badge "PHẦN 4 · ...", heading in hoa ngắn, checklist gồm ĐÚNG 3 gạch đầu dòng ngắn gọn <=85 ký tự, text lời đọc kết tự nhiên 80-145 ký tự (mời lưu lại hoặc theo dõi Tiệm Vàng Kim Bảo Lâm để biết thêm mẹo hay mỗi tối).

Trả về DUY NHẤT JSON hợp lệ theo schema.`;

 for(const target of targets){
  try{
   const raw=await callNewsJSON(target,prompt,guideSpecSchema);
   const spec=normalizeAndValidateGuideSpec(raw,angle.pillar);
   return {spec,model:target.identity,pillarId:angle.pillar.id};
  }catch{}
 }
 return null;
}

// One-time idempotent migration on live active stores: replace the evening 19:xx
// gold bulletin with the 19:00 Gold Guide & Tips 9:16 video and move afternoon gold to 16:00 (08:00 & 16:00).
export async function ensureEveningGuideSchedule(){
 const cfg:any=await S.settings();
 if(!cfg.teamEnabled||!cfg.publicationEnabled||cfg.guideSchedulePolicy===GUIDE_SCHEDULE_POLICY)return cfg;
 const currentGold:string[]=Array.isArray(cfg.goldSchedule)?cfg.goldSchedule:['08:00','16:00'];
 const daytimeGold=[...new Set(currentGold.filter((t:string)=>!/^19:/.test(String(t))).map((t:string)=>String(t)==='13:00'?'16:00':String(t)))];
 const nextGold=daytimeGold.length?daytimeGold:['08:00','16:00'];
 const saved=await S.get('settings','main');
 if(saved){
  await S.put('settings','main',{...saved,goldSchedule:nextGold,guideSchedule:cfg.guideSchedule||GUIDE_DEFAULT_TIMES,autoGuide:cfg.autoGuide!==false,guideSchedulePolicy:GUIDE_SCHEDULE_POLICY},saved.version).catch(()=>{});
 }
 return S.settings();
}

function matchCategory(p:any,cat:string){
 if(p.category===cat)return true;
 if(cat==='lac-vong'&&['lac-tay','vong','lac-vong'].includes(p.category))return true;
 return false;
}

async function pickGuideProducts(preferredCategories:string[]=[]){
 const bound=!!await S.get('pos-binding','main');
 const all=(await S.list('product',5000)).filter((p:any)=>p.published&&p.available&&!p.posMissing&&(!bound||p.source==='pos')&&productFacts(p).imageIds.length>0);
 const chosen:any[]=[];
 const used=new Set<string>();
 for(const cat of preferredCategories){
  const hit=all.find((p:any)=>!used.has(p.id)&&matchCategory(p,cat));
  if(hit){used.add(hit.id);chosen.push(hit);}
  if(chosen.length>=3)break;
 }
 for(const p of all){
  if(chosen.length>=3)break;
  if(!used.has(p.id)){used.add(p.id);chosen.push(p);}
 }
 return chosen.slice(0,3).map((p:any)=>({
  id:p.id,
  sku:p.sku,
  name:p.name,
  purity:String(p.purity||'610').replace(/^9999$/,'999.9'),
  weight:p.weight,
  price:p.price,
  imageIds:[productFacts(p).imageIds[0]]
 }));
}

export async function captureGuideSlot(at=Date.now(),{force=false}:{force?:boolean}={}){
 const cfg:any=await ensureEveningGuideSchedule();
 if(!cfg.teamEnabled||cfg.autoGuide===false)return {waiting:true,reason:'outside-slot-or-paused'};
 const schedule=Array.isArray(cfg.guideSchedule)&&cfg.guideSchedule.length?cfg.guideSchedule:GUIDE_DEFAULT_TIMES;
 const c=vietnamClock(at),due=force?'manual-'+Math.floor(at/60000):dueTime(at,schedule);
 if(!due)return {waiting:true,reason:'outside-slot'};
 const slot='guide:'+c.day+':'+due;
 const existing=await S.sql().prepare('SELECT * FROM editions WHERE id=?').bind(slot).first<any>();
 if(existing?.captured_at!=null)return {captured:true,duplicate:true,storyId:JSON.parse(existing.data).storyId,slot};
 if(await oldestUnfinishedStoryId('guide'))return {waiting:true,reason:'awaiting-guide-completion',slot};
 const cap=await S.sql().prepare("SELECT COUNT(*) n FROM records WHERE kind='story'").first<any>();
 if(Number(cap?.n)>=1000)return {waiting:true,reason:'story-quota',slot};

 // Collect last 30 evening guide titles/slugs so AI creates genuinely fresh gold knowledge every night.
 const recentRows=(await S.sql().prepare("SELECT data FROM records WHERE kind='story' AND json_extract(data,'$.kind')='guide' ORDER BY created_at DESC LIMIT 30").all<any>()).results||[];
 const recentSpecs=recentRows.map((r:any)=>{try{return JSON.parse(r.data)?.guideSpec;}catch{return null;}}).filter(Boolean);
 const recentTitles=recentSpecs.map((sp:any)=>sp.title).filter(Boolean);

 const aiPicked=await generateAiGuideSpec(c.dayIndex,recentTitles);
 let topicSpec:any=aiPicked?.spec||null;
 let sourceMode=aiPicked?'ai-dynamic':'catalog-fallback';
 if(!topicSpec){
  let picked=selectGuideTopic(c.dayIndex);
  const prevSlug=recentSpecs[0]?.slug;
  if(prevSlug&&GUIDE_TOPICS.length>1&&prevSlug===picked.topic.slug)picked=selectGuideTopic(c.dayIndex+1);
  topicSpec=picked.topic;
 }

 const guideProducts=await pickGuideProducts(topicSpec.preferredCategories||[]);
 const storyId=(await S.sha('KBL-GUIDE:'+slot)).slice(0,32),marker=S.id();
 const title='Cẩm nang ngành vàng · '+topicSpec.title;
 const story={
  title,
  topic:topicSpec.summary,
  sourceUrl:GUIDE_URL,
  ...await publicationPlan('guide'),
  status:'working',
  kind:'guide',
  guidePolicy:GUIDE_POLICY,
  guideSourceMode:sourceMode,
  ...(aiPicked?.model?{guideAiModel:aiPicked.model}:{}),
  editionSlot:slot,
  editionAt:at,
  guideSpec:topicSpec,
  guideProducts
 };
 const research={
  items:[{title,url:GUIDE_URL,excerpt:topicSpec.summary+(topicSpec.generatedByAi?' Kiến thức ngành vàng tham khảo từ Tiệm Vàng Kim Bảo Lâm.':' Áp dụng tiêu chuẩn cơ sở TCCS 01:2026/KBL tại Tiệm Vàng Kim Bảo Lâm.'),publishedAt:new Date(at).toISOString()}],
  evidenceKind:sourceMode==='ai-dynamic'?'ai-gold-knowledge':'local-guide-catalog',
  sourceEvidence:[{kind:sourceMode==='ai-dynamic'?'ai-gold-knowledge':'local-guide-catalog',verifiedBy:aiPicked?.model||'tccs-01-2026-kbl',url:GUIDE_URL,contentHash:await S.sha(JSON.stringify({spec:topicSpec,products:guideProducts}))}],
  capturedAt:at
 };
 const edition={status:'captured',slot,storyId,captureMarker:marker,topicSlug:topicSpec.slug,sourceMode};
 await S.sql().prepare("INSERT OR IGNORE INTO editions(id,kind,data,created_at) VALUES(?,'guide',?,?)").bind(slot,JSON.stringify({status:'pending',slot}),at).run();
 const guard="EXISTS(SELECT 1 FROM editions WHERE id=? AND json_extract(data,'$.captureMarker')=?)";
 const activeGuard=" AND NOT EXISTS(SELECT 1 FROM records s WHERE "+UNFINISHED_STORY_WHERE+" AND json_extract(s.data,'$.kind')='guide')";
 const saved=await S.sql().batch([
  S.sql().prepare("UPDATE editions SET captured_at=?,data=? WHERE id=? AND kind='guide' AND captured_at IS NULL AND NOT EXISTS(SELECT 1 FROM records WHERE kind='story' AND id=?) AND (SELECT COUNT(*) FROM records WHERE kind='story')<1000"+activeGuard).bind(at,JSON.stringify(edition),slot,storyId),
  S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) SELECT 'story',?,?,?,? WHERE "+guard).bind(storyId,JSON.stringify(story),at,at,slot,marker),
  S.sql().prepare("INSERT INTO jobs(id,story_id,stage,status,owner,result,result_hash,created_at,updated_at) SELECT ?,?,'research','complete','local-guide-catalog',?,?,?,? WHERE "+guard).bind(`KBL-${storyId}-research`,storyId,JSON.stringify(research),await S.sha(JSON.stringify(research)),at,at,slot,marker),
  S.sql().prepare("INSERT INTO jobs(id,story_id,stage,status,created_at,updated_at) SELECT ?,?,'write','queued',?,? WHERE "+guard).bind(`KBL-${storyId}-write`,storyId,at,at,slot,marker)
 ]);
 if(saved[0].meta.changes!==1){
  const live=await S.sql().prepare('SELECT captured_at,data FROM editions WHERE id=?').bind(slot).first<any>();
  return live?.captured_at!=null?{captured:true,duplicate:true,storyId:JSON.parse(live.data).storyId,slot}:{waiting:true,reason:'concurrent-or-quota',slot};
 }
 await S.event('story-created','Đã tạo bản tin Kiến thức ngành vàng 19:00 ('+(sourceMode==='ai-dynamic'?'AI tự biên soạn':'dự phòng')+'): '+topicSpec.title,storyId);
 return {captured:true,storyId,slot,topic:topicSpec.slug,sourceMode};
}
