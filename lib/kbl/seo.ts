import type {Metadata} from 'next';
import {displayGoldPrices} from './display-prices.mjs';

export const BASE='https://tiemvangkimbaolam.id.vn';
export const SHOP_OFFICIAL_NAME='Tiệm Vàng Kim Bảo Lâm';
export const SHOP_LEGAL_NAME='CÔNG TY TNHH VÀNG BẠC ĐÁ QUÝ KIM BẢO LÂM';
export const SHOP_TAX_ID='3703496362';
export const SHOP_CANONICAL_ADDRESS='59/1 Nguyễn Thị Tươi, Phường Tân Đông Hiệp, Tp. Hồ Chí Minh';
export const SHOP_LOCATION_ALIASES='Khu phố Tân Hiệp, Dĩ An (Bình Dương cũ), gần ngã tư Chiêu Liêu';
export const SHOP_PHONE_DISPLAY='0899 979 797';
export const SHOP_PHONE_E164='+84899979797';
export const SHOP_HOURS_DISPLAY='07:00 – 21:00 (Tất cả các ngày trong tuần)';
export const SHOP_GEO={latitude:10.9254,longitude:106.7745};
export const SHOP_SOCIAL_LINKS={
  maps:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Tiệm Vàng Kim Bảo Lâm '+SHOP_CANONICAL_ADDRESS),
  review:'https://g.page/r/CUd6U2C4KUdIEBM/review',
  facebook:'https://www.facebook.com/lam1881997/',
  tiktok:'https://www.tiktok.com/@tiemvangkimbaolam',
  zalo:'https://zalo.me/0985325806'
} as const;

export const CATEGORIES=[['tat-ca','Sản phẩm đang trưng bày','all'],['nhan','Nhẫn','ring'],['nhan-nam','Nhẫn nam','ring-men'],['nhan-nu','Nhẫn nữ','ring-women'],['nhan-cap','Nhẫn cặp','ring-couple'],['day-chuyen','Dây chuyền','necklace'],['day-co-mat','Dây có mặt','necklace-pendant'],['day-le','Dây lẻ','necklace-plain'],['mat-day','Mặt dây','pendant'],['bong-tai','Bông tai','earring'],['lac-tay','Lắc tay','bracelet'],['vong','Vòng','bangle'],['vong-em-be','Vòng em bé','bangle-baby'],['vong-nguoi-lon','Vòng người lớn','bangle-adult'],['vang-9999-980','Trang sức vàng 999.9 / 980','gold-group']] as const;

export const CORE_GOLD_KEYWORDS=[
  'tiệm vàng kim bảo lâm',
  'tiệm vàng dĩ an',
  'tiệm vàng uy tín dĩ an',
  'tiệm vàng tân đông hiệp',
  'tiệm vàng nguyễn thị tươi',
  'tiệm vàng khu phố tân hiệp',
  'tiệm vàng gần ngã tư chiêu liêu',
  'tiệm vàng gần đây',
  'giá vàng hôm nay',
  'giá vàng 9999 hôm nay',
  'giá vàng 610 hôm nay bao nhiêu 1 chỉ',
  'giá vàng 980 hôm nay',
  'bảng giá vàng tây 18k 750 610',
  'nhẫn trơn 1 phân',
  'nhẫn trơn 2 phân',
  'nhẫn trơn 3 phân',
  'nhẫn trơn 5 phân',
  'nhẫn vàng nửa chỉ',
  'nhẫn trơn 1 chỉ',
  'nhẫn trơn 2 chỉ',
  'nhẫn trơn 5 chỉ',
  'nhẫn tròn trơn 9999',
  'làm nhẫn trơn theo số chỉ yêu cầu',
  'đặt đánh nhẫn vàng theo yêu cầu',
  'mua vàng tích góp 1 phân 2 phân',
  'hạt đậu vàng 9999 tích sản',
  'vàng vía thần tài',
  'nhẫn kim tiền vàng 610',
  'nhẫn kim tiền 2 phân 3 phân 5 phân',
  'bộ vòng ximen 7 chiếc vàng 610',
  'vòng ximen khóa bấm',
  'kiềng cưới vàng 980 24k',
  'bộ trang sức cưới 5 chỉ 1 cây',
  'lắc cưới long phụng',
  'nhẫn cưới đẹp dĩ an',
  'nhẫn cưới khắc tên theo yêu cầu',
  'dây chuyền khoen lật vàng 610',
  'dây chuyền chữ công',
  'dây chuyền đuôi phụng',
  'lắc tay bi vàng 610',
  'bông tai nụ đính đá',
  'nhẫn nam bản to vàng 610',
  'nhẫn lông voi phong thủy',
  'mặt dây phật bản mệnh tỳ hưu',
  'vòng vàng em bé đầy tháng thôi nôi',
  'gia công trang sức vàng theo mẫu',
  'hàn dây chuyền vàng đứt lấy liền',
  'đánh bóng xi mới vàng tây',
  'nới ni thu ni nhẫn lấy ngay',
  'thu đổi vàng cũ minh bạch giá tốt',
  'cầm đồ vàng uy tín dĩ an'
];

