import {get,put,sql,sha,event} from './store';
import {fail} from './domain.mjs';
import {productPhotoHoldKey} from './product-batch.mjs';
// A hold affects future publication only. It cannot rename, approve or edit POS.
export async function holdProductPhoto(input:any,actor:string){
 if(typeof input?.sku!=='string'||input.sku.length>60||!input.sku.trim()||!/^[a-f0-9]{64}$/.test(input.assetId||'')||typeof input.reason!=='string'||input.reason.trim().length<10||input.reason.length>500)fail('Cần đúng mã hàng, hash ảnh và lý do giữ ảnh.',400);
 const p=await get('product','pos-'+await sha(input.sku));
 if(p?.source!=='pos'||!p.imageIds?.includes(input.assetId))fail('Ảnh không còn thuộc đúng mã hàng POS.',409);
 const asset=await sql().prepare("SELECT id FROM assets WHERE id=? AND purpose='product' AND deleted_at IS NULL AND mime LIKE 'image/%'").bind(input.assetId).first();if(!asset)fail('Chưa có ảnh gốc sản phẩm hợp lệ.',409);
 const key=productPhotoHoldKey(p.id,input.assetId),old=await get('product-photo-hold',key);
 if(old)return {held:true,idempotent:true,sku:p.sku,assetId:input.assetId};
 await put('product-photo-hold',key,{productId:p.id,sku:p.sku,assetId:input.assetId,reason:input.reason.trim(),actor,heldAt:Date.now()});
 await event('product-photo-held','Giữ ảnh khỏi lượt đăng sản phẩm mới: '+p.sku+'. '+input.reason.trim());
 return {held:true,sku:p.sku,assetId:input.assetId};
}
