import {frozenNewsCaption} from './news-public.mjs';
export const POST_HOURS=[8,13,19];
export const productsOf=s=>s?.productSnapshots||(s?.productSnapshot?[s.productSnapshot]:[]);
export function captionFor(story,write,platform){
 const isTikTok=platform==='tiktok';
 const tags=[
  'KimBaoLam',
  'TiemVangKimBaoLam',
  ...(platform==='youtube'?['Shorts']:[]),
  ...(story.kind==='product'
   ?['TrangSucVang','TanDongHiep',...productsOf(story).map(p=>'Vang'+String(p.purity).replace(/[^0-9]/g,''))]
   :story.kind==='gold'
    ?['GiaVangHomNay','TanDongHiep','Vang9999','Vang980','Vang610']
    :story.kind==='guide'
     ?['CamNangVang','MeoMuaVang','TuoiVang','TanDongHiep']
     :story.kind==='outlook'
      ?['NhanDinhVang','DuBaoGiaVang','GiaVangHomNay']
      :['TinVang','ThiTruongVang','GiaVangHomNay'])
 ];
 const tagCap=platform==='youtube'?6:5;
 const hash=[...new Set(tags)].slice(0,tagCap).map(t=>'#'+t).join(' ');
 const links=story.kind==='product'
  ?'https://tiemvangkimbaolam.id.vn/g/'+story.id+'?utm_source='+platform
  :'https://tiemvangkimbaolam.id.vn/'+(story.kind==='gold'?'bang-gia':'tin-tuc/'+story.id)+'?utm_source='+platform;
 // TikTok does not hyperlink URLs in captions and down-ranks off-platform URL spam.
 const linkLine=isTikTok
  ?'Xem bảng giá & mẫu thật tại link đầu trang · 59/1 Nguyễn Thị Tươi, Tân Đông Hiệp.'
  :links;
 const disclaimer=story.kind==='product'||story.kind==='gold'
  ?'Giá tại thời điểm tạo nội dung; xác nhận lại tại tiệm.'
  :story.kind==='guide'
   ?'Kiến thức ngành vàng tham khảo từ Tiệm Vàng Kim Bảo Lâm.'
   :story.kind==='outlook'
    ?'Nhận định tham khảo tại thời điểm tạo nội dung, không phải khuyến nghị đầu tư; giá có thể thay đổi.'
    :story.newsPolicy==='api-local-news-v1'
     ?'Đồ họa local; tin tham khảo, nguồn và thời điểm trong bài.'
     :'Ảnh minh họa AI; thông tin tham khảo, xem nguồn trong bài.';
 const limit=story.preparationPolicy==='all-platforms-v1'&&platform==='telegram'?1024
  :story.preparationPolicy==='all-platforms-v1'&&platform==='tiktok'?2200
  :platform==='threads'?500
  :platform==='instagram'?2200
  :platform==='youtube'?4900:5000;
 const tail='\n\n'+disclaimer+'\n'+linkLine+'\n'+hash;
 const main=story.kind==='gold'
  ?('Cập nhật bảng giá vàng '+new Date(story.editionAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+' (đồng/chỉ)\n'+(story.priceSnapshot?.rows||[]).filter(r=>['9999','980','610'].includes(r.code)).map(r=>r.label+': Mua '+new Intl.NumberFormat('vi-VN').format(r.buy)+' · Bán '+new Intl.NumberFormat('vi-VN').format(r.sell)).join('\n'))
  :story.kind==='product'
   ?(productsOf(story).map(p=>String(p.name).slice(0,30)+' ('+p.sku+')').join('; ')+'\n'+String(write.summary||''))
   :story.kind==='guide'
    ?(String(write.headline||story.title)+'\n'+String(write.summary||''))
    :String(write.summary||write.headline||story.title);
 return story.newsMediaVersion===1?frozenNewsCaption(story,write,limit,linkLine,hash,isTikTok):main.slice(0,Math.max(0,limit-tail.length))+tail;
}
