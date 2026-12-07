import type {Metadata} from 'next';
import {displayGoldPrices} from './display-prices.mjs';

export const BASE='https://tiemvangkimbaolam.id.vn';
export const SHOP_OFFICIAL_NAME='Tiệm Vàng Kim Bảo Lâm';
export const SHOP_LEGAL_NAME='CÔNG TY TNHH VÀNG BẠC ĐÁ QUÝ KIM BẢO LÂM';
export const SHOP_TAX_ID='3703496362';
export const SHOP_CANONICAL_ADDRESS='59/1 Nguyễn Thị Tươi, Phường Tân Đông Hiệp, Tp. Hồ Chí Minh';
export const SHOP_PHONE_DISPLAY='0899 979 797';
export const SHOP_PHONE_E164='+84899979797';
export const SHOP_HOURS_DISPLAY='07:00 – 21:00 (Tất cả các ngày trong tuần)';
export const SHOP_GEO={latitude:10.9254,longitude:106.7745};
export const SHOP_SOCIAL_LINKS={
  maps:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Tiệm Vàng Kim Bảo Lâm '+SHOP_CANONICAL_ADDRESS),
  facebook:'https://www.facebook.com/lam1881997/',
  tiktok:'https://www.tiktok.com/@tiemvangkimbaolam',
  zalo:'https://zalo.me/0985325806'
} as const;

export const CATEGORIES=[['tat-ca','Sản phẩm đang trưng bày','all'],['nhan','Nhẫn','ring'],['nhan-nam','Nhẫn nam','ring-men'],['nhan-nu','Nhẫn nữ','ring-women'],['nhan-cap','Nhẫn cặp','ring-couple'],['day-chuyen','Dây chuyền','necklace'],['day-co-mat','Dây có mặt','necklace-pendant'],['day-le','Dây lẻ','necklace-plain'],['mat-day','Mặt dây','pendant'],['bong-tai','Bông tai','earring'],['lac-tay','Lắc tay','bracelet'],['vong','Vòng','bangle'],['vong-em-be','Vòng em bé','bangle-baby'],['vong-nguoi-lon','Vòng người lớn','bangle-adult'],['vang-9999-980','Trang sức vàng 999.9 / 980','gold-group']] as const;

export function pageSEO(title:string,description:string,path:string,image='/kbl-og-banner.jpg'):Metadata{
  const imgUrl=image.startsWith('http')?image:BASE+image;
  return {
    title,
    description,
    alternates:{canonical:BASE+path},
    openGraph:{type:'website',locale:'vi_VN',siteName:SHOP_OFFICIAL_NAME,title,description,url:BASE+path,images:[{url:imgUrl,width:1200,height:630,alt:title}]},
    twitter:{card:'summary_large_image',title,description,images:[imgUrl]}
  };
}

export const productURL=(p:any)=>'/vi/san-pham/'+encodeURIComponent(p.sku);
export const jsonLD=(v:any)=>JSON.stringify(v).replace(/</g,'\\u003c');

