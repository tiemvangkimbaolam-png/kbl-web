import {notFound,redirect} from 'next/navigation';
import {get,sql} from '@/lib/kbl/store';
import {publicCatalog} from '@/lib/kbl/public-catalog';
import {ProductLinks} from '@/app/components/seo-catalog';
import {Brand} from '@/app/components/ui';
export const dynamic='force-dynamic';
export const metadata={title:'Trang sức trong bài đăng | Kim Bảo Lâm',robots:{index:false,follow:true}};
export default async function Group({params,searchParams}:{params:Promise<{id:string}>,searchParams?:Promise<Record<string,string|string[]|undefined>>}){
 const {id}=await params;
 if(!/^[a-f0-9]{32}$/.test(id))notFound();
 const story=await get('story',id);
 const snapshots=Array.isArray(story?.productSnapshots)?story.productSnapshots:story?.productSnapshot?[story.productSnapshot]:[];
 if(story?.kind!=='product'||snapshots.length<1||snapshots.length>3)notFound();
 const ready=await sql().prepare("SELECT id FROM jobs WHERE story_id=? AND stage='render' AND status='complete'").bind(id).first();
 if(!ready)notFound();
 const data=await publicCatalog();
 const products=snapshots.map((p:any)=>data.products.find(v=>v.id===p.id)).filter(Boolean) as typeof data.products;
 if(snapshots.length===1&&products.length===1){
  const query=new URLSearchParams();
  for(const [key,value] of Object.entries(await searchParams||{}))for(const v of Array.isArray(value)?value:value===undefined?[]:[value])query.append(key,v);
  const suffix=query.toString();
  redirect('/vi/san-pham/'+encodeURIComponent(products[0].sku)+(suffix?'?'+suffix:''));
 }
 return <><header className="masthead"><div className="wrap"><Brand/></div></header><main className="wrap seo-discovery"><h1>{snapshots.length===1?'Mẫu':snapshots.length+' mẫu'} trang sức Kim Bảo Lâm giới thiệu</h1><p>Bộ mẫu được chốt lúc {new Date(story.editionAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}. Giá dưới đây là bản đồng bộ hiện tại; xác nhận lại trước giao dịch. Giá trên ảnh/video đã đăng giữ theo thời điểm tạo.</p>{products.length<snapshots.length&&<p>Một số mẫu đã ngừng trưng bày hoặc thay đổi tình trạng; liên hệ tiệm để kiểm tra.</p>}<ProductLinks products={products}/><a href="/san-pham/tat-ca">Xem các mẫu khác →</a></main></>;
}
