import PublicData from '@/app/components/public-data';
import { SubpageFooter } from '@/app/components/subpage-chrome';
import {publicPrices} from '@/lib/kbl/public-prices';
import {pageSEO,jsonLD,storeLD,faqLD,buildGeoFaqs} from '@/lib/kbl/seo';
export const dynamic='force-dynamic';
export const metadata=pageSEO(
  'Bảng giá vàng hôm nay Tân Đông Hiệp | Tiệm Vàng Kim Bảo Lâm (999.9, 980, 610)',
  'Giá vàng 999.9, 980, 610 mua vào và bán ra hôm nay tại Tiệm Vàng Kim Bảo Lâm (59/1 Nguyễn Thị Tươi, Phường Tân Đông Hiệp, TP.HCM). Đơn vị đồng/chỉ, cập nhật trực tiếp từ cửa hàng.',
  '/bang-gia'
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
