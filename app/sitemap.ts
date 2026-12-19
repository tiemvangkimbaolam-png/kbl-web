import type {MetadataRoute} from 'next';import {publicCatalog} from '@/lib/kbl/public-catalog';import {CATEGORIES,BASE,productURL,isEphemeralAutoArticle} from '@/lib/kbl/seo';import {inProductSection} from '@/lib/kbl/product-placement.mjs';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const data=await publicCatalog();
  const rows:MetadataRoute.Sitemap=['/','/bang-gia','/tin-tuc','/tien-ich/widget-kbl/','/gioi-thieu','/chinh-sach','/chinh-sach-gia','/chinh-sach-bao-hanh-doi-tra','/chinh-sach-bao-mat'].map(p=>({url:BASE+p}));
  for(const [id,,section] of CATEGORIES){
    const count=Math.ceil(data.products.filter(p=>inProductSection(p,section)).length/24);
    for(let n=1;n<=count;n++)rows.push({url:BASE+'/san-pham/'+id+(n>1?'?page='+n:'')});
  }
  const indexableArticles=data.articles.filter(a=>!isEphemeralAutoArticle(a));
  return [
    ...rows,
    ...data.products.map(p=>({url:BASE+productURL(p),lastModified:new Date(p.updatedAt)})),
    ...indexableArticles.map(a=>({url:BASE+'/tin-tuc/'+a.id,lastModified:new Date(a.updatedAt)}))
  ];
}
