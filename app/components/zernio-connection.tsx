'use client';
import {useEffect,useState} from 'react';
import {api} from './ui';

export default function ZernioConnection(){
 const [state,setState]=useState<any>(null),[accounts,setAccounts]=useState<any[]>([]),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function load(){
  try{const v=await api('admin/publication-zernio');setState(v);setSelected(v.accountId||'');}
  catch(e:any){setMessage(e.message);}
 }
 useEffect(()=>{void load();},[]);
 async function run(v:any){
  setBusy(true);setMessage('');
  try{
   const r=await api('admin/publication-zernio','POST',v);
   if(r.accounts){
    setAccounts(r.accounts);
    if(!selected&&r.accounts.length===1)setSelected(r.accounts[0].id);
   }
   await load();
   setMessage(
    v.action==='enable'?'Đã bật tự đăng TikTok công khai qua Zernio (miễn phí). Video mới sẽ tự động đăng theo lịch.'
    :v.action==='pause'?'Đã tạm tắt Zernio. Giữ nguyên các lượt đang chờ.'
    :r.accounts?.length?`Đã kết nối Zernio — tìm thấy ${r.accounts.length} tài khoản TikTok. Chọn tài khoản và bấm Bật bên dưới.`
    :'Đã lưu API key Zernio. Hãy liên kết tài khoản TikTok trong Zernio rồi bấm Đọc tài khoản.'
   );
   return true;
  }catch(e:any){setMessage(e.message);return false;}
  finally{setBusy(false);}
 }
 return <div className="notice">
  <div className="panel-head">
   <h3>TikTok tự động miễn phí qua Zernio (Khuyên dùng)</h3>
   <button className="button quiet" disabled={busy} onClick={load}>Kiểm tra Zernio</button>
  </div>
  <p className="small">Worker dựng video 9:16 (Bảng giá, Tin thị trường, Sản phẩm, Cẩm nang) → Zernio API v2 tự đăng công khai lên TikTok. Chỉ đăng video mới sau khi bật, giữ nguyên chống đăng trùng và xác nhận link TikTok thật.</p>
  <p className="small"><strong>0đ/tháng:</strong> Zernio miễn phí tối đa 2 tài khoản, không cần thẻ tín dụng, không giới hạn số bài đăng qua API.</p>
  <p><a href="https://zernio.com/dashboard" target="_blank" rel="noreferrer">Mở Zernio để kết nối TikTok và tạo API key →</a></p>
  {message&&<p role="status">{message}</p>}
  {state&&<>
   <p><strong>{state.enabled?'Đang bật tự động':state.configured?'Đã lưu API key · chưa bật':'Chưa liên kết'}</strong>{state.accountName?' · '+state.accountName:''}{state.username?' (@'+state.username+')':''}</p>
   {!state.enabled&&<form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form);if(await run({action:'save',apiKey:f.get('apiKey')}))form.reset();}}>
    <label>API key Zernio (chỉ lưu mã hóa AES-GCM)<input name="apiKey" type="password" required autoComplete="new-password" placeholder="sk_..."/></label>
    <button className="button secondary" disabled={busy}>Lưu và kiểm tra khóa</button>
   </form>}
   {state.configured&&!state.enabled&&<form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await run({action:'enable',accountId:selected,confirm:f.get('confirm')==='on',privacy:'PUBLIC_TO_EVERYONE',promotional:true,aiGenerated:f.get('aiGenerated')==='on',allowComment:f.get('comment')==='on'});}}>
    <p><button type="button" className="button quiet" disabled={busy} onClick={()=>run({action:'accounts'})}>Đọc tài khoản TikTok trong Zernio</button></p>
    <label>Đích TikTok<select required value={selected} onChange={e=>setSelected(e.target.value)}>
     <option value="">Chọn tài khoản TikTok</option>
     {accounts.map(a=><option key={a.id} value={a.id} disabled={a.status!=='connected'||a.needsReconnection}>{a.name}{a.username?' (@'+a.username+')':''}{a.needsReconnection?' · cần nối lại':''}</option>)}
    </select></label>
    <p className="small">Tự đăng công khai (Mọi người), tắt Duet và Stitch. Chỉ gắn nhãn quảng bá tự nhiên (brand_organic) cho bài Sản phẩm; bảng giá, tin thị trường &amp; cẩm nang đăng dạng tự nhiên (none) để giữ phân phối.</p>
    <label className="small"><input type="checkbox" name="comment" defaultChecked/> Cho phép bình luận</label>
    <label className="small"><input type="checkbox" name="aiGenerated"/> Gắn nhãn nội dung tạo bằng AI (chỉ bật nếu dùng ảnh/video hoàn toàn do AI vẽ; tắt cho bảng giá/POS/cảnh quay thật)</label>
    <label className="small"><input type="checkbox" name="confirm" required/> Tôi xác nhận cho phép tự đăng công khai video mới của tiệm lên TikTok qua Zernio.</label>
    <button className="button" disabled={busy||!selected}>Bật TikTok tự động qua Zernio</button>
   </form>}
   {state.enabled&&<div style={{display:'flex',gap:'10px',flexWrap:'wrap',alignItems:'center'}}>
    <button className="button secondary" disabled={busy} onClick={()=>run({action:'pause'})}>Tạm tắt nhận video mới</button>
    <span className="small">Nhãn AI: <strong>{state.aiGenerated?'Bật':'Tắt (khuyên dùng cho cảnh thật/POS)'}</strong> · Quảng bá: <strong>chỉ bài Sản phẩm</strong></span>
   </div>}
   {state.deliveries.map((d:any)=><p className="small" key={d.id}>{d.kind} · {d.status}{d.reason?' · '+d.reason:''}{d.url&&<a href={d.url} target="_blank" rel="noreferrer"> · Mở bài TikTok</a>}</p>)}
  </>}
 </div>;
}