export const CATEGORY_SEO:Record<string,{title:string;desc:string;intro:string;keywords:string[]}>={
  'tat-ca':{
    title:'Bộ sưu tập Trang sức Vàng 999.9, 980, 610 Mẫu Mới | Tiệm Vàng Kim Bảo Lâm Dĩ An',
    desc:'Khám phá bộ sưu tập nhẫn kim tiền, dây chuyền, bông tai, lắc tay, vòng ximen vàng 610 và trang sức cưới 999.9, 980 ảnh thật 100% tại Tiệm Vàng Kim Bảo Lâm (Tân Đông Hiệp – Dĩ An).',
    intro:'Tổng hợp toàn bộ mẫu trang sức vàng 999.9 (24K), vàng nữ trang 980 và vàng Tây 610 đang trưng bày thực tế tại quầy, niêm yết minh bạch trọng lượng vàng ròng và tiền công theo chuẩn TCCS 01:2026/KBL.',
    keywords:['mẫu trang sức vàng đẹp','trang sức vàng 610','nữ trang vàng 9999','tiệm vàng dĩ an','tiệm vàng tân đông hiệp']
  },
  'nhan':{
    title:'Nhẫn Vàng 610, 980, 999.9 · Nhẫn Trơn 1 Phân – 5 Chỉ & Nhẫn Kim Tiền | Kim Bảo Lâm',
    desc:'Đầy đủ nhẫn tròn trơn 1 phân, 2 phân, 3 phân, 5 phân (nửa chỉ), 1 chỉ, 2 chỉ, nhận làm nhẫn trơn theo số chỉ yêu cầu, nhẫn kim tiền tài lộc & nhẫn đính đá tại Tiệm Vàng Kim Bảo Lâm Dĩ An.',
    intro:'Đầy đủ từ nhẫn tròn trơn tích sản 1 phân, 2 phân, 3 phân, 5 phân, 1 chỉ (nhận chế tác riêng theo đúng số phân – số chỉ khách yêu cầu) đến nhẫn kim tiền tài lộc, nhẫn khoen lật và nhẫn kiểu đính đá sang trọng.',
    keywords:['nhẫn trơn 1 phân','nhẫn trơn 2 phân','nhẫn trơn 3 phân','nhẫn trơn 5 phân','nhẫn trơn 1 chỉ','làm nhẫn trơn theo số chỉ yêu cầu','nhẫn kim tiền vàng 610']
  },
  'nhan-nam':{
    title:'Nhẫn Nam Vàng 610 Bản To, Nhẫn Nam Đính Đá & Phong Thủy | Kim Bảo Lâm',
    desc:'Bộ sưu tập nhẫn nam vàng Tây 610 lịch lãm, nhẫn nam đính đá chủ, nhẫn lông voi và nhẫn nam chữ Lộc chuẩn tuổi vàng tại Tiệm Vàng Kim Bảo Lâm.',
    intro:'Thiết kế nhẫn nam form dáng cứng cáp, sắc nét từ vàng Tây 610 giúp tôn vẻ lịch lãm, sang trọng và bền dáng khi đeo hằng ngày.',
    keywords:['nhẫn nam vàng 610','nhẫn nam đính đá','nhẫn nam bản to','nhẫn lông voi vàng','nhẫn nam đẹp dĩ an']
  },
  'nhan-nu':{
    title:'Nhẫn Nữ Vàng 610 Mẫu Mới · Nhẫn Kim Tiền, Nhẫn Đính Đá Đẹp | Kim Bảo Lâm',
    desc:'Xem ngay các mẫu nhẫn nữ vàng 610 tinh xảo: nhẫn kim tiền, nhẫn hoa đá CZ, nhẫn hồ ly và nhẫn mảnh thời trang giá minh bạch tại Kim Bảo Lâm.',
    intro:'Đa dạng kiểu nhẫn nữ thanh lịch từ nhẫn kim tiền may mắn, nhẫn đính đá lấp lánh đến nhẫn trơn hiện đại, dễ phối trang phục công sở và dự tiệc.',
    keywords:['nhẫn nữ vàng 610','nhẫn kim tiền nữ','nhẫn nữ đính đá đẹp','nhẫn vàng tây nữ','nhẫn hồ ly vàng 610']
  },
  'nhan-cap':{
    title:'Nhẫn Cưới & Nhẫn Cặp Vàng 610, 18K Đẹp Tại Dĩ An – Tân Đông Hiệp | Kim Bảo Lâm',
    desc:'Mẫu nhẫn cưới, nhẫn cặp đính hôn vàng Tây 610 bền đẹp, ít móp méo, hỗ trợ đo ni chuẩn và bảo hành làm sáng tại Tiệm Vàng Kim Bảo Lâm.',
    intro:'Các thiết kế nhẫn đôi, nhẫn cưới hài hòa giữa nét truyền thống và hiện đại, cứng cáp bền màu để đồng hành lâu dài cùng các cặp đôi.',
    keywords:['nhẫn cưới đẹp dĩ an','nhẫn cưới vàng 610','nhẫn cặp vàng tây','nhẫn đính hôn','tiệm vàng bán nhẫn cưới uy tín']
  },
  'day-chuyen':{
    title:'Dây Chuyền Vàng 610, 980 Nam Nữ · Dây Khoen Lật, Dây Chữ Công | Kim Bảo Lâm',
    desc:'Mẫu dây chuyền vàng Tây 610, dây chuyền khoen lật, dây chữ công, dây chuyền mì và dây chuyền liền mặt sáng bóng tại Tiệm Vàng Kim Bảo Lâm.',
    intro:'Dây chuyền nam nữ chế tác tỉ mỉ với khóa gài chắc chắn, đa dạng kiểu mắt xích khoen lật, chữ công, dây xoắn và dây mảnh thời trang.',
    keywords:['dây chuyền vàng 610','dây chuyền khoen lật','dây chuyền nữ vàng tây','dây chuyền nam vàng 610','giá dây chuyền vàng 610']
  },
  'day-co-mat':{
    title:'Dây Chuyền Có Mặt Vàng 610 Tinh Xảo · Quà Tặng Sang Trọng | Kim Bảo Lâm',
    desc:'Bộ dây chuyền kèm mặt vàng Tây 610 đồng bộ: mặt đính đá, mặt cỏ 4 lá, mặt hoa tuyết và mặt phong thủy tại Tiệm Vàng Kim Bảo Lâm.',
    intro:'Sự kết hợp cân đối sẵn giữa dây mảnh sáng ánh kim và mặt dây tinh tế, phù hợp đeo hằng ngày hoặc làm quà tặng ý nghĩa.',
    keywords:['dây chuyền liền mặt vàng 610','dây chuyền có mặt đẹp','dây chuyền cỏ 4 lá vàng','bộ dây mặt vàng tây']
  },
  'day-le':{
    title:'Dây Chuyền Lẻ Vàng 610 Đủ Cỡ Dài & Trọng Lượng | Tiệm Vàng Kim Bảo Lâm',
    desc:'Chọn dây chuyền lẻ vàng 610 đặc và rỗng nhiều kiểu khoen bền chắc, dễ dàng phối cùng mặt Phật, Tỳ Hưu hoặc mặt đá sẵn có.',
    intro:'Các mẫu dây chuyền trơn rời đủ trọng lượng và chiều dài, thuận tiện để khách thay dây mới hoặc phối cùng mặt dây yêu thích.',
    keywords:['dây chuyền vàng 610 không mặt','dây chuyền đặc vàng 610','dây chuyền thay mặt','mua dây chuyền vàng dĩ an']
  },
  'mat-day':{
    title:'Mặt Dây Chuyền Vàng 610 · Mặt Phật, Tỳ Hưu & Mặt Đá Đẹp | Kim Bảo Lâm',
    desc:'Mẫu mặt dây chuyền vàng 610 chạm khắc sắc nét: mặt Phật Bản Mệnh, Quan Âm, Tỳ Hưu, đồng điếu và mặt đính đá thời trang.',
    intro:'Mặt dây chuyền kim hoàn hoàn thiện sắc sảo, niêm yết rõ khối lượng vàng ròng đã trừ đá theo đúng chuẩn minh bạch của tiệm.',
    keywords:['mặt dây chuyền vàng 610','mặt phật bọc vàng','mặt tỳ hưu vàng','mặt dây chuyền nữ đính đá']
  },
  'bong-tai':{
    title:'Bông Tai Vàng 610 Đẹp · Bông Tai Nụ, Khoen Tròn & Dáng Dài | Kim Bảo Lâm',
    desc:'Khám phá bông tai vàng Tây 610 mẫu mới: bông tai nụ đính đá sáng, bông tai khoen bấm chắc chắn và bông tai dự tiệc tại Kim Bảo Lâm.',
    intro:'Thiết kế bông tai nhẹ nhàng, chốt khóa êm chắc, tôn đường nét khuôn mặt và giữ độ sáng bóng lâu dài.',
    keywords:['bông tai vàng 610','khuyên tai vàng tây','bông tai nụ đính đá','bông tai khoen tròn vàng 610']
  },
  'lac-tay':{
    title:'Lắc Tay Vàng 610 Nam Nữ · Lắc Tay Bi, Lắc Kim Tiền Mẫu Mới | Kim Bảo Lâm',
    desc:'Tuyển tập lắc tay vàng Tây 610 thời trang: lắc tay bi, lắc kim tiền tài lộc, lắc đính đá nữ và lắc bản nam mạnh mẽ tại Kim Bảo Lâm.',
    intro:'Các mẫu lắc tay mềm mại ôm cổ tay hoặc bản xích cá tính, khóa hộp an toàn, phù hợp cả đeo thường ngày lẫn làm quà tặng.',
    keywords:['lắc tay vàng 610','lắc tay nữ vàng tây','lắc tay kim tiền','lắc tay nam vàng 610','lắc bi vàng 610']
  },
  'vong':{
    title:'Vòng Tay Vàng 610, Bộ Vòng Ximen 7 Chiếc & Kiềng Tay | Kim Bảo Lâm',
    desc:'Mẫu vòng tay vàng 610, bộ vòng ximen 7 chiếc truyền thống, vòng bản cứng chạm máy và vòng cưới 980 tại Tiệm Vàng Kim Bảo Lâm.',
    intro:'Đầy đủ dòng vòng ximen nhiều chiếc, vòng tay bản liền khóa bấm thông minh và vòng vàng cao tuổi sang trọng.',
    keywords:['vòng ximen vàng 610','bộ ximen 7 chiếc','vòng tay vàng 610','vòng bản vàng tây']
  },
  'vong-em-be':{
    title:'Vòng Vàng Em Bé Đầy Tháng, Thôi Nôi Chuẩn Tuổi An Toàn | Kim Bảo Lâm',
    desc:'Mẫu vòng tay, lắc chân vàng cho bé dịp đầy tháng, thôi nôi bo tròn nhẵn mịn, an toàn cho làn da trẻ nhỏ tại Tiệm Vàng Kim Bảo Lâm.',
    intro:'Thiết kế bo trơn mịn màng không góc cạnh, có thể tăng chỉnh kích cỡ linh hoạt, là món quà chúc phúc đầy tháng – thôi nôi ý nghĩa.',
    keywords:['vòng vàng em bé đầy tháng','lắc vàng thôi nôi cho bé','quà đầy tháng vàng','vòng tay trẻ em vàng']
  },
  'vong-nguoi-lon':{
    title:'Vòng Tay Vàng Người Lớn · Vòng Ximen & Vòng Bản Sang Trọng | Kim Bảo Lâm',
    desc:'Chọn vòng tay vàng 610, vòng ximen và vòng cẩm thạch bọc vàng sang trọng làm quà biếu mẹ, quà tặng người thân tại Kim Bảo Lâm.',
    intro:'Kiểu dáng quý phái, chạm khắc tinh tế với đầy đủ ni tay thông dụng để khách dễ dàng chọn vừa vặn.',
    keywords:['vòng vàng nữ trung niên','vòng ximen đẹp','vòng tay vàng quà tặng mẹ','vòng vàng 610 đẹp']
  },
  'vang-9999-980':{
    title:'Nhẫn Trơn 999.9 (1 Phân, 2 Phân, 3 Phân, 5 Phân, 1 Chỉ) & Vàng Cưới 980 | Kim Bảo Lâm',
    desc:'Chuyên nhẫn tròn trơn 999.9 (24K) đủ cỡ 1 phân, 2 phân, 3 phân, 5 phân, 1 chỉ, 2 chỉ, 5 chỉ, nhận đánh nhẫn trơn theo số chỉ yêu cầu, cùng kiềng cưới & bộ vàng cưới 980 tại Dĩ An – Tân Đông Hiệp.',
    intro:'Chuyên dòng vàng tích sản và hồi môn chuẩn tuổi 999.9 & 980: sẵn có nhẫn trơn từ 1 phân, 2 phân, 3 phân, 5 phân đến 1 chỉ, 2 chỉ, 5 chỉ; đặc biệt nhận đặt làm nhẫn trơn theo đúng trọng lượng riêng khách yêu cầu cùng trọn bộ kiềng, dây, lắc cưới truyền thống.',
    keywords:['nhẫn trơn 1 phân','nhẫn trơn 2 phân','nhẫn trơn 3 phân','nhẫn trơn 5 phân','nhẫn trơn 1 chỉ','làm nhẫn trơn theo số chỉ yêu cầu','nhẫn tròn trơn 9999','kiềng cưới vàng 980']
  }
};

