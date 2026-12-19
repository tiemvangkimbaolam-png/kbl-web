import PublicData from '@/app/components/public-data';
import { SubpageFooter } from '@/app/components/subpage-chrome';
import {publicCatalog} from '@/lib/kbl/public-catalog';
import {BASE,pageSEO,jsonLD,storeLD} from '@/lib/kbl/seo';
export const dynamic='force-dynamic';
export const metadata=pageSEO(
  'Tin Thị Trường Vàng Thế Giới & Cẩm Nang Tuổi Vàng 999.9, 980, 610 | Kim Bảo Lâm',
  'Cập nhật biến động giá vàng thế giới XAU/USD, lịch Fed – CPI Mỹ và kiến thức phân biệt vàng 999.9, 980, 750, 610, cách đo ni nhẫn, bảo quản trang sức từ Tiệm Vàng Kim Bảo Lâm.',
  '/tin-tuc',
  '/kbl-og-banner.jpg',
  ['vàng 610 là vàng gì','phân biệt vàng 9999 và 610','tin tức giá vàng hôm nay','cách đo ni nhẫn tại nhà']
);
export default async function Page(){
  const data=await publicCatalog();
  const initialNews={articles:(data.articles||[]).slice(0,60)};
  const breadcrumbLD={
    '@context':'https://schema.org',
    '@type':'BreadcrumbList',
    itemListElement:[
      {'@type':'ListItem',position:1,name:'Trang chủ',item:BASE+'/'},
      {'@type':'ListItem',position:2,name:'Tin thị trường & Cẩm nang ngành vàng',item:BASE+'/tin-tuc'}
    ]
  };
  return <><PublicData kind="news" initialData={initialNews}/><SubpageFooter /><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(storeLD(data.company))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbLD)}}/></>;
}
