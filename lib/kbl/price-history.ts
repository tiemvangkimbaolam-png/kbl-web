import * as S from './store';
import {readShopPrices} from './shop-prices';
import {readWorldMarket} from './market.mjs';
import {displayGoldPrices} from './display-prices.mjs';

function vnParts(at:number){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(at));
 const v=(key:string)=>parts.find(p=>p.type===key)?.value||'';
 return {date:v('year')+'-'+v('month')+'-'+v('day'),hour:Number(v('hour')),minute:Number(v('minute'))};
}

export async function recordShopHistorySnapshot(at=Date.now(),preferAnchorUpdate=false){
 const {date,hour}=vnParts(at);
 const shop=await readShopPrices();
 const rows=displayGoldPrices(shop.prices.filter((p:any)=>!p.stale&&at-p.capturedAt<1800000&&p.capturedAt<=at+60000));
 if(rows.length!==3||!rows.every((r:any)=>r.buy>0&&r.sell>=r.buy))return false;
 const payload={date,at,rows:rows.map((r:any)=>({code:r.code||r.id.replace(/^(pos|cloud)-/,''),label:r.label,buy:r.buy,sell:r.sell,unit:r.unit,observedAt:r.capturedAt})),anchor:hour===13?'13:00 Asia/Ho_Chi_Minh':'daily Asia/Ho_Chi_Minh'};
 if(preferAnchorUpdate||hour===13){
  await S.sql().prepare("INSERT INTO records(kind,id,data,created_at,updated_at) VALUES('history-vn',?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,version=records.version+1,updated_at=excluded.updated_at WHERE COALESCE(json_extract(records.data,'$.anchor'),'')<>'13:00 Asia/Ho_Chi_Minh' OR ?=1").bind(date,JSON.stringify(payload),at,at,hour===13?1:0).run();
 }else{
  await S.sql().prepare("INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) VALUES('history-vn',?,?,?,?)").bind(date,JSON.stringify(payload),at,at).run();
 }
 return true;
}

export async function capturePriceHistory(at=Date.now(),{housekeeping=true}={}){
 const {hour,minute}=vnParts(at);
 if(minute%5===0){
  const market=await readWorldMarket();const observed=Date.parse(market?.fetchedAt||'');
  if(market.available&&!market.stale&&Math.abs(at-observed)<300000){
   const id=String(Math.floor(at/300000));
   await S.sql().prepare("INSERT OR IGNORE INTO records(kind,id,data,created_at,updated_at) VALUES('history-world',?,?,?,?)").bind(id,JSON.stringify({at:observed,xauUsd:market.xauUsd,source:market.source}),at,at).run();
  }
  // Ensure daily shop history is captured whenever shop prices are fresh during business hours, with priority update at 13:00.
  if(hour>=7&&hour<=21){
   await recordShopHistorySnapshot(at,hour===13&&minute<15).catch(()=>{});
  }
 }
 if(housekeeping){
  await S.sql().prepare("DELETE FROM records WHERE kind='customer-rate' AND created_at<?").bind(at-86400000).run();
  // Keep world points bounded; VN daily history is compact.
  await S.sql().prepare("DELETE FROM records WHERE kind='history-world' AND created_at<?").bind(at-30*86400000).run();
 }
}

export async function readPriceHistory(days=7,series='all'){
 if(!['all','vn','world'].includes(series))throw Object.assign(Error('Loại lịch sử chưa hợp lệ.'),{status:400});
 const cutoff=Date.now()-Math.min(30,Math.max(1,Number.isFinite(days)?days:7))*86400000;
 // A VN chart needs at most 30 daily points, not thousands of world-price points.
 const where=series==='all'?"kind IN ('history-vn','history-world')":"kind=?";
 const args=series==='all'?[cutoff]:[series==='vn'?'history-vn':'history-world',cutoff];
 const rows=await S.sql().prepare(`SELECT kind,id,data FROM records WHERE ${where} AND created_at>=? ORDER BY created_at LIMIT 10000`).bind(...args).all<any>();
 return{vietnam:rows.results.filter(x=>x.kind==='history-vn').map(x=>JSON.parse(x.data)),world:rows.results.filter(x=>x.kind==='history-world').map(x=>JSON.parse(x.data)),anchor:'13:00 Asia/Ho_Chi_Minh'};
}
