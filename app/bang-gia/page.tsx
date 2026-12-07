import PublicData from '@/app/components/public-data';
import { SubpageFooter } from '@/app/components/subpage-chrome';
import {publicPrices} from '@/lib/kbl/public-prices';
import {pageSEO,jsonLD,storeLD,faqLD,buildGeoFaqs} from '@/lib/kbl/seo';
export const dynamic='force-dynamic';
export const metadata=pageSEO(
  'Bảng Giá Vàng Hôm Nay 999.9, 980, 610 Mới Nhất (Đồng/Chỉ) | Tiệm Vàng Kim Bảo Lâm Dĩ An – Tân Đông Hiệp',
  'Tra cứu giá vàng 999.9 (vàng 24K 4 số 9), vàng 980 và giá vàng Tây 610 hôm nay bao nhiêu 1 chỉ tại Tiệm Vàng Kim Bảo Lâm (59/1 Nguyễn Thị Tươi, Tân Đông Hiệp – Dĩ An, TP.HCM). Đồng bộ trực tiếp từ POS cửa hàng.',
  '/bang-gia',
  '/kbl-og-banner.jpg',
  ['giá vàng 610 hôm nay bao nhiêu 1 chỉ','bảng giá vàng 9999 hôm nay','giá vàng dĩ an hôm nay','giá vàng tân đông hiệp']
);
export default async function Page(){
  const data=await publicPrices();
  const faqs=buildGeoFaqs(data.prices||[]);
  return <>
    <PublicData kind="prices" initialData={data}/>
    <section className="wrap public-section" aria-labelledby="bang-gia-faq-heading">
      <div className="section-head"><h2 id="bang-gia-faq-heading">Thông tin tính giá &amp; câu hỏi thường gặp</h2></div>
      <div className="stack">
        {faqs.map(item=><article key={item.id} className="card"><h3 style={{marginBottom:8}}>{item.question}</h3><p>{item.answer}</p>{item.linkHref&&<p style={{marginTop:10}}><a className="small" style={{color:'var(--color-accent)',fontWeight:600,textDecoration:'underline'}} href={item.linkHref}>{item.linkLabel||'Xem chi tiết ↗'}</a></p>}</article>)}
      </div>
    </section>
    <SubpageFooter />
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(storeLD())}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(faqLD(faqs))}}/>
  </>;
}
