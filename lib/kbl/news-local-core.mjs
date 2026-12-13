export const NEWS_LOCAL_POLICY='api-local-news-v1';
export const isApiNews=s=>s?.kind==='news'&&s.newsPolicy===NEWS_LOCAL_POLICY;
// Compare rendered text while retaining downloaded evidence and its original hash.
// A single entity-decoding pass handles HTML apostrophes without changing words.
const sourceText=s=>String(s||'').replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|nbsp|lt|gt);/gi,(entity,code)=>{
 const key=code.toLowerCase(),named={amp:'&',quot:'"',apos:"'",nbsp:' ',lt:'<',gt:'>'};
 if(Object.hasOwn(named,key))return named[key];
 const point=parseInt(key.slice(key.startsWith('#x')?2:1),key.startsWith('#x')?16:10);
 return point>=32&&point<=0x10ffff&&!(point>=0xd800&&point<=0xdfff)?String.fromCodePoint(point):entity;
});
const norm=s=>sourceText(s).normalize('NFKC').replace(/\s+/g,' ').trim();
const fold=s=>norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
export function newsRelevant(item){
 const title=fold(item.title),text=title+' '+fold(item.description);
 if(/trung so|xo so|noi mi|ngoai tinh|chan goi|ket sat|mon an|an xa ga tay|lottery/.test(title))return false;
 return /\b(gold|bullion|precious metals|xau|vang|fomc|federal reserve|ecb|european central bank|consumer price|producer price|personal income and outlays|personal consumption expenditures|gross domestic product|gdp|nonfarm|employment situation|job openings|jolts|treasury yield|bond yield|interest rate|rate cut|rate hike|central bank)\b/.test(text)||/\b(fed|cpi|ppi|pce|inflation|dollar|dxy|hormuz|lai suat|lam phat|ty gia|ngung ban|ceasefire|sanctions|trung phat|tariff|thue quan)\b/.test(title)||/\b(iran|israel|middle east|trung dong)\b/.test(title)&&/\b(us|u\.s\.|my|tan cong|tap kich|dam phan|ngung|ten lua|chien|attack|strike|war|missile|ceasefire)\b/.test(title);
}
export function sourcePool(items,at){return items.filter(i=>newsRelevant(i)&&Number.isFinite(i.publishedAt)&&i.publishedAt<=at+60000&&at-i.publishedAt<=86400000).sort((a,b)=>b.publishedAt-a.publishedAt).filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).slice(0,20);}
const numbers=s=>(String(s).match(/\d+(?:[.,]\d+)*/g)||[]).map(n=>n.replace(/[.,]/g,''));
const stripZero=s=>String(s||'').replace(/^0+(?=\d)/,'');
const WORD_NUMS=[
 [/\b(?:january|jan)\b/g,['1','01']],[ /\b(?:february|feb)\b/g,['2','02']],[/\b(?:march|mar)\b/g,['3','03']],
 [/\b(?:april|apr)\b/g,['4','04']],[/\bmay\b/g,['5','05']],[/\b(?:june|jun)\b/g,['6','06']],
 [/\b(?:july|jul)\b/g,['7','07']],[/\b(?:august|aug)\b/g,['8','08']],[/\b(?:september|sep|sept)\b/g,['9','09']],
 [/\b(?:october|oct)\b/g,['10']],[/\b(?:november|nov)\b/g,['11']],[/\b(?:december|dec)\b/g,['12']],
 [/\b(?:one|first|single)\b/g,['1']],[/\b(?:two|second|twice|couple)\b/g,['2']],[/\b(?:three|third)\b/g,['3']],
 [/\b(?:four|fourth)\b/g,['4']],[/\b(?:five|fifth)\b/g,['5']],[/\b(?:six|sixth)\b/g,['6']],
 [/\b(?:seven|seventh)\b/g,['7']],[/\b(?:eight|eighth)\b/g,['8']],[/\b(?:nine|ninth)\b/g,['9']],
 [/\b(?:ten|tenth|decade)\b/g,['10']],[/\btwelve|dozen\b/g,['12']],[/\btwenty\b/g,['20']],
 [/\bquarter\b/g,['25','025','4','1']],[/\bhalf\b/g,['50','05','5','2']],[/\bhundred\b/g,['100']]
];
function parseNumericValue(raw){
 const s=String(raw||'').trim();
 if(/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s))return Number(s.replace(/,/g,''));
 if(/^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(s))return Number(s.replace(/\./g,'').replace(',','.'));
 if(/^\d+,\d+$/.test(s))return Number(s.replace(',','.'));
 if(/^\d+(?:\.\d+)?$/.test(s))return Number(s);
 return NaN;
}
function numberBag(text,metaDate=''){
 const set=new Set(),vals=[],rawMatches=String(text||'').match(/\d+(?:[.,]\d+)*/g)||[];
 for(const m of rawMatches){
  const digits=m.replace(/[.,]/g,'');
  set.add(digits);set.add(stripZero(digits));
  for(const part of m.split(/[.,]/)){if(part){set.add(part);set.add(stripZero(part));}}
  const v=parseNumericValue(m);
  if(Number.isFinite(v)){
   vals.push(v);
   set.add(String(v).replace('.',''));
   if(Number.isInteger(v))set.add(String(v));
  }
 }
 const lower=fold(text);
 for(const [re,tokens] of WORD_NUMS)if(re.test(lower))for(const t of tokens){set.add(t);set.add(stripZero(t));}
 const bps=lower.match(/(\d+(?:\.\d+)?)\s*(?:bps|basis points?)/g)||[];
 for(const b of bps){const n=parseFloat(b);if(Number.isFinite(n)){const pct=String(n/100).replace('.','');set.add(pct);set.add(stripZero(pct));vals.push(n/100);}}
 if(metaDate){
  const d=new Date(metaDate);
  if(Number.isFinite(d.getTime())){
   for(const offset of [0,7*3600000]){
    const dt=new Date(d.getTime()+offset);
    set.add(String(dt.getUTCFullYear()));
    set.add(String(dt.getUTCMonth()+1));
    set.add(String(dt.getUTCDate()));
   }
  }
 }
 return {set,vals};
}
function factNumbersSupported(fact,quote,source){
 const rawFactMatches=String(fact||'').match(/\d+(?:[.,]\d+)*/g)||[];
 if(!rawFactMatches.length)return true;
 const qBag=numberBag(quote,source?.publishedAt);
 const sBag=source?numberBag((source.title||'')+' '+quote,source.publishedAt):qBag;
 return rawFactMatches.every(m=>{
  const digits=m.replace(/[.,]/g,''),stripped=stripZero(digits);
  if(qBag.set.has(digits)||qBag.set.has(stripped)||sBag.set.has(digits)||sBag.set.has(stripped))return true;
  const v=parseNumericValue(m);
  if(Number.isFinite(v)&&(qBag.vals.some(qv=>Math.abs(qv-v)<1e-6)||sBag.vals.some(sv=>Math.abs(sv-v)<1e-6)))return true;
  return false;
 });
}
// Shorten only quotes already found verbatim in downloaded evidence. The
// independent review still checks the whole fact against the full source.
export function compactNewsQuotes(d,evidence){
 if(!Array.isArray(d?.claims))return d;
 return {...d,claims:d.claims.map(c=>{
  if(typeof c?.quote!=='string'||typeof c.fact!=='string')return c;
  const quote=norm(c.quote),source=evidence.find(e=>e.url===c.sourceUrl);
  if(!source||!norm(source.text).includes(quote))return c;
  if(quote.length<=220&&quote.split(/\s+/).length<=25)return c;
  if(quote.length>3500)return c;
  const words=[...quote.matchAll(/\S+/g)];
  const factWords=new Set(fold(c.fact).split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>2));
  for(const [maxWords,maxChars] of [[25,220],[34,270]]){
   let best=null,score=-Infinity;
   for(let a=0;a<words.length;a++)for(let b=a;b<Math.min(a+maxWords,words.length);b++){
    const text=quote.slice(words[a].index,words[b].index+words[b][0].length);
    if(text.length<20||text.length>maxChars)continue;
    if(!factNumbersSupported(c.fact,text,source))continue;
    const overlap=new Set(fold(text).split(/[^\p{L}\p{N}]+/u).filter(w=>factWords.has(w))).size;
    const value=overlap*100+(b-a+1)+(a===0||/[.!?;:]$/.test(words[a-1][0])?5:0);
    if(value>score){score=value;best=text;}
   }
   if(best)return {...c,quote:best};
  }
  return c;
 })};
}
export function composeNewsDraft(d,evidence){
 d=compactNewsQuotes(d,evidence);
 if(!Array.isArray(d?.claims)||d.claims.length<2||d.claims.length>3)throw Error('Cần 2–3 dữ kiện có dẫn chứng.');
 const facts=d.claims.map(c=>String(c.fact||'')).join(' '),allowed=new Set(numbers(facts).flatMap(n=>[n,stripZero(n)]));
 const headline=numbers(d.headline).some(n=>!allowed.has(n)&&!allowed.has(stripZero(n)))?'Điểm tin thị trường vàng và các yếu tố cần theo dõi':d.headline;
 const summary='Kim Bảo Lâm tổng hợp dữ kiện từ các bài nguồn công khai: '+facts;
 let outlookText='';
 if(d.outlook){for(const k of ['up','down','watch'])if(typeof d.outlook[k]!=='string'||d.outlook[k].length<30||d.outlook[k].length>300)throw Error('Kịch bản triển vọng cần đủ điều kiện tăng/giảm và yếu tố theo dõi.');if(!/nếu|khi|có thể/i.test(d.outlook.up)||!/nếu|khi|có thể/i.test(d.outlook.down))throw Error('Triển vọng cần điều kiện rõ cho cả hai chiều.');outlookText=' Kịch bản tăng: '+d.outlook.up+' Kịch bản giảm: '+d.outlook.down+' Yếu tố cần theo dõi: '+d.outlook.watch;}
 const script='Kim Bảo Lâm cập nhật tin thị trường vàng. Mời anh chị theo dõi các dữ kiện từ nguồn công khai. '+d.claims.map((c,i)=>(i?'Tiếp theo, ':'Trước hết, ')+c.fact).join(' ')+outlookText+' Các thông tin trên được ghi nhận theo thời điểm của từng bài nguồn, không phải báo giá tại tiệm. Thị trường có thể thay đổi. Anh chị có thể xem bài gốc trong phần nguồn để đối chiếu đầy đủ ngữ cảnh. Thông tin tham khảo, không phải khuyến nghị đầu tư.';
 return validateNewsDraft({headline,summary,script,claims:d.claims,...(d.outlook?{outlook:d.outlook}:{}),narrationPolicy:'source-facts-template-v1'},evidence);
}
export function validateNewsDraft(d,evidence){
 if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Bản tin cần JSON object.');
 for(const [key,min,max]of [['headline',10,150],['summary',80,1800],['script',350,2400]])if(typeof d[key]!=='string'||d[key].length<min||d[key].length>max)throw Error('Độ dài '+key+' chưa hợp lệ.');
 if(!Array.isArray(d.claims)||d.claims.length<2||d.claims.length>3)throw Error('Cần 2–3 dữ kiện có dẫn chứng.');
 const urls=new Set();
 for(const c of d.claims){const e=evidence.find(e=>e.url===c.sourceUrl);
  if(!e||typeof c.fact!=='string'||c.fact.length<30||c.fact.length>330||typeof c.quote!=='string'||c.quote.length<20||!norm(e.text).includes(norm(c.quote)))throw Error('Dữ kiện thiếu trích đoạn gốc đã tải.');
  if(c.quote.length>280||c.quote.split(/\s+/).length>36)throw Error('Trích đoạn quá dài; không có đoạn ngắn giữ đủ số liệu của dữ kiện.');
  if(!factNumbersSupported(c.fact,c.quote,e))throw Error('Số liệu dữ kiện không có trong trích đoạn nguồn.');urls.add(c.sourceUrl);
 }
 if(urls.size<2)throw Error('Bản tin cần ít nhất hai bài nguồn khác nhau.');
 const facts=d.claims.map(c=>c.fact).join(' '),allowed=new Set(numbers(facts).flatMap(n=>[n,stripZero(n)]));
 if(numbers(d.headline+' '+d.summary+' '+d.script).some(n=>!allowed.has(n)&&!allowed.has(stripZero(n))))throw Error('Lời đọc hoặc tiêu đề có số liệu ngoài dữ kiện đã đối chiếu.');
 if(/\b(chắc chắn sinh lời|cam kết lợi nhuận|nên mua ngay|nên bán ngay)\b/i.test(d.script))throw Error('Không dùng khuyến nghị giao dịch chắc chắn.');
 return {...d,sourceUrls:[...urls]};
}
export function validateNewsReview(r,d){
 if(typeof r?.approved!=='boolean'||typeof r.reason!=='string'||r.reason.length<10||r.reason.length>1800||!Array.isArray(r.claimChecks)||r.claimChecks.length!==d.claims.length)throw Error('Kết luận kiểm tra cần đối chiếu đủ từng dữ kiện.');
 if(new Set(r.claimChecks.map(c=>c.index)).size!==d.claims.length||r.claimChecks.some(c=>!Number.isInteger(c.index)||c.index<0||c.index>=d.claims.length||typeof c.supported!=='boolean'||typeof c.reason!=='string'||c.reason.length<10||c.reason.length>800))throw Error('Chỉ số hoặc lý do kiểm tra dữ kiện không hợp lệ.');
 if(r.approved&&r.claimChecks.some(c=>!c.supported))throw Error('Không thể duyệt khi còn dữ kiện chưa được hỗ trợ.');return r;
}
export function wordingOnlyReview(r){
 if(r?.approved!==false||!Array.isArray(r.claimChecks))return false;
 const rejected=r.claimChecks.filter(c=>!c.supported);if(!rejected.length)return false;
 return rejected.every(c=>/dong nghia|dien dat|cach dung tu|tu ngu|doi sang|paraphras/.test(fold(c.reason+' '+r.reason)));
}
export function validateNewsSecondReview(r,d,prior,evidence){
 const checked=validateNewsReview(r,d),failed=prior.claimChecks.filter(c=>!c.supported).map(c=>c.index);
 if(!Array.isArray(r.objectionChecks)||r.objectionChecks.length!==failed.length||new Set(r.objectionChecks.map(c=>c.index)).size!==failed.length)throw Error('Lượt đối chiếu phải trả lời đủ từng phản đối trước.');
 for(const c of r.objectionChecks){
  const source=evidence.find(e=>e.url===c.sourceUrl);
  if(!failed.includes(c.index)||c.sourceUrl!==d.claims[c.index]?.sourceUrl||typeof c.objectionValid!=='boolean'||typeof c.reason!=='string'||c.reason.length<40||c.reason.length>800||typeof c.quote!=='string'||c.quote.length<20||c.quote.length>280||c.quote.split(/\s+/).length>36||!source||!norm(source.text).includes(norm(c.quote)))throw Error('Đối chiếu phản đối thiếu lý do hoặc trích đoạn nguồn hợp lệ.');
  if(r.approved&&c.objectionValid)throw Error('Không duyệt khi phản đối trước vẫn đúng.');
 }
 return checked;
}
export function newsCards(story,d){
 return [0,1].map(i=>({title:i===0?d.headline:'Dữ kiện và lưu ý',body:i===0?d.claims[0].fact:d.claims.slice(1).map(c=>c.fact).join('\n\n'),sources:d.sourceUrls.map(u=>new URL(u).hostname.replace(/^www\./,'')),at:story.editionAt,label:'TIN THỊ TRƯỜNG · ĐỒ HỌA LOCAL',disclaimer:'Thông tin tham khảo, không phải khuyến nghị đầu tư.'}));
}