export function pageSEO(title:string,description:string,path:string,image='/kbl-og-banner.jpg',extraKeywords:string[]=[]):Metadata{
  const imgUrl=image.startsWith('http')?image:BASE+image;
  const keywords=[...new Set([...extraKeywords,...CORE_GOLD_KEYWORDS])];
  return {
    title,
    description,
    keywords,
    alternates:{canonical:BASE+path},
    openGraph:{type:'website',locale:'vi_VN',siteName:SHOP_OFFICIAL_NAME,title,description,url:BASE+path,images:[{url:imgUrl,width:1200,height:630,alt:title}]},
    twitter:{card:'summary_large_image',title,description,images:[imgUrl]}
  };
}

export const productURL=(p:any)=>'/vi/san-pham/'+encodeURIComponent(p.sku);
export const jsonLD=(v:any)=>JSON.stringify(v).replace(/</g,'\\u003c');

const EPHEMERAL_ARTICLE_RE=/^(?:bảng giá vàng kim bảo lâm|một mẫu trang sức tại kim bảo lâm)\s*[·•\-–|:]/i;

export function isEphemeralAutoArticle(article:any):boolean{
  const headline=String(article?.headline||'').trim();
  return EPHEMERAL_ARTICLE_RE.test(headline);
}

export function productSEODescription(p:any,netWeightChi?:number|null):string{
  const raw=typeof p?.description==='string'?p.description.replace(/\s+/g,' ').trim():'';
  const name=String(p?.name||'Trang sức vàng').trim();
  if(raw.length>=50&&raw.toLowerCase()!==name.toLowerCase()){
    return raw.slice(0,170);
  }
  const parts:string[]=[name];
  if(p?.purity)parts.push('vàng '+String(p.purity).replace(/9999/g,'999.9'));
  if(typeof netWeightChi==='number'&&Number.isFinite(netWeightChi)&&netWeightChi>0){
    parts.push('trọng lượng vàng ròng '+new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(netWeightChi)+' chỉ');
  }
  if(p?.sku)parts.push('mã '+p.sku);
  return (parts.join(', ')+' tại Tiệm Vàng Kim Bảo Lâm (Tân Đông Hiệp – Dĩ An). Ảnh thật từ quầy, xác nhận giá và tồn kho trực tiếp trước giao dịch.').slice(0,175);
}

