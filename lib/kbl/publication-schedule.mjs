export const CADENCE_POLICY='scheduled-and-events-v1';
export const GOLD_TIMES=['08:00','13:00','19:30'];
export const PRODUCT_CHANNELS=['facebook','instagram','threads','youtube','tiktok','telegram','zalo'];
export const PRODUCT_TIMES=['09:00','10:00','11:00','14:00','15:00','16:00','17:00'];
export function vietnamClock(at){const d=new Date(Number(at)+7*3600000);return {day:d.toISOString().slice(0,10),minute:d.getUTCHours()*60+d.getUTCMinutes(),dayIndex:Math.floor(d.getTime()/86400000)};}
export function dueTime(at,times,window=15){const c=vietnamClock(at);return times.find(t=>{const [h,m]=t.split(':').map(Number);return c.minute>=h*60+m&&c.minute<h*60+m+window;})||null;}
export function productDue(cfg,at){
 if(cfg.publicationCadence!==CADENCE_POLICY)return null;
 const c=vietnamClock(at),rotation=cfg.productCadence==='rotate-daily',i=rotation?((c.dayIndex%7)+7)%7:PRODUCT_TIMES.findIndex(t=>dueTime(at,[t])!==null);
 if(i<0||rotation&&!dueTime(at,['10:00']))return null;
 const platform=PRODUCT_CHANNELS[i];
 if(cfg.publicationAutomation?.[platform]!==true||!cfg.publicationConnections?.[platform])return null;
 return {platform,day:c.day,time:rotation?'10:00':PRODUCT_TIMES[i],slot:c.day+':'+platform};
}
