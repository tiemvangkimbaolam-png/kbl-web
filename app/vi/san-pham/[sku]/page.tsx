import {notFound} from 'next/navigation';
import {publicCatalog} from '@/lib/kbl/public-catalog';
import {BASE,SHOP_OFFICIAL_NAME,jsonLD,pageSEO,productSEODescription} from '@/lib/kbl/seo';
import {productFacts} from '@/lib/kbl/product-view.mjs';
import { SubpageHeader, SubpageFooter } from '@/app/components/subpage-chrome';
import ProductDetails from '@/app/components/product-details';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:any){
  const {sku}=await params,data=await publicCatalog(),p=data.products.find(p=>p.sku===sku);
  if(!p)return {title:'Sản phẩm chưa trưng bày',robots:{index:false,follow:false}};
  const facts=productFacts(p);
  const desc=productSEODescription(p,facts.netWeightChi);
  return pageSEO(p.name+' · Vàng '+String(p.purity||'').replace(/9999/g,'999.9')+' | Kim Bảo Lâm',desc,'/vi/san-pham/'+encodeURIComponent(p.sku),p.imageIds[0]?'/api/media/'+p.imageIds[0]:'/kbl-logo.png');
}

export default async function ProductQR({params}:{params:Promise<{sku:string}>}){
  const {sku}=await params, data=await publicCatalog(),cfg=data.company;
  const p=data.products.find(v=>v.sku===sku);
  if(!p)notFound();
  const facts=productFacts(p);
  const url=BASE+'/vi/san-pham/'+encodeURIComponent(p.sku);
  const desc=productSEODescription(p,facts.netWeightChi);
  const productLD={
    '@context':'https://schema.org',
    '@type':'Product',
    name:p.name,
    sku:p.sku,
    url,
    brand:{'@type':'Brand',name:SHOP_OFFICIAL_NAME},
    image:(p.imageIds||[]).map((id:string)=>BASE+'/api/media/'+id),
    description:desc,
    offers:p.price>0?{
      '@type':'Offer',
      priceCurrency:'VND',
      price:p.price,
      availability:'https://schema.org/InStock',
      itemCondition:'https://schema.org/NewCondition',
      url,
      seller:{'@type':'JewelryStore','@id':BASE+'/#tiem',name:SHOP_OFFICIAL_NAME,url:BASE+'/'}
    }:undefined
  };
  const breadcrumbLD={
    '@context':'https://schema.org',
    '@type':'BreadcrumbList',
    itemListElement:[
      {'@type':'ListItem',position:1,name:'Trang chủ',item:BASE+'/'},
      {'@type':'ListItem',position:2,name:'Trang sức trưng bày',item:BASE+'/san-pham/tat-ca'},
      {'@type':'ListItem',position:3,name:p.name,item:url}
    ]
  };
  return <><SubpageHeader/><main className="article-page"><p className="eyebrow">SẢN PHẨM TỪ KHO POS</p><h1>{p.name}</h1><p>Mã: {p.sku}</p><ProductDetails product={p}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(productLD)}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbLD)}}/>{cfg.phone&&<p style={{marginTop:20}}><a className="button" href={'tel:'+cfg.phone.replace(/[^+0-9]/g,'')}>Liên hệ cửa hàng</a></p>}</main><SubpageFooter/></>;
}