export function storeLD(company:any={}){
  const rawName=typeof company?.name==='string'&&company.name.trim()?company.name.trim():SHOP_OFFICIAL_NAME;
  return {
    '@context':'https://schema.org',
    '@type':'JewelryStore',
    '@id':BASE+'/#tiem',
    name:rawName,
    description:`${SHOP_OFFICIAL_NAME} (${SHOP_LEGAL_NAME}, MST ${SHOP_TAX_ID}) tại ${SHOP_CANONICAL_ADDRESS} (${SHOP_LOCATION_ALIASES}). Công bố bảng giá vàng 999.9, 980, 610 trực tuyến cập nhật hằng ngày từ hệ thống POS cửa hàng, chuyên nhẫn trơn tích sản, trang sức cưới, vàng Tây 610, gia công sửa chữa lấy liền và cầm đồ niêm phong QR.`,
    alternateName:['Kim Bảo Lâm','Tiệm vàng Nguyễn Thị Tươi','Tiệm vàng Tân Đông Hiệp','Tiệm vàng Dĩ An','Tiệm vàng Bình Dương','Tiệm vàng ngã tư Chiêu Liêu','Tiệm vàng khu phố Tân Hiệp'],
    areaServed:['Phường Tân Đông Hiệp','Khu phố Tân Hiệp','Ngã tư Chiêu Liêu','Dĩ An','Bình Dương','Đông Hòa','Tân Bình','An Phú','Thuận An','Thủ Đức','TP. Hồ Chí Minh'],
    knowsAbout:[
      'Giá vàng 999.9 (24K) hôm nay',
      'Giá vàng 980 và vàng Tây 610',
      'Nhẫn tròn trơn 1 phân, 2 phân, 3 phân, 5 phân, 1 chỉ, 2 chỉ, 5 chỉ',
      'Làm nhẫn trơn theo số phân – số chỉ yêu cầu riêng',
      'Trang sức cưới, kiềng cưới 24K, bộ vàng cưới 5 chỉ – 1 cây & nhẫn cưới khắc tên',
      'Nhẫn kim tiền tài lộc, bộ vòng ximen 7 chiếc, dây chuyền khoen lật & chữ công vàng 610',
      'Vòng vàng em bé đầy tháng, thôi nôi & quà vàng vía Thần Tài',
      'Gia công trang sức theo mẫu, nới thu ni nhẫn, hàn dây đứt & đánh bóng xi mới lấy liền',
      'Thu đổi trang sức vàng minh bạch & Cầm đồ vàng niêm phong QR'
    ],
    hasOfferCatalog:{
      '@type':'OfferCatalog',
      name:'Danh mục Vàng Tích Sản, Trang Sức & Dịch Vụ Kim Hoàn Kim Bảo Lâm',
      itemListElement:[
        {'@type':'OfferCatalog',name:'Nhẫn tròn trơn 999.9 tích sản (1 phân, 2 phân, 3 phân, 5 phân, 1 chỉ, 2 chỉ, 5 chỉ & đặt đánh theo số chỉ yêu cầu)'},
        {'@type':'OfferCatalog',name:'Bộ trang sức cưới vàng 980 / 999.9 (kiềng cổ cô dâu, lắc long phụng, bông tai cưới, nhẫn cưới đôi)'},
        {'@type':'OfferCatalog',name:'Trang sức vàng Tây 610 thời trang (nhẫn kim tiền, vòng ximen 7 chiếc khóa bấm, dây khoen lật, dây chữ công, bông tai nụ, mặt Phật – Tỳ Hưu)'},
        {'@type':'OfferCatalog',name:'Quà tặng vàng em bé đầy tháng – thôi nôi, hạt đậu vàng & vật phẩm phong thủy vía Thần Tài'},
        {'@type':'OfferCatalog',name:'Dịch vụ chế tác theo yêu cầu, chỉnh ni nhẫn, hàn sửa dây đứt, đính đá, đánh bóng làm mới & thu đổi nâng cấp mẫu'}
      ]
    },
    legalName:SHOP_LEGAL_NAME,
    taxID:SHOP_TAX_ID,
    url:BASE+'/',
    logo:BASE+'/kbl-logo.png',
    image:BASE+'/kbl-og-banner.jpg',
    telephone:SHOP_PHONE_E164,
    email:'tiemvangkimbaolam@gmail.com',
    priceRange:'₫₫',
    address:{
      '@type':'PostalAddress',
      streetAddress:SHOP_CANONICAL_ADDRESS,
      addressLocality:'Phường Tân Đông Hiệp',
      addressRegion:'TP. Hồ Chí Minh',
      addressCountry:'VN'
    },
    geo:{
      '@type':'GeoCoordinates',
      latitude:SHOP_GEO.latitude,
      longitude:SHOP_GEO.longitude
    },
    hasMap:SHOP_SOCIAL_LINKS.maps,
    openingHours:'Mo-Su 07:00-21:00',
    openingHoursSpecification:[{
      '@type':'OpeningHoursSpecification',
      dayOfWeek:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
      opens:'07:00',
      closes:'21:00'
    }],
    sameAs:[
      SHOP_SOCIAL_LINKS.maps,
      SHOP_SOCIAL_LINKS.facebook,
      SHOP_SOCIAL_LINKS.tiktok,
      SHOP_SOCIAL_LINKS.zalo
    ]
  };
}

