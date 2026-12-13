export const NEWS_VISUAL_POLICY='openverse-price-v1';
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
export const goldMovement=s=>/(?:gia vang(?:\s+the gioi|\s+giao ngay)?|vang\s+(?:the gioi|giao ngay)|xau(?:\/usd)?)\s+(?:da\s+|dang\s+|vua\s+|tiep tuc\s+)?(?:tang|giam|roi|lao doc|sut|leo|phuc hoi)\b/.test(fold(s));
const time=at=>new Date(at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false,hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'}).replace(',','');
const num=v=>Number(v).toLocaleString('vi-VN',{maximumFractionDigits:2});
export function priceReference(rows,at,minimumSpan=3600000){
 const parsed=rows.map(r=>typeof r.data==='string'?JSON.parse(r.data):r).filter(r=>Number.isFinite(r.at)&&r.at<=at&&Number.isFinite(r.xauUsd)&&r.xauUsd>0&&r.source==='https://giavang.org/the-gioi/').sort((a,b)=>a.at-b.at).filter((r,i,a)=>!i||r.at!==a[i-1].at).map(r=>({at:r.at,value:r.xauUsd,sourceUrl:'https://giavang.org/the-gioi/'}));
 const from24=at-86400000,pts24=parsed.filter(p=>p.at>=from24);
 const flat24=pts24.length>=2&&pts24.every(p=>p.value===pts24[0].value);
 const ptsExtended=flat24?parsed.filter(p=>p.at>=at-58*3600000).slice(-700):[];
 const points=flat24&&ptsExtended.some(p=>p.value!==pts24[0].value)?ptsExtended:pts24;
 if(points.length<2||at-points.at(-1).at>1200000||points.at(-1).at-points[0].at<minimumSpan)return null;
 const gapped=points.some((p,i)=>i&&p.at-points[i-1].at>1800000),first=points[0],last=points.at(-1),direction=Math.sign(last.value-first.value),selected=gapped?[first,last]:points;
 const price={type:gapped?'comparison':'chart',instrument:'XAU/USD',unit:'USD/oz',from:first.at,to:last.at,asOf:last.at,intervalMs:300000,points:selected,direction,source:'Mốc tham khảo ghi nhận từ giavang.org',sourceUrl:'https://giavang.org/the-gioi/',seriesLabel:'Quan sát 5 phút · không phải giá giao dịch',fixture:false};
 const move=direction>0?'tăng':direction<0?'giảm':'không đổi';
 const quote=`XAU/USD: ${num(first.value)} → ${num(last.value)} USD/oz; ${time(first.at)} – ${time(last.at)}; ${move}.`;
 const fact=`Giá vàng thế giới ${move} từ ${num(first.value)} đến ${num(last.value)} USD/oz giữa ${time(first.at)} và ${time(last.at)}, theo các mốc tham khảo đã ghi nhận.`;
 return {price,claim:{fact,quote,sourceUrl:'https://giavang.org/the-gioi/'},evidence:{url:'https://giavang.org/the-gioi/',title:'Các mốc XAU/USD tham khảo đã ghi nhận',text:quote,publishedAt:new Date(last.at).toISOString(),dateSource:'local-recorded-observation',evidenceKind:'recorded-reference-series'}};
}
export function withPriceReference(raw,reference,requiredSourceUrl){
 if(!reference)return raw;
 const candidates=(raw.claims||[]).filter(c=>!goldMovement(c.fact));
 const first=candidates.find(c=>requiredSourceUrl&&c.sourceUrl===requiredSourceUrl)||candidates[0];
 const second=candidates.find(c=>c!==first&&c.sourceUrl!==first?.sourceUrl)||candidates.find(c=>c!==first);
 const claims=[first,second].filter(Boolean);
 if(!claims.length)throw Error('Bản tin cần dữ kiện bối cảnh khác ngoài biến động giá.');
 const rawHead=String(raw.headline||'').trim();
 const keepHead=rawHead.length>=12&&rawHead.length<=150&&!goldMovement(rawHead)&&!/\d/.test(rawHead);
 return {...raw,headline:keepHead?rawHead:'Giá vàng và các dữ kiện thị trường cần theo dõi',claims:[reference.claim,...claims]};
}
const PHOTO_SOURCE_RE=/^https:\/\/(?:commons\.wikimedia\.org\/wiki\/File:|(?:www\.)?flickr\.com\/photos\/|(?:www\.)?rawpixel\.com\/image\/|wordpress\.org\/photos\/photo\/|stocksnap\.io\/photo\/)[^\s]+$/;
export function validateNewsVisualResult(media,write,editionAt){
 if(!media||media.version!==1||media.fixture!==false||media.preview!==false||media.editionAt!==editionAt||!Array.isArray(media.segments)||media.segments.length<2||media.segments.length>10||media.segments.map(s=>s.text).join(' ')!==write.script)throw Error('Hồ sơ hình tin không khớp bản viết đã duyệt.');
 for(const s of media.segments){
  if(s.price&&(!write.priceVisual||JSON.stringify(s.price)!==JSON.stringify(write.priceVisual.price)||s.text!==write.claims[write.priceVisual.claimIndex].fact))throw Error('Biểu đồ không khớp dữ kiện giá đã duyệt.');
  if(s.photo){const p=s.photo;if(s.price||s.topic!==p.topic||!PHOTO_SOURCE_RE.test(p.sourceUrl)||!/^https:\/\/creativecommons\.org\/(?:licenses\/by|publicdomain\/(?:zero|mark))\/[1-4]\.[05]\/$/.test(p.license?.url)||!/^[a-f0-9]{64}$/.test(p.hash)||typeof p.creator!=='string'||!p.creator||p.creator.length>100||!['jpg','png'].includes(p.ext))throw Error('Ảnh minh họa thiếu tác giả, giấy phép hoặc hash.');}
 }
 return true;
}
