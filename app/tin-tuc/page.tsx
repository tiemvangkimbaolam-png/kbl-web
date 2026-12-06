import PublicData from '@/app/components/public-data';
import {publicCatalog} from '@/lib/kbl/public-catalog';
import {pageSEO,jsonLD,storeLD} from '@/lib/kbl/seo';
export const dynamic='force-dynamic';
export const metadata=pageSEO(
  'Bản tin thị trường & Cẩm nang ngành vàng | Tiệm Vàng Kim Bảo Lâm',
  'Tin thị trường vàng trong nước & thế giới, bảng giá cập nhật và cẩm nang chọn tuổi vàng 999.9, 980, 750, 680, 610 tại Tiệm Vàng Kim Bảo Lâm (Tân Đông Hiệp, TP.HCM).',
  '/tin-tuc'
);
export default async function Page(){
  const data=await publicCatalog();
  return <><PublicData kind="news" initialData={data}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(storeLD(data.company))}}/></>;
}
