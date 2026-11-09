'use client';
import {useEffect,useState} from 'react';
import {cash,date} from '../ui';

// Read the existing public source; never derive the shop's prices from this quote.
export default function MarketSummary({refresh,onHistory}:{refresh:number;onHistory:()=>void}){
 const [market,setMarket]=useState<any>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{
  let active=true,pending=false;
  const controller=new AbortController();
  async function load(){
   if(pending||document.hidden)return;
   pending=true;
   try{
    const response=await fetch('/api/public/market',{signal:controller.signal});
    if(!response.ok)throw new Error('market');
    const value=await response.json();
    if(active){setMarket(value);setFailed(false);}
   }catch{if(active)setFailed(true);}finally{pending=false;}
  }
  void load();const timer=setInterval(load,60000);
  const visible=()=>{if(!document.hidden)void load();};
  document.addEventListener('visibilitychange',visible);
  return()=>{active=false;controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
 },[refresh]);
 const valid=market?.available&&Number.isFinite(market.xauUsd)&&market.xauUsd>0;
 const fx=market?.vcb;
 return <aside className="home-world" aria-label="Giá vàng thế giới và tỷ giá USD">
  <p className="home-world-label">GIÁ VÀNG THẾ GIỚI · THAM KHẢO TRỰC TIẾP</p>
  <p className="home-world-quote">{valid?'XAU/USD · $'+new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(market.xauUsd)+' / oz':'XAU/USD · Chờ cập nhật'}</p>
  <p className="home-market-time">{valid?'Nguồn hiển thị: '+market.goldUpdatedAt+'. ':''}{market?.fetchedAt?'Lấy lúc '+date(market.fetchedAt)+'. ':''}Giá tham khảo.{(market?.stale||failed)&&' Bản lưu; chưa xác nhận được cập nhật mới.'}</p>
  <div className="home-fx"><strong>Tỷ giá Vietcombank · USD bán ra</strong><p>{fx?.available?cash(fx.usdSell)+' / USD':'Chờ tỷ giá Vietcombank'}</p>{fx?.updatedAt&&<small>Thời điểm nguồn: {fx.updatedAt}{fx.stale?' · Bản lưu':''}</small>}<a href="https://www.vietcombank.com.vn/KHCN/Cong-cu-tien-ich/Ty-gia" target="_blank" rel="noreferrer">Nguồn Vietcombank ↗</a></div>
  <button type="button" onClick={onHistory} className="home-text-link">Xem chi tiết &amp; biểu đồ →</button>
 </aside>;
}