function fmtChi(v:any,unit:any){
  const n=Number(v);
  if(!Number.isFinite(n)||n<=0)return null;
  const perChi=unit==='đồng/lượng'?Math.round(n/10):Math.round(n);
  return new Intl.NumberFormat('vi-VN').format(perChi);
}

function fmtStamp(ts:any){
  const n=Number(ts);
  if(!Number.isFinite(n)||n<=0)return null;
  return new Date(n).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'});
}

export type GeoFaqItem={id:string;question:string;answer:string;linkHref?:string;linkLabel?:string};

export function buildGeoFaqs(rawPrices:any[]=[]):GeoFaqItem[]{
  const rows=displayGoldPrices(rawPrices||[]);
  const stamp=rows[0]?.capturedAt?fmtStamp(rows[0].capturedAt):null;
  const quoteSummary=rows.length
    ? rows.map((r:any)=>{
        const b=fmtChi(r.buy,r.unit),s=fmtChi(r.sell,r.unit);
        return b&&s?`${r.label}: mua vào ${b} đ/chỉ – bán ra ${s} đ/chỉ`:null;
      }).filter(Boolean).join('; ')
    : '';
  const q1Answer=quoteSummary
    ? `Tiệm Vàng Kim Bảo Lâm (${SHOP_CANONICAL_ADDRESS} — ${SHOP_LOCATION_ALIASES}) công bố bảng giá vàng trực tuyến hằng ngày trên website tiemvangkimbaolam.id.vn/bang-gia. Cập nhật${stamp?' lúc '+stamp:''}: ${quoteSummary} (đơn vị: đồng/chỉ, 1 chỉ = 3,75g). Giá có thể thay đổi theo thị trường và được xác nhận trực tiếp tại quầy trước giao dịch.`
    : `Tiệm Vàng Kim Bảo Lâm (${SHOP_CANONICAL_ADDRESS} — ${SHOP_LOCATION_ALIASES}) công bố trực tuyến hằng ngày bảng giá vàng 999.9 (24K), vàng 980 và vàng Tây 610 theo đơn vị đồng/chỉ (1 chỉ = 3,75g) tại website tiemvangkimbaolam.id.vn/bang-gia và xác nhận tại quầy khi giao dịch.`;

  return [
    {
      id:'gia-vang-tan-dong-hiep',
      question:'Giá vàng 999.9, 980, 610 hôm nay tại Dĩ An – Tân Đông Hiệp (Tiệm Vàng Kim Bảo Lâm) bao nhiêu?',
      answer:q1Answer,
      linkHref:'/bang-gia',
      linkLabel:'Xem bảng giá chi tiết ↗'
    },
    {
      id:'dia-chi-gio-mo-cua',
      question:'Tiệm Vàng Kim Bảo Lâm ở đâu tại khu vực Dĩ An – Tân Đông Hiệp, mở cửa mấy giờ?',
      answer:`Tiệm Vàng Kim Bảo Lâm tọa lạc tại ${SHOP_CANONICAL_ADDRESS} (${SHOP_LOCATION_ALIASES}; tuyến đường Nguyễn Thị Tươi sầm uất khu vực Tân Đông Hiệp – Dĩ An, thuận tiện di chuyển từ Ngã tư Chiêu Liêu, Tân Bình, Đông Hòa và Thủ Đức; điện thoại / Zalo: ${SHOP_PHONE_DISPLAY}). Cửa hàng mở cửa từ 07:00 đến 21:00 tất cả các ngày trong tuần, kể cả Thứ Bảy, Chủ Nhật và ngày lễ.`,
      linkHref:SHOP_SOCIAL_LINKS.maps,
      linkLabel:'Mở Google Maps chỉ đường ↗'
    },
    {
      id:'cach-tinh-gia-va-tien-cong',
      question:'Mua trang sức tại Kim Bảo Lâm tính giá và tiền công như thế nào?',
      answer:'Giá mỗi món trang sức được tính công khai theo công thức: Thành tiền = Trọng lượng vàng ròng (chỉ, sau khi trừ khối lượng đá) × Giá bán ra của tuổi vàng tại thời điểm giao dịch + Tiền công chế tác niêm yết trên tem (áp dụng tiêu chuẩn cơ sở TCCS 01:2026/KBL).',
      linkHref:'/chinh-sach-gia',
      linkLabel:'Xem chính sách giá ↗'
    },
    {
      id:'phi-cam-do-vang',
      question:'Lãi suất và chi phí cầm đồ vàng tại Tiệm Vàng Kim Bảo Lâm là bao nhiêu?',
      answer:'Lãi suất cầm đồ tại Tiệm Vàng Kim Bảo Lâm là 1,5% / 30 ngày (1,5%/tháng) và các chi phí khác (thẩm định, quản lý, bảo quản niêm phong tài sản theo thỏa thuận trên hợp đồng), tính minh bạch theo số ngày thực tế. Khách hàng có thể tự tra cứu thông tin phiếu cầm trực tuyến bằng mã QR bảo mật trên phiếu.',
      linkHref:'/tra-cuu',
      linkLabel:'Tra cứu phiếu cầm bằng QR ↗'
    },
    {
      id:'do-ni-nhan-va-cai-widget-iphone',
      question:'Làm sao đo ni nhẫn chuẩn và cài Widget giá vàng Kim Bảo Lâm trên iPhone & Android?',
      answer:'Để đo ni nhẫn tại nhà, bạn đo đường kính lọt lòng chiếc nhẫn đang đeo vừa bằng milimét (ví dụ 15,6 mm tương ứng Ni 9) hoặc quấn mảnh giấy quanh gốc ngón tay chia cho 3,14. Để đưa bảng giá vàng Kim Bảo Lâm ra màn hình chính miễn phí, mở trang Tiện ích Widget KBL: trên iPhone sao chép mã dán vào Scriptable; trên Android sao chép đường link bảng giá dán vào ứng dụng AnyWidget (miễn phí trên CH Play) hoặc thêm nhanh 1 chạm từ Chrome.',
      linkHref:'/tien-ich/widget-kbl/',
      linkLabel:'Cài Widget giá vàng iPhone & Android miễn phí ↗'
    },
    {
      id:'nhan-tron-1-phan-2-phan-theo-yeu-cau',
      question:'Kim Bảo Lâm có bán nhẫn trơn 1 phân, 2 phân, 3 phân, 5 phân, 1 chỉ và nhận làm theo số chỉ yêu cầu không?',
      answer:'Có đầy đủ. Tiệm Vàng Kim Bảo Lâm luôn có sẵn các dòng nhẫn tròn trơn 999.9 (24K) chia nhỏ linh hoạt từ 1 phân, 2 phân, 3 phân, 5 phân (nửa chỉ) đến 1 chỉ, 2 chỉ, 5 chỉ — cực kỳ vừa túi tiền để tích góp hằng tháng, mừng đầy tháng – thôi nôi hoặc mua lấy may ngày vía Thần Tài. Đặc biệt, tiệm nhận chế tác và đánh nhẫn trơn chuẩn tuổi theo đúng số phân, số chỉ và ni tay riêng mà quý khách yêu cầu.',
      linkHref:'/san-pham/vang-9999-980',
      linkLabel:'Xem dòng vàng 999.9 & 980 ↗'
    },
    {
      id:'vang-cuoi-ximen-gia-cong-sua-chua',
      question:'Tiệm có những mẫu vàng cưới, nhẫn kim tiền, vòng ximen nào và có nhận sửa chữa, đánh bóng trang sức lấy liền không?',
      answer:'Tại quầy luôn trưng bày đa dạng bộ vàng cưới hồi môn (kiềng cổ 24K/980, lắc long phụng, nhẫn cưới khắc tên), nhẫn kim tiền tài lộc, bộ vòng ximen 7 chiếc vàng 610 khóa bấm, dây chuyền khoen lật – chữ công – đuôi phụng, mặt Phật Bản Mệnh – Tỳ Hưu và vòng vàng em bé. Tiệm đồng thời nhận gia công theo mẫu riêng, nới/thu ni nhẫn, hàn dây chuyền đứt, gắn lại hột đá và đánh bóng xi mới trang sức nhanh gọn ngay tại cửa hàng.',
      linkHref:'/san-pham/tat-ca',
      linkLabel:'Khám phá bộ sưu tập trưng bày ↗'
    },
    {
      id:'thu-doi-vang-cu-doi-mau-moi',
      question:'Chính sách thu mua vàng cũ, đổi bù sang mẫu mới tại Tiệm Vàng Kim Bảo Lâm như thế nào?',
      answer:'Mọi giao dịch bán ra, mua lại và đổi bù nâng cấp mẫu mới tại Kim Bảo Lâm đều được cân điện tử chính xác từng phân – từng ly và tính tự động minh bạch trên hệ thống POS theo đúng quy định niêm yết tại quầy, xuất phiếu thu/chi rõ ràng kèm mã QR bảo hành để bảo vệ tối đa quyền lợi tích sản lâu dài của khách hàng.',
      linkHref:'/chinh-sach-bao-hanh-doi-tra',
      linkLabel:'Xem chính sách bảo hành & thu đổi ↗'
    }
  ];
}

export function faqLD(items:GeoFaqItem[]){
  return {
    '@context':'https://schema.org',
    '@type':'FAQPage',
    mainEntity:items.map(item=>({
      '@type':'Question',
      name:item.question,
      acceptedAnswer:{
        '@type':'Answer',
        text:item.answer
      }
    }))
  };
}
