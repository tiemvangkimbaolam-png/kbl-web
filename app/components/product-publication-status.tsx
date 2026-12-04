'use client';
import {useEffect,useState} from 'react';
import {api,date} from './ui';
export default function ProductPublicationStatus(){
 const [data,setData]=useState<any>(null),[error,setError]=useState('');
 async function load(){try{setData(await api('admin/product-publication'));setError('');}catch(e:any){setError(e.message);}}
 useEffect(()=>{void load();const timer=setInterval(()=>{if(!document.hidden)void load();},60000);return()=>clearInterval(timer);},[]);
 return <section className="notice" aria-label="Điều kiện đăng sản phẩm"><div className="row between"><strong>Luồng đăng sản phẩm</strong><button className="button quiet" onClick={load}>Kiểm tra điều kiện</button></div>{error&&<p role="alert">{error}</p>}{data&&<><p>{data.message}</p><p className="small muted">Mỗi lượt 1–3 món mới đủ điều kiện, ảnh trước và video sau theo lịch đã cài. Kho được xác minh: {date(data.receivedAt)}. Chỉ báo đã đăng khi có biên nhận.</p>{data.heldPhotos.map((h:any)=><p key={h.sku+':'+h.assetId}><strong>{h.sku}</strong>: {h.reason} Giữ ảnh gốc để đối chiếu; thay ảnh đúng mã trong POS.</p>)}</>}</section>;
}
