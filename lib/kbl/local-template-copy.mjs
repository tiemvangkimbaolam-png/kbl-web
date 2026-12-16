import {productImageCount,productBatchLabel} from './product-batch.mjs';
const money=n=>new Intl.NumberFormat('vi-VN').format(n)+' đồng';
const weightStr=w=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(w)+' chỉ';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
function vnClockParts(at){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(at));
 const get=k=>parts.find(x=>x.type===k)?.value||'';
 const hour=Number(get('hour')),day=Number(get('day')),month=Number(get('month'));
 const session=hour<12?'sáng':hour<17?'chiều':'tối';
 return {hour,day,month,session,hhmm:`${get('hour')}:${get('minute')}`,dayMonth:`${day} tháng ${month}`};
}
export function localTemplateCopy(story,research){
 if(!['gold','product'].includes(story?.kind)||!Number.isFinite(story.editionAt))throw Error('Không có hồ sơ mẫu local hợp lệ.');
 const time=new Date(story.editionAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
 const vn=vnClockParts(story.editionAt);
 let headline,summary,script;
 if(story.kind==='gold'){
  const s=story.priceSnapshot,rows=s?.rows;
  if(research?.evidenceKind!==(s?.snapshotKind==='cloud-shop'?'cloud-price-snapshot':'pos-price-snapshot')||JSON.stringify(research.priceSnapshot)!==JSON.stringify(s)||!Array.isArray(rows)||!rows.length||new Set(rows.map(r=>r.code)).size!==rows.length||rows.some(r=>!['9999','980','750','610','585','416'].includes(r.code)||!r.label||r.unit!=='đồng/chỉ'||!positive(r.buy)||!positive(r.sell)||r.sell<r.buy))throw Error('Bản giá local không khớp bằng chứng nguồn đã chốt.');
  const selected=['9999','980','610'].map(code=>rows.find(r=>r.code===code));if(selected.some(r=>!r))throw Error('Chưa đủ ba loại vàng của mẫu đã chọn.');
  headline='Bảng giá vàng Kim Bảo Lâm · '+time;
  summary=selected.map(r=>r.label+': mua vào '+money(r.buy)+', bán ra '+money(r.sell)+' mỗi chỉ.').join('\n');
  // Rotating 2-second spoken hooks while preserving exact gold-focus.cjs anchors (999.9, 980, 610, mua/bán, closing "Giá").
  const hooks=[
   `Giá vàng ${vn.session} ${vn.dayMonth} chốt lúc ${vn.hhmm} bao nhiêu? Tính theo một chỉ tại Kim Bảo Lâm. `,
   `Vàng ${vn.session} ${vn.dayMonth} lúc ${vn.hhmm} lên hay xuống? Anh chị xem nhanh bảng giá từng chỉ nhé. `,
   `Cập nhật nhanh giá vàng ${vn.session} ${vn.dayMonth} lúc ${vn.hhmm}, đơn vị đồng trên một chỉ. `
  ];
  const opener=hooks[(vn.day+vn.hour)%hooks.length];
  script=opener+summary.replace(/\n/g,' ')+' Giá chốt tại Tiệm Vàng Kim Bảo Lâm, anh chị lưu lại theo dõi hoặc ghé tiệm xác nhận trước khi giao dịch nhé.';
 }else{
  const products=story.productSnapshots,count=productImageCount(story);
  if(research?.evidenceKind!=='pos-product-snapshot'||!Array.isArray(products)||products.length!==count||new Set(products.map(p=>p.sku)).size!==count||new Set(products.map(p=>p.imageIds?.[0])).size!==count||products.some(p=>!p.sku||!p.name||!p.purity||!positive(p.price)||!positive(p.weight)||p.imageIds?.length!==1||!research.items?.some(i=>i.excerpt===JSON.stringify(p))))throw Error('Bộ sản phẩm local không khớp SKU/ảnh đã chốt.');
  headline=productBatchLabel(count)+' trang sức tại Kim Bảo Lâm · '+time;
  summary=products.map(p=>p.name+' · '+p.sku+' · Vàng '+p.purity+' · '+weightStr(p.weight)+' · Giá tham khảo '+money(p.price)+'.').join('\n');
  if(count===1){
   const p=products[0];
   script=`Mẫu ${p.name} vàng ${p.purity} nặng ${weightStr(p.weight)} này nhìn sáng tay lắm luôn anh chị ơi! Mã ${p.sku}, giá tham khảo ${money(p.price)} chốt lúc ${vn.hhmm} tại Tiệm Vàng Kim Bảo Lâm. Ảnh thật chụp trực tiếp tại tủ, hỗ trợ đổi bù minh bạch, anh chị nhắn tiệm giữ mẫu liền nhé.`;
  }else{
   const list=products.map(p=>`${p.name} mã ${p.sku}, vàng ${p.purity}, nặng ${weightStr(p.weight)}, giá tham khảo ${money(p.price)}.`).join(' ');
   script=`Hôm nay Tiệm Vàng Kim Bảo Lâm lên sóng ${productBatchLabel(count).toLowerCase()} trang sức thật chụp tại tủ lúc ${vn.hhmm}! ${list} Hỗ trợ đổi bù minh bạch, anh chị nhắn tiệm xác nhận giữ mẫu nhé.`;
  }
 }
 return {headline:headline.slice(0,180),summary,script,sourceUrls:research.items.map(i=>i.url)};
}
