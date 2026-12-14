'use client';
import { lazy, Suspense, useEffect, useState } from 'react';
import { displayGoldPrices } from '@/lib/kbl/display-prices.mjs';
import MarketSummary from './market-summary';
import { TOP_DISPLAY_SECTIONS, SECTION_CHILDREN, CHILD_TO_PARENT, inProductSection } from '@/lib/kbl/product-placement.mjs';
import { productFacts, productInquiry } from '@/lib/kbl/product-view.mjs';
import { buildGeoFaqs, SHOP_CANONICAL_ADDRESS, SHOP_HOURS_DISPLAY, SHOP_SOCIAL_LINKS, type GeoFaqItem } from '@/lib/kbl/seo';
import { cash, date, Modal } from '../ui';
import { perChi } from './tools.mjs';
import './home.css';

const PriceHistory=lazy(()=>import('../price-history'));
const CustomerTools=lazy(()=>import('./customer-tools'));
type Props={chatOpen?:boolean;geoFaqs?:GeoFaqItem[];onFeedback:()=>void;data:any;error:string;onReload:()=>void|Promise<boolean>;onProduct:(p:any)=>void;onCart:()=>void;onAsk:(question?:string)=>void;onTry:(p?:any)=>void;cartCount:number;};
const categories:[string,string][]=[['featured','Nổi bật'],['all','Tất cả'],...TOP_DISPLAY_SECTIONS.filter(([k])=>k!=='featured').map(([k,l])=>[k,l] as [string,string])];
const SUB_ALL_LABELS:Record<string,string>={ring:'Tất cả nhẫn',necklace:'Tất cả dây',bangle:'Tất cả vòng'};
const zalo=SHOP_SOCIAL_LINKS.zalo;
const purity=(v:any)=>String(v||'').replace(/9999/g,'999.9');

