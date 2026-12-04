'use strict';
const fs=require('node:fs'),path=require('node:path');
const {digest,fold}=require('./news/core.cjs');
const {findPhoto,freezeMedia,atomic}=require('./news/media.cjs');
const POLICY='openverse-price-v1';
function topic(text){const s=fold(text);if(/hormuz|tau |van tai|shipping|tanker/.test(s))return'shipping';if(/dau tho|gia dau|oil|petroleum/.test(s))return'oil';if(/usd|do la|dollar|ty gia/.test(s))return'usd';if(/fed|lai suat|ngan hang trung uong/.test(s))return'rates';return'economy';}
function segmentsFor(write){
 const script=write.script,claims=write.claims;if(!Array.isArray(claims)||claims.length<2||claims.length>3)throw Error('Thiếu dữ kiện tin đã duyệt.');
 const parts=[];let cursor=0;
 for(let i=0;i<claims.length;i++){
  const fact=claims[i].fact,start=script.indexOf(fact,cursor);if(start<cursor)throw Error('Không tìm thấy mốc dữ kiện trong lời đọc.');
  const prefix=script.slice(cursor,start).trim();if(prefix&&!i)parts.push({type:'context',text:prefix,topic:'economy'});
  const price=write.priceVisual?.claimIndex===i?write.priceVisual.price:null;
  if(price&&i&&prefix)throw Error('Cảnh giá phải dùng dữ kiện mở đầu đã chốt.');
  parts.push({type:price?'price':/gia vang|vang the gioi|vang giao ngay|xau/.test(fold(fact))?'missing':'context',text:i&&prefix?prefix+' '+fact:fact,topic:price?null:topic(fact),price});cursor=start+fact.length;
 }
 if(write.outlook)for(const [k,label]of Object.entries({up:'Kịch bản tăng: ',down:'Kịch bản giảm: ',watch:'Yếu tố cần theo dõi: '})){const text=label+write.outlook[k],start=script.indexOf(text,cursor);if(start<0||script.slice(cursor,start).trim())throw Error('Kịch bản khác lời đọc đã duyệt.');parts.push({type:'scenario',text,topic:null});cursor=start+text.length;}
 const suffix=script.slice(cursor).trim();if(suffix)parts.push({type:'context',text:suffix,topic:null});
 if(parts.map(p=>p.text).join(' ')!==script||parts.length>10)throw Error('Phân cảnh khác lời đọc đã duyệt.');
 return parts;
}
async function prepare({story,write,workDir,request}){
 if(story.newsVisualPolicy!==POLICY)return null;
 const root=path.join(workDir,'news-openverse'),key=digest([POLICY,story.id||story.storyId,story.editionAt,write]),frozen=path.join(root,'editions',key+'.json');
 if(fs.existsSync(frozen)){const media=JSON.parse(fs.readFileSync(frozen,'utf8'));require('./news-motion-data.cjs').checkMedia(media,write,story.editionAt,root);return {media,mediaRoot:root};}
 const segments=segmentsFor(write),photos={};
 for(const t of [...new Set(segments.filter(s=>s.type==='context').map(s=>s.topic).filter(Boolean))].slice(0,3))photos[t]=await findPhoto(t,{root,request});
 const media=freezeMedia({editionAt:story.editionAt,segments,photos});
 require('./news-motion-data.cjs').checkMedia(media,write,story.editionAt,root);
 atomic(frozen,JSON.stringify(media));return {media,mediaRoot:root};
}
module.exports={POLICY,topic,segmentsFor,prepare};
