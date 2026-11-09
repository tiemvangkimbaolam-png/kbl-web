'use strict';
const PRODUCT_BATCH_POLICY='available-1-to-3-v1';
function productImageCount(story){
 if(story?.productBatchPolicy!==PRODUCT_BATCH_POLICY)return 3;
 const count=story.productSnapshots?.length;
 if(!Number.isInteger(count)||count<1||count>3)throw Error('Bộ sản phẩm cần từ 1 đến 3 món đã chốt.');
 return count;
}
const productBatchLabel=count=>['','Một mẫu','Hai mẫu','Ba mẫu'][count]||'Các mẫu';
const productPhotoHoldKey=(productId,assetId)=>productId+':'+assetId;
module.exports={PRODUCT_BATCH_POLICY,productImageCount,productBatchLabel,productPhotoHoldKey};
