'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
async function uploadFile({file,mime,purpose,storyId,jobId,lease,bridge}){
 const data=fs.readFileSync(file);if(data.length>20*1024*1024)throw Error('Video vượt20MB; giữ bản gốc ở Windows.');
 const hash=crypto.createHash('sha256').update(data).digest('hex'),headers={'x-kbl-job-lease':lease};
 // An upload can finish after its response is lost. Verify the owned object
 // by its bytes before retrying; this does not create a publication request.
 try{
  const known=await bridge.request('/api/worker/assets/'+hash+'?jobId='+encodeURIComponent(jobId),'GET',undefined,{...headers,_binary:true});
  if(known?.bytes){
   if(crypto.createHash('sha256').update(known.bytes).digest('hex')!==hash)throw Error('Tệp đã lưu khác hash; giữ bản gốc để kiểm tra.');
   if(known.mime&&String(known.mime).split(';')[0]!==mime)throw Error('Tệp đã lưu khác định dạng; giữ để kiểm tra.');
   return hash;
  }
 }catch(error){if(error.status!==404)throw error;}
 const result=await bridge.request('/api/worker/assets?storyId='+storyId+'&purpose='+purpose,'POST',data,{'Content-Type':mime,'x-kbl-job-id':jobId,...headers});
 if(result.assetId!==hash)throw Error('Biên nhận tệp không khớp hash nguồn.');return hash;
}
module.exports={uploadFile};
