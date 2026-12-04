'use client';
import {useEffect,useRef,useState} from 'react';
import {api,cash,Badge,Modal} from './ui';
import {TOP_DISPLAY_SECTIONS,SECTION_CHILDREN,productSections,toggleProductSection} from '@/lib/kbl/product-placement.mjs';
import ProductDetails from './product-details';

export default function AdminProducts({products}:{products:any[];onChanged?:()=>Promise<void>}){
 const [query,setQuery]=useState(''),[selected,setSelected]=useState(''),[error,setError]=useState(''),[page,setPage]=useState(0);
 const [overrides,setOverrides]=useState<Record<string,{displaySections:string[];published:boolean}>>({});
 const [savingIds,setSavingIds]=useState<Record<string,number>>({});
 const queuesRef=useRef<Record<string,Promise<void>>>({});
 const latestRef=useRef<Record<string,{displaySections:string[];published:boolean}>>({});

 useEffect(()=>{
  setOverrides(prev=>{
   let changed=false;
   const next={...prev};
   for(const p of products){
    const o=next[p.id];
    if(o&&!savingIds[p.id]){
     const serverSections=productSections(p);
     if(o.published===!!p.published&&o.displaySections.length===serverSections.length&&o.displaySections.every(s=>serverSections.includes(s))){
      delete next[p.id];changed=true;
     }
    }
   }
   return changed?next:prev;
  });
 },[products,savingIds]);

 const merged=products.map(p=>overrides[p.id]?{...p,...overrides[p.id]}:p);
 const rows=merged.filter(p=>(p.name+' '+p.sku+' '+p.purity).toLowerCase().includes(query.toLowerCase())),detail=merged.find(p=>p.id===selected);
 const currentPage=Math.min(page,Math.max(0,Math.ceil(rows.length/24)-1)),visible=rows.slice(currentPage*24,(currentPage+1)*24);

 function enqueueSave(p:any,nextSections:string[],nextPublished:boolean,body:any){
  const prevState=latestRef.current[p.id]||{displaySections:productSections(p),published:!!p.published};
  const nextState={displaySections:nextSections,published:nextPublished};
  latestRef.current[p.id]=nextState;
  setOverrides(old=>({...old,[p.id]:nextState}));
  setError('');
  setSavingIds(old=>({...old,[p.id]:(old[p.id]||0)+1}));
  const run=(queuesRef.current[p.id]||Promise.resolve()).then(async()=>{
   try{
    const res=await api('admin/products/'+encodeURIComponent(p.id)+'/display','PATCH',body);
    const confirmed={displaySections:Array.isArray(res?.sections)?res.sections:nextState.displaySections,published:typeof res?.published==='boolean'?res.published:nextState.published};
    if(latestRef.current[p.id]===nextState){
     latestRef.current[p.id]=confirmed;
     setOverrides(old=>({...old,[p.id]:confirmed}));
    }
   }catch(e:any){
    if(latestRef.current[p.id]===nextState){
     latestRef.current[p.id]=prevState;
     setOverrides(old=>({...old,[p.id]:prevState}));
    }
    setError((p.sku?p.sku+': ':'')+e.message);
   }finally{
    setSavingIds(old=>{const n=(old[p.id]||1)-1;const copy={...old};if(n<=0)delete copy[p.id];else copy[p.id]=n;return copy;});
   }
  });
  queuesRef.current[p.id]=run.catch(()=>{});
 }

 function toggle(p:any){
  const cur=latestRef.current[p.id]||{displaySections:productSections(p),published:!!p.published};
  const nextPublished=!cur.published;
  enqueueSave(p,cur.displaySections,nextPublished,{published:nextPublished});
 }

 function place(p:any,section:string,checked:boolean){
  const cur=latestRef.current[p.id]||{displaySections:productSections(p),published:!!p.published};
  const sections=toggleProductSection(cur.displaySections,section,checked);
  const nextPublished=sections.length>0?(cur.displaySections.length===0?true:cur.published):false;
  enqueueSave(p,sections,nextPublished,{sections,...(cur.displaySections.length>0&&sections.length>0?{published:cur.published}:{})});
 }

 return <><p className="muted">Chọn đúng vị trí hiển thị bên dưới từng món. Nổi bật chỉ hiện món được chọn; Tất cả là các món đã được xếp vị trí. Việc này không thay giá, tồn kho hoặc dữ liệu POS. Hàng đã vắng trong POS không được hiện là còn hàng.</p><label>Tìm sản phẩm<input value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Tên, mã hoặc tuổi vàng"/></label>{error&&<p className="error-box" role="alert">{error}</p>}<div className="kbl-admin-product-grid">{visible.map(p=>{const secs=productSections(p),isSaving=!!savingIds[p.id];return <article className="card" key={p.id}><button type="button" className="kbl-admin-product-photo" onClick={()=>setSelected(p.id)}>{p.imageIds?.[0]?<img src={'/api/media/'+p.imageIds[0]} alt={p.name} loading="lazy" width={320} height={320}/>:<span>Chưa đồng bộ ảnh POS</span>}</button><strong>{p.name}</strong><p className="small muted">{p.sku} · Vàng {p.purity} · {new Intl.NumberFormat('vi-VN',{maximumFractionDigits:3}).format(p.weight/3.75)} chỉ</p><p>{cash(p.price)}</p><Badge status={p.published&&p.available&&secs.length?'ready':'offline'}>{!p.available?'Không còn sẵn trong POS':!secs.length?'Chưa chọn vị trí':p.published?(isSaving?'Đang lưu…':'Đang trưng bày'):'Đang ẩn trên website'}</Badge><fieldset className="kbl-product-placement"><legend>Vị trí trưng bày</legend>{TOP_DISPLAY_SECTIONS.map(([id,label]:string[])=>{const subs=(SECTION_CHILDREN as Record<string,readonly (readonly [string,string])[]>)[id];const parentChecked=secs.includes(id)||(subs?subs.some(([cid])=>secs.includes(cid)):false);return <div key={id} className="kbl-placement-group"><label><input type="checkbox" checked={parentChecked} disabled={!p.available} onChange={e=>place(p,id,e.target.checked)}/>{label}</label>{subs&&<div className="kbl-product-placement-sub">{subs.map(([cid,clabel])=><label key={cid}><input type="checkbox" checked={secs.includes(cid)} disabled={!p.available} onChange={e=>place(p,cid,e.target.checked)}/>{clabel}</label>)}</div>}</div>;})}</fieldset><div className="row"><button type="button" className="button quiet" onClick={()=>setSelected(p.id)}>Chi tiết</button>{secs.length>0&&<button type="button" className="button secondary" disabled={!p.published&&!p.available} onClick={()=>toggle(p)}>{isSaving?'Đang lưu…':p.published?'Ẩn trưng bày':'Trưng bày lại'}</button>}</div></article>;})}</div>{rows.length>0&&<div className="row" style={{justifyContent:'space-between',marginTop:16}}><button type="button" className="button quiet" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Trang trước</button><span>{currentPage*24+1}–{Math.min((currentPage+1)*24,rows.length)} / {rows.length} sản phẩm</span><button type="button" className="button quiet" disabled={(currentPage+1)*24>=rows.length} onClick={()=>setPage(currentPage+1)}>Trang sau</button></div>}{!rows.length&&<p>Không có sản phẩm phù hợp.</p>}{detail&&<Modal title={detail.name} onClose={()=>setSelected('')}><ProductDetails product={detail}/></Modal>}</>;
}