export default function ReferenceHome(p:Props){
 const [menu,setMenu]=useState(false),[search,setSearch]=useState(''),[category,setCategory]=useState('featured'),[history,setHistory]=useState(false),[refresh,setRefresh]=useState(0),[refreshing,setRefreshing]=useState(false),[channels,setChannels]=useState(false),[limit,setLimit]=useState(12),[tool,setTool]=useState(''),[favorite,setFavorite]=useState<string[]>([]),[compared,setCompared]=useState<string[]>([]),[compareOpen,setCompareOpen]=useState(false),[onlySaved,setOnlySaved]=useState(false),[notice,setNotice]=useState('');
 const products=(p.data?.products||[]).filter((x:any)=>x.available&&x.published);
 const explicitFeatured=products.filter((x:any)=>inProductSection(x,'featured')&&productFacts(x).imageIds.length);
 const featuredPool=explicitFeatured.length?explicitFeatured:products.filter((x:any)=>productFacts(x).imageIds.length);
 const matchesSection=(x:any)=>{
  if(search||onlySaved||category==='all')return true;
  if(category==='featured')return (featuredPool.length?featuredPool:products).some((f:any)=>f.id===x.id);
  return inProductSection(x,category);
 };
 const shown=products.filter((x:any)=>matchesSection(x)&&(!onlySaved||favorite.includes(x.id))&&(!search||[x.name,x.sku,purity(x.purity)].join(' ').toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi'))));
 const prices=displayGoldPrices(p.data?.prices||[]).filter((x:any)=>perChi(x.buy,x.unit)!==null&&perChi(x.sell,x.unit)!==null);
 const faqs=prices.length?buildGeoFaqs(p.data?.prices||[]):(p.geoFaqs?.length?p.geoFaqs:buildGeoFaqs([]));
 const company=p.data?.company||{},phone=company.phone||'0899 979 797',address=SHOP_CANONICAL_ADDRESS,hours=company.hours||SHOP_HOURS_DISPLAY;
 const stale=prices.some((x:any)=>x.stale)||p.data?.priceNetworkError;
 useEffect(()=>{try{const saved=JSON.parse(localStorage.getItem('kbl-favorites-v2')||'[]');if(Array.isArray(saved))setFavorite(saved.filter(x=>typeof x==='string'));}catch{}const route=()=>{const h=location.hash;if(h==='#price-board')setHistory(true);if(h==='#pawn-estimator')setTool('pawn');if(h==='#guide')setTool('ring');if(h==='#try-on')p.onTry();};route();window.addEventListener('hashchange',route);return()=>window.removeEventListener('hashchange',route);},[]);
 function save(id:string){const next=favorite.includes(id)?favorite.filter(x=>x!==id):[...favorite,id];setFavorite(next);try{localStorage.setItem('kbl-favorites-v2',JSON.stringify(next));}catch{}}
 function changeCategory(value:string){setCategory(value);setLimit(12);}
 async function reload(){
  if(refreshing)return;
  setRefreshing(true);
  setRefresh(x=>x+1);
  try{
   const ok=await p.onReload();
   setNotice(ok===false?'Chưa kết nối được máy chủ; đang giữ bảng giá gần nhất.':'Đã làm mới bảng giá vàng mới nhất.');
  }finally{
   setTimeout(()=>setRefreshing(false),380);
   setTimeout(()=>setNotice(n=>n==='Đã làm mới bảng giá vàng mới nhất.'?'':n),2600);
  }
 }
 function openTool(value:string){setTool(value);setMenu(false);}
 const refreshIcon=<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>;
 return <div className="kbl-home" id="home">
  <a className="home-skip" href="#prices">Đến bảng giá vàng</a>
  <header className="home-header"><div className="home-wrap home-header-inner">
   <a href="/" className="home-brand" aria-label="Kim Bảo Lâm · Vàng & trang sức · Trang chủ"><img src="/kbl-logo.png" width="48" height="48" alt=""/><span><strong>KIM BẢO LÂM</strong><small>Vàng &amp; trang sức</small></span></a>
   <nav className={menu?'home-nav is-open':'home-nav'} aria-label="Điều hướng chính" onClick={()=>setMenu(false)}><a href="#prices">Giá vàng</a><a href="#products">Trang sức</a><a href="#services">Dịch vụ</a><a href="#faq">Câu hỏi</a><a href="#contact">Liên hệ</a><a href="/tin-tuc">Tin thị trường</a><a className="home-mobile-account" href="/dang-nhap?return=%2F">Tài khoản / đăng nhập</a></nav>
   <div className="home-header-actions"><button type="button" className={'home-refresh-btn'+(refreshing?' is-spinning':'')} onClick={reload} disabled={refreshing} aria-label="Làm mới màn hình lấy giá vàng mới nhất" title="Làm mới bảng giá">{refreshIcon}<span>{refreshing?'Đang tải…':'Làm mới'}</span></button><a className="home-account" href="/dang-nhap?return=%2F">Tài khoản</a><button type="button" onClick={p.onCart} aria-label={'Giỏ '+p.cartCount+' · Giữ mẫu'}>Giỏ <span>{p.cartCount}</span></button><button className="home-menu" type="button" onClick={()=>setMenu(!menu)} aria-expanded={menu} aria-label="Mở menu">☰</button></div>
  </div></header>
  <main>
   <section className="home-wrap home-prices" id="prices" aria-labelledby="price-heading">
    <div className="home-section-heading"><div><p className="home-eyebrow">CẬP NHẬT TRỰC TIẾP · TÂN ĐÔNG HIỆP</p><h1 id="price-heading">Bảng giá vàng hôm nay</h1><p className="home-price-unit">Giá theo chỉ · 1 chỉ = 3,75 g · Niêm yết tại 59/1 Nguyễn Thị Tươi</p></div><div className="home-updated-group"><p className="home-updated"><span aria-hidden="true">●</span> {prices.length?'Cập nhật lúc '+date(prices[0].capturedAt):'Chờ bảng giá mới'}</p><button type="button" className={'home-inline-refresh'+(refreshing?' is-spinning':'')} onClick={reload} disabled={refreshing} aria-label="Làm mới bảng giá vàng">{refreshIcon}<span>{refreshing?'Đang cập nhật…':'Làm mới giá'}</span></button></div></div>
    <div className="home-price-columns"><div className="home-shop-prices">
     <table className="home-price-table"><caption className="home-sr">Giá vàng mua vào và bán ra của Tiệm Vàng Kim Bảo Lâm, đồng mỗi chỉ</caption><colgroup><col className="home-gold-col"/><col/><col/></colgroup><thead><tr><th scope="col">Loại vàng</th><th scope="col">Mua vào</th><th scope="col">Bán ra</th></tr></thead><tbody>{prices.length?prices.map((x:any)=><tr key={x.id||x.code}><th scope="row">{x.label}</th><td>{new Intl.NumberFormat('vi-VN').format(perChi(x.buy,x.unit)!)} <sup>đ</sup></td><td>{new Intl.NumberFormat('vi-VN').format(perChi(x.sell,x.unit)!)} <sup>đ</sup></td></tr>):<tr><td colSpan={3} className="home-price-empty">{p.error?'Chưa tải được bảng giá. Vui lòng thử lại hoặc gọi tiệm.':'Đang chờ giá được cửa hàng công bố.'}<button className="home-text-link" onClick={reload}>Tải lại bảng giá</button></td></tr>}</tbody></table>
     <a className="home-widget" href="/tien-ich/widget-kbl/">Cài widget giá vàng iPhone miễn phí ↗</a><a className="home-gold-tracker" href="/vang-cua-toi">Vàng của tôi · Theo dõi tích lũy ↗</a>
     <p className="home-price-note" role="status">{stale?'Đang hiển thị giá đã lưu; chưa xác nhận được cập nhật mới. ':''}Công thức tính trang sức: <strong>Trọng lượng vàng ròng × Giá bán ra + Tiền công</strong> · Dịch vụ cầm đồ: <strong>lãi suất 1,5% / 30 ngày và chi phí khác</strong>. Xác nhận trực tiếp tại tiệm trước giao dịch.</p>
    </div><MarketSummary refresh={refresh} onHistory={()=>setHistory(!history)}/></div>
    {history&&<div id="price-board" className="home-history"><div className="home-history-close"><button className="home-text-link" onClick={()=>setHistory(false)}>Thu gọn biểu đồ ↑</button></div><Suspense fallback={<p role="status">Đang mở biểu đồ và tỷ giá…</p>}><PriceHistory/></Suspense></div>}
   </section>

   <section className="home-wrap home-products" id="products" aria-labelledby="products-heading">
    <div className="home-section-heading"><div><p className="home-eyebrow">CHỌN MẪU TẠI TIỆM</p><h2 id="products-heading">Trang sức Kim Bảo Lâm</h2></div><button className="home-text-link" type="button" aria-pressed={onlySaved} onClick={()=>{setOnlySaved(!onlySaved);setLimit(12);}}>{onlySaved?'Xem danh mục':'♡ Mẫu đã lưu'}</button></div>
    <div className="home-catalog-controls"><div className="home-categories" aria-label="Danh mục trang sức">{categories.map(([key,label])=>{const parentKey=(CHILD_TO_PARENT as Record<string,string>)[category]||category;return <button key={key} type="button" aria-pressed={!search&&!onlySaved&&parentKey===key} onClick={()=>{changeCategory(key);setSearch('');setOnlySaved(false);}}>{label}</button>;})}</div><label className="home-search"><span className="home-sr">Tìm sản phẩm</span><input type="search" aria-label="Tìm sản phẩm" value={search} onChange={e=>{setSearch(e.target.value);setLimit(12);}} placeholder="Tìm sản phẩm…"/></label></div>
    {(()=>{const parentKey=(CHILD_TO_PARENT as Record<string,string>)[category]||category;const subs=!search&&!onlySaved?(SECTION_CHILDREN as Record<string,readonly (readonly [string,string])[]>)[parentKey]:undefined;return subs?<div className="home-subcategories" role="group" aria-label="Mục nhỏ"><button type="button" aria-pressed={category===parentKey} onClick={()=>changeCategory(parentKey)}>{SUB_ALL_LABELS[parentKey]||'Tất cả'}</button>{subs.map(([subKey,subLabel])=><button key={subKey} type="button" aria-pressed={category===subKey} onClick={()=>changeCategory(subKey)}>{subLabel}</button>)}</div>:null;})()}
    {p.error&&<p className="home-status" role="status">Chưa làm mới được danh mục. Thông tin đang xem là bản nhận gần nhất. <button onClick={p.onReload}>Thử lại</button></p>}
    {shown.length?<><div className="home-product-grid">{shown.slice(0,limit).map((x:any)=>{const image=productFacts(x).imageIds[0];return <article key={x.id} className="home-product"><button className="home-product-photo" onClick={()=>p.onProduct(x)} aria-label={'Xem '+x.name+' · '+x.sku}>{image?<img src={'/api/media/'+image} width="420" height="420" alt={x.name+' · '+x.sku} loading="lazy" decoding="async"/>:<span>Ảnh đang được bổ sung<br/><small>{x.sku}</small></span>}</button><div className="home-product-info"><p className="home-product-sku">{x.sku} · Vàng {purity(x.purity)}</p><h3><button onClick={()=>p.onProduct(x)}>{x.name}</button></h3><p>{x.weight?new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(x.weight/3.75)+' chỉ':'Xác nhận trọng lượng tại tiệm'}</p><strong className="home-product-price">{cash(x.price)}</strong><small>Giá tham khảo{ x.updatedAt?' · '+date(x.updatedAt):''}</small><a className="home-button home-button-soft" href={zalo+'?text='+encodeURIComponent(productInquiry(x)+' '+new URL('/vi/san-pham/'+encodeURIComponent(x.sku),'https://tiemvangkimbaolam.id.vn').href)} target="_blank" rel="noreferrer">Hỏi mẫu qua Zalo ↗</a><div className="home-product-extras"><button onClick={()=>save(x.id)} aria-pressed={favorite.includes(x.id)}>{favorite.includes(x.id)?'♥ Đã lưu':'♡ Lưu'}</button><button onClick={()=>setCompared(v=>v.includes(x.id)?v.filter(i=>i!==x.id):v.length<4?[...v,x.id]:v)} aria-pressed={compared.includes(x.id)}>So sánh</button><a href={'/vi/san-pham/'+encodeURIComponent(x.sku)}>Chi tiết ↗</a><button onClick={()=>p.onTry(x)}>Thử mẫu</button><button onClick={async()=>{try{const url='https://tiemvangkimbaolam.id.vn/vi/san-pham/'+encodeURIComponent(x.sku);if(navigator.share)await navigator.share({title:x.name,url});else {await navigator.clipboard.writeText(url);setNotice('Đã sao chép liên kết sản phẩm.');}}catch{setNotice('Chưa chia sẻ được. Bạn có thể dùng liên kết Chi tiết.');}}}>Chia sẻ</button></div></div></article>;})}</div>{shown.length>limit&&<button className="home-button home-more" onClick={()=>setLimit(limit+12)}>Xem thêm mẫu ({shown.length-limit})</button>}</>:<div className="home-catalog-empty"><h3>{search||onlySaved?'Chưa tìm thấy mẫu phù hợp':'Danh mục đang chờ cập nhật'}</h3><p>{search?'Thử tên hoặc mã khác, hoặc gửi mã cho tiệm để được hỗ trợ.':'Bạn có thể tra cứu mã hàng hoặc hỏi tiệm về mẫu đang có.'}</p><a className="home-button" href={zalo} target="_blank" rel="noreferrer">Hỏi mẫu qua Zalo ↗</a></div>}
   </section>

   <section className="home-service-section" id="services"><div className="home-wrap"><div className="home-section-heading"><div><p className="home-eyebrow">ĐỒNG HÀNH CÙNG KHÁCH HÀNG</p><h2>Dịch vụ tại tiệm</h2></div></div><div className="home-service-grid"><article><span>01</span><h3>Mua bán &amp; thu đổi vàng</h3><p>Tính giá minh bạch theo công thức: <strong>Trọng lượng vàng ròng × Giá bán ra + Tiền công</strong> (chuẩn TCCS 01:2026/KBL).</p><a href="/chinh-sach-gia.html">Xem chính sách giá ↗</a></article><article id="pawn"><span>02</span><h3>Cầm đồ lãi suất 1,5% &amp; tra cứu QR</h3><p>Lãi suất cầm đồ <strong>1,5% / 30 ngày</strong> và các chi phí khác theo quy định hợp đồng, tính theo ngày thực tế, kiểm tra phiếu trực tuyến bằng mã QR.</p><div><button onClick={()=>openTool('pawn')}>Ước tính chi phí ↗</button><a href="/tra-cuu">Tra cứu phiếu ↗</a></div></article><article><span>03</span><h3>Bảo hành &amp; chăm sóc</h3><p>Giữ hóa đơn, tem thông số và mã sản phẩm để được hỗ trợ bảo hành, làm sáng và thu đổi nhanh.</p><a href="/chinh-sach-bao-hanh-doi-tra.html">Xem điều kiện hỗ trợ ↗</a></article></div><div className="home-utilities" aria-label="Tiện ích mở khi cần"><span>Tiện ích:</span><button onClick={()=>p.onTry()}>Thử trang sức</button><button onClick={()=>openTool('ring')}>Đo ni nhẫn</button><button data-open-message onClick={()=>p.onAsk()}>Tư vấn AI</button><button onClick={p.onFeedback}>Góp ý</button></div></div></section>

   <section className="home-wrap home-geo-faq" id="faq" aria-labelledby="geo-faq-heading">
    <div className="home-section-heading">
     <div>
      <p className="home-eyebrow">THÔNG TIN CHÍNH THỨC · HỎI ĐÁP NHANH</p>
      <h2 id="geo-faq-heading">Câu hỏi thường gặp tại Tiệm Vàng Kim Bảo Lâm</h2>
     </div>
    </div>
    <div className="home-faq-grid">
     {faqs.map(item=><article key={item.id} className="home-faq-card">
      <h3>{item.question}</h3>
      <p>{item.answer}</p>
      {item.linkHref&&(item.linkHref==='#'||item.linkHref==='/#guide'?<button type="button" className="home-text-link" onClick={()=>openTool('ring')}>{item.linkLabel}</button>:<a className="home-text-link" href={item.linkHref} {...(item.linkHref.startsWith('http')?{target:'_blank',rel:'noreferrer'}:{})}>{item.linkLabel||'Xem chi tiết ↗'}</a>)}
     </article>)}
    </div>
   </section>

   <section className="home-wrap home-contact" id="contact"><div><p className="home-eyebrow">GHÉ THĂM KIM BẢO LÂM</p><h2>Xem tận mắt.<br/>Chọn thật ưng ý.</h2><p>Xem mẫu, đo ni và xác nhận giá trực tiếp tại cửa hàng.</p><div className="home-contact-actions"><a className="home-button" href={'tel:'+phone.replace(/[^+0-9]/g,'')}>Gọi {phone}</a><a className="home-button home-button-soft" href={zalo} target="_blank" rel="noreferrer">Nhắn Zalo ↗</a></div></div><address><p><span>Địa chỉ</span><strong>{address}</strong></p><p><span>Giờ mở cửa</span><strong>{hours}</strong></p><p><span>Điện thoại / Zalo hỗ trợ</span><a href={zalo} target="_blank" rel="noreferrer">{phone} · 0985 325 806</a></p><p><span>Email</span><a href="mailto:tiemvangkimbaolam@gmail.com">tiemvangkimbaolam@gmail.com</a></p><div style={{display:'flex',flexWrap:'wrap',gap:'4px 18px'}}><a className="home-text-link" href={SHOP_SOCIAL_LINKS.maps} target="_blank" rel="noreferrer">Mở Google Maps chỉ đường ↗</a><a className="home-text-link" href={SHOP_SOCIAL_LINKS.review} target="_blank" rel="noreferrer">Đánh giá tiệm trên Google ★</a></div></address></section>
  </main>

  <footer className="home-footer"><div className="home-wrap home-footer-grid">
   <div className="home-footer-brand"><a href="#home" className="home-brand"><img src="/kbl-logo.png" alt="" width="48" height="48" loading="lazy"/><span><strong>KIM BẢO LÂM</strong><small>VÀNG CHUẨN · GIÁ MINH BẠCH</small></span></a><p>Website chính thức giới thiệu sản phẩm, bảng giá vàng hôm nay tại Tân Đông Hiệp, tiện ích thử trang sức, tra cứu phiếu cầm và hỗ trợ khách hàng của Tiệm Vàng Kim Bảo Lâm.</p><div className="home-footer-company"><strong>CÔNG TY TNHH VÀNG BẠC ĐÁ QUÝ KIM BẢO LÂM</strong><span>Mã số doanh nghiệp / MST: 3703496362</span><span>Đăng ký lần đầu: 14/07/2026</span><span>Cơ quan đăng ký: Phòng Đăng ký kinh doanh - Sở Tài chính Thành phố Hồ Chí Minh</span><span>Địa chỉ: {address}</span><span>Giờ mở cửa: {hours}</span><a href={'tel:'+phone.replace(/[^+0-9]/g,'')}>Điện thoại: {phone}</a><a href={zalo} target="_blank" rel="noreferrer">Zalo hỗ trợ: 0985325806</a><a href="mailto:tiemvangkimbaolam@gmail.com">tiemvangkimbaolam@gmail.com</a></div></div>
   <nav aria-label="Khám phá"><strong>Khám phá</strong><a href="#products">Sản phẩm</a><a href="/bang-gia">Bảng giá vàng</a><a href="/tin-tuc">Tin thị trường &amp; Cẩm nang</a><button onClick={()=>p.onTry()}>Thử trang sức online</button><button onClick={()=>openTool('ring')}>Đo size nhẫn</button><a href="/tra-cuu">Tra cứu phiếu cầm</a><a href="/tien-ich/widget-kbl/">Widget giá vàng iPhone</a><a href="/thong-tin-doanh-nghiep.html">Thông tin doanh nghiệp</a></nav>
   <nav aria-label="Dịch vụ khách hàng"><strong>Dịch vụ khách hàng</strong><a href="/huong-dan-mua-hang.html">Hướng dẫn mua hàng</a><a href="/hinh-thuc-ho-tro-truc-tuyen.html">Hỗ trợ trực tuyến</a><a href="/chinh-sach-bao-hanh-doi-tra.html">Bảo hành / đổi trả</a><a href="/chinh-sach-van-chuyen-giao-nhan.html">Vận chuyển / giao nhận</a><a href="/quy-trinh-tiep-nhan-giai-quyet-khieu-nai.html">Tiếp nhận khiếu nại</a></nav>
   <nav aria-label="Chính sách"><strong>Chính sách</strong><a href="/chinh-sach-gia.html">Chính sách giá</a><a href="/chinh-sach-bao-mat.html">Bảo mật thông tin cá nhân</a><a href="/dieu-kien-han-che-cung-cap-hang-hoa-dich-vu.html">Điều kiện / hạn chế cung cấp</a><a href="/chinh-sach-giao-hang-doi-tra-hoan-tien.html">Giao hàng · đổi trả · hoàn tiền</a><a href="/chinh-sach-tri-an-khach-hang-than-thiet">Tri ân &amp; khách hàng thân thiết</a><a href="/bo-chinh-sach.html"><strong>Xem toàn bộ chính sách</strong></a></nav>
   <div className="home-footer-connect"><strong>Kết nối chính thức</strong><div className="home-footer-social">
    <a href={SHOP_SOCIAL_LINKS.maps} aria-label="Google Maps Tiệm Vàng Kim Bảo Lâm" title="Google Maps" target="_blank" rel="noreferrer"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></a>
    <a href={SHOP_SOCIAL_LINKS.facebook} aria-label="Facebook Tiệm Vàng Kim Bảo Lâm" title="Facebook" target="_blank" rel="noreferrer"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21h3.2Z"/></svg></a>
    <a href={SHOP_SOCIAL_LINKS.tiktok} aria-label="TikTok @tiemvangkimbaolam" title="TikTok" target="_blank" rel="noreferrer"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.85.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z"/></svg></a>
    <a href={SHOP_SOCIAL_LINKS.zalo} aria-label="Zalo Tiệm Vàng Kim Bảo Lâm" title="Zalo" target="_blank" rel="noreferrer"><span style={{fontWeight:800,fontSize:16,lineHeight:1}}>Z</span></a>
    <button type="button" onClick={()=>p.onAsk()} aria-label="AI tư vấn" title="Tư vấn AI">AI</button>
   </div>
   <div className="home-footer-social-links">
    <a href={SHOP_SOCIAL_LINKS.maps} target="_blank" rel="noreferrer">Google Maps ↗</a>
    <a href={SHOP_SOCIAL_LINKS.review} target="_blank" rel="noreferrer">Đánh giá 5★ ↗</a>
    <a href={SHOP_SOCIAL_LINKS.facebook} target="_blank" rel="noreferrer">Facebook ↗</a>
    <a href={SHOP_SOCIAL_LINKS.tiktok} target="_blank" rel="noreferrer">TikTok ↗</a>
    <a href={SHOP_SOCIAL_LINKS.zalo} target="_blank" rel="noreferrer">Zalo ↗</a>
   </div>
   <p>Nhận tư vấn, đặt lịch và chỉ đường nhanh qua các kênh chính thức của tiệm.</p><div className="home-footer-cert"><strong>Thông tin website</strong><a href="https://online.gov.vn/nen-tang/90607e85-4a3f-49cd-b47b-d5375b0ecac5" title="Tra cứu thông báo với Bộ Công Thương" target="_blank" rel="noreferrer"><img src="/reference-home/bo-cong-thuong.png" alt="Đã thông báo Bộ Công Thương" width="116" height="44" loading="lazy"/></a></div></div>
  </div><div className="home-wrap home-footer-bottom"><span>© 2026 Tiệm Vàng Kim Bảo Lâm. Nội dung giá và tồn kho được xác nhận lại tại thời điểm giao dịch.</span><span><a href="/bo-chinh-sach.html">Bộ chính sách</a> · <a href="/thong-tin-doanh-nghiep.html">Thông tin doanh nghiệp</a> · <a href="/sitemap.xml">Sitemap</a></span></div></footer>

  {!p.chatOpen&&<aside className="home-floating" aria-label="Liên hệ nhanh">{channels&&<nav className="home-channel-menu" aria-label="Kênh hỗ trợ Kim Bảo Lâm"><a href={zalo} target="_blank" rel="noreferrer">Zalo ↗</a><a href={SHOP_SOCIAL_LINKS.facebook} target="_blank" rel="noreferrer">Facebook ↗</a><a href={SHOP_SOCIAL_LINKS.maps} target="_blank" rel="noreferrer">Chỉ đường Maps ↗</a><button onClick={()=>{setChannels(false);p.onAsk();}}>AI tư vấn</button><button onClick={()=>{setChannels(false);p.onFeedback();}}>Góp ý</button></nav>}<button className="home-ai-launcher" aria-label="Mở trợ lý và các kênh hỗ trợ Kim Bảo Lâm" aria-expanded={channels} onClick={()=>setChannels(!channels)}><img src="/kbl-logo.png" alt="" width="26" height="26"/><span className="home-ai-wave" aria-hidden="true">👋</span><span className="home-ai-dot" aria-hidden="true"/></button><button type="button" className={'home-floating-refresh'+(refreshing?' is-spinning':'')} onClick={reload} disabled={refreshing} aria-label="Làm mới màn hình lấy giá vàng mới" title="Làm mới giá vàng"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg></button><a href="#home" aria-label="Lên đầu trang" className="home-floating-top"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg></a></aside>}

  {tool&&<Modal title={tool==='pawn'?'Ước tính chi phí cầm đồ':'Đo ni nhẫn'} onClose={()=>setTool('')}><Suspense fallback={<p role="status">Đang mở tiện ích…</p>}><CustomerTools kind={tool}/></Suspense></Modal>}
  {!!compared.length&&<aside className="home-compare-bar"><button onClick={()=>setCompareOpen(true)}>So sánh ({compared.length}/4)</button><button onClick={()=>{setCompared([]);setCompareOpen(false);}}>Bỏ chọn</button></aside>}
  {!!compared.length&&compareOpen&&<Modal title="So sánh sản phẩm" onClose={()=>setCompareOpen(false)}><div className="home-compare">{compared.map(id=>{const x=products.find((v:any)=>v.id===id);return x?<article key={id}><h3>{x.name}</h3><p>{x.sku} · {purity(x.purity)}</p><p>{x.weight} g · {cash(x.price)}</p><button onClick={()=>setCompared(v=>v.filter(i=>i!==id))}>Bỏ mẫu</button></article>:null;})}</div></Modal>}
  {notice&&<div className="home-notice" role="status">{notice}<button aria-label="Đóng thông báo" onClick={()=>setNotice('')}>×</button></div>}
 </div>;
}