export function storeLD(company:any={}){
  const rawName=typeof company?.name==='string'&&company.name.trim()?company.name.trim():SHOP_OFFICIAL_NAME;
  return {
    '@context':'https://schema.org',
    '@type':'JewelryStore',
    '@id':BASE+'/#tiem',
    name:rawName,
    alternateName:['Kim Bảo Lâm','Tiệm vàng Nguyễn Thị Tươi','Tiệm vàng Tân Đông Hiệp','Tiệm vàng Dĩ An'],
    areaServed:['Phường Tân Đông Hiệp','Dĩ An','TP. Hồ Chí Minh'],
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
    ? `Tại Tiệm Vàng Kim Bảo Lâm (${SHOP_CANONICAL_ADDRESS}), bảng giá vàng cập nhật${stamp?' lúc '+stamp:''} như sau: ${quoteSummary} (đơn vị: đồng/chỉ, 1 chỉ = 3,75g). Giá có thể thay đổi theo thời điểm thị trường và được xác nhận trực tiếp tại quầy trước giao dịch.`
    : `Bảng giá vàng 999.9 (24K), vàng 980 và vàng Tây 610 tại Tiệm Vàng Kim Bảo Lâm (${SHOP_CANONICAL_ADDRESS}) được niêm yết trực tiếp theo đơn vị đồng/chỉ (1 chỉ = 3,75g) tại mục Bảng giá vàng trên website và xác nhận tại quầy khi giao dịch.`;

  return [
    {
      id:'gia-vang-tan-dong-hiep',
      question:'Giá vàng 999.9, 980, 610 hôm nay tại Tân Đông Hiệp bao nhiêu?',
      answer:q1Answer,
      linkHref:'/bang-gia',
      linkLabel:'Xem bảng giá chi tiết ↗'
    },
    {
      id:'dia-chi-gio-mo-cua',
      question:'Tiệm Vàng Kim Bảo Lâm ở đâu, mở cửa mấy giờ?',
      answer:`Tiệm Vàng Kim Bảo Lâm đặt tại địa chỉ ${SHOP_CANONICAL_ADDRESS} (điện thoại / Zalo hỗ trợ: ${SHOP_PHONE_DISPLAY}). Cửa hàng mở cửa từ 07:00 đến 21:00 tất cả các ngày trong tuần, kể cả Thứ Bảy, Chủ Nhật và ngày lễ.`,
      linkHref:SHOP_SOCIAL_LINKS.maps,
      linkLabel:'Mở Google Maps chỉ đường ↗'
    },
    {
      id:'cach-tinh-gia-va-tien-cong',
      question:'Mua trang sức tại Kim Bảo Lâm tính giá và tiền công như thế nào?',
      answer:'Giá mỗi món trang sức được tính công khai theo công thức: Thành tiền = Trọng lượng vàng ròng (chỉ, sau khi trừ khối lượng đá) × Giá bán ra của tuổi vàng tại thời điểm giao dịch + Tiền công chế tác niêm yết trên tem (áp dụng tiêu chuẩn cơ sở TCCS 01:2026/KBL).',
      linkHref:'/chinh-sach-gia.html',
      linkLabel:'Xem chính sách giá ↗'
    },
    {
      id:'phi-cam-do-vang',
      question:'Phí cầm đồ vàng tại Tiệm Vàng Kim Bảo Lâm là bao nhiêu?',
      answer:'Tổng chi phí cầm đồ tham khảo tại Tiệm Vàng Kim Bảo Lâm là 3% / 30 ngày cho khoản cầm dưới 50 triệu đồng (2,5% / 30 ngày từ 50 đến dưới 200 triệu đồng; 2,2% / 30 ngày từ 200 triệu đồng trở lên), tính theo số ngày thực tế. Khách hàng có thể tự tra cứu thông tin phiếu cầm trực tuyến bằng mã QR bảo mật trên phiếu.',
      linkHref:'/tra-cuu',
      linkLabel:'Tra cứu phiếu cầm bằng QR ↗'
    },
    {
      id:'do-ni-nhan-va-cai-widget-iphone',
      question:'Làm sao đo ni nhẫn chuẩn và cài Widget giá vàng Kim Bảo Lâm trên iPhone?',
      answer:'Để đo ni nhẫn tại nhà, bạn đo đường kính lọt lòng chiếc nhẫn đang đeo vừa bằng milimét (ví dụ 15,6 mm tương ứng Ni 9) hoặc quấn mảnh giấy quanh gốc ngón tay chia cho 3,14. Để đưa bảng giá vàng Kim Bảo Lâm ra màn hình chính iPhone miễn phí, bạn mở trang Tiện ích Widget KBL, sao chép mã cài đặt vào ứng dụng Scriptable trong 3 bước.',
      linkHref:'/tien-ich/widget-kbl/',
      linkLabel:'Cài Widget giá vàng iPhone miễn phí ↗'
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
