import Storefront from './components/storefront';
import {publicCatalog} from '@/lib/kbl/public-catalog';
import {jsonLD,storeLD,faqLD,buildGeoFaqs,pageSEO} from '@/lib/kbl/seo';
export const dynamic='force-dynamic';
export const metadata=pageSEO(
  'Tiệm Vàng Kim Bảo Lâm | Giá Vàng 999.9, 980, 610 Hôm Nay & Trang Sức Uy Tín Dĩ An – Tân Đông Hiệp',
  'Cập nhật bảng giá vàng 999.9 (24K), vàng 980, vàng Tây 610 hôm nay tại Dĩ An – Tân Đông Hiệp. Tiệm Vàng Kim Bảo Lâm (59/1 Nguyễn Thị Tươi, P. Tân Đông Hiệp, TP.HCM): nhẫn kim tiền, vòng ximen, nhẫn cưới, kiềng cưới, thu đổi minh bạch & cầm đồ lãi suất 1,5% và chi phí khác.',
  '/'
);
export default async function Home(){
  const data=await publicCatalog();
  const faqs=buildGeoFaqs(data.prices||[]);
  const homeInitial={...data,articles:[]};
  return <>
    <Storefront reference initialData={homeInitial} geoFaqs={faqs}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(storeLD(data.company))}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(faqLD(faqs))}}/>
  </>;
}
