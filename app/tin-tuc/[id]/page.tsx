import {pageSEO,BASE,SHOP_OFFICIAL_NAME,jsonLD,isEphemeralAutoArticle} from '@/lib/kbl/seo';
import { notFound } from 'next/navigation';
import { get } from '@/lib/kbl/store';
import { SubpageHeader, SubpageFooter } from '@/app/components/subpage-chrome';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}:any){
  const {id}=await params,a=await get('article',id);
  if(!a)return {robots:{index:false}};
  const base=pageSEO(a.headline+' | Kim Bảo Lâm',String(a.summary||a.headline).slice(0,170),'/tin-tuc/'+encodeURIComponent(id),a.images?.[0]?.assetId?'/api/media/'+a.images[0].assetId:'/kbl-logo.png');
  return isEphemeralAutoArticle(a)?{...base,robots:{index:false,follow:true}}:base;
}

export default async function Article({ params }: {
    params: Promise<{
        id: string;
    }>;
}) { const { id } = await params, a = await get('article', id); if (!a)
    notFound();
    const articleUrl=BASE+'/tin-tuc/'+encodeURIComponent(a.id);
    const articleLD={'@context':'https://schema.org','@type':'Article',headline:a.headline,description:a.summary,datePublished:Number.isFinite(new Date(a.publishedAt).getTime())?new Date(a.publishedAt).toISOString():undefined,dateModified:new Date(a.updatedAt||a.publishedAt).toISOString(),mainEntityOfPage:articleUrl,author:{'@type':'Organization',name:SHOP_OFFICIAL_NAME,url:BASE+'/'},publisher:{'@type':'Organization',name:SHOP_OFFICIAL_NAME,url:BASE+'/',logo:{'@type':'ImageObject',url:BASE+'/kbl-logo.png'}},image:(a.images||[]).map((im:any)=>BASE+'/api/media/'+im.assetId),citation:a.sourceUrls||[]};
    const breadcrumbLD={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Trang chủ',item:BASE+'/'},{'@type':'ListItem',position:2,name:'Bản tin',item:BASE+'/tin-tuc'},{'@type':'ListItem',position:3,name:a.headline,item:articleUrl}]};
    return <><SubpageHeader /><article className="article-page"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(articleLD)}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLD(breadcrumbLD)}}/><p><a href="/">Trang chủ</a> / <a href="/tin-tuc">Bản tin</a></p><p className="small muted">Xuất bản: {new Date(a.publishedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p><h1>{a.headline}</h1><p style={{ fontSize: '1.15rem' }}>{a.summary}</p><p className="small muted" style={{ marginTop: 20 }}>Số liệu theo hồ sơ chốt lúc {new Date(a.editionAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}, không phải báo giá trực tiếp.</p>{a.images?.map((im: any) => <figure key={im.assetId}><img src={'/api/media/' + im.assetId} alt={im.caption || 'Ảnh minh họa AI cho bản tin'} width="1080" height={a.newsVisualPolicy?1920:im.caption?.startsWith('Đồ họa local')?1920:608}/><figcaption className="small muted">{a.newsVisualPolicy?im.caption:im.caption?.startsWith('Đồ họa local')?im.caption:a.conceptIllustration===false?'Ảnh sản phẩm / bảng giá từ dữ liệu cửa hàng.':'Ảnh minh họa AI, không phải ảnh chụp sự kiện thực tế.'}</figcaption></figure>)}<div className="article-body" style={{whiteSpace:'pre-wrap'}}>{a.script}</div><section className="card"><h3>Nguồn tham khảo</h3>{a.sourceUrls?.map((url: string) => <p key={url} className="small" style={{ overflowWrap: 'anywhere', marginTop: 12 }}><a href={url} target="_blank" rel="noreferrer">{url} ↗</a></p>)}</section>{a.mediaCredits?.length>0&&<section className="card"><h3>Nguồn hình ảnh và dữ liệu</h3>{a.mediaCredits.map((c:any,i:number)=><p key={i} className="small" style={{overflowWrap:"anywhere",marginTop:12}}><a href={c.sourceUrl} target="_blank" rel="noreferrer">{c.title}</a>{c.creator&&<> · {c.creator} · <a href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a> · {c.changes}</>}</p>)}</section>}<nav aria-label="Khám phá tại tiệm"><a href="/bang-gia">Bảng giá tại tiệm</a> · <a href="/san-pham/tat-ca">Trang sức đang trưng bày</a> · <a href="/gioi-thieu">Thông tin cửa hàng</a></nav></article><SubpageFooter /></>; }
