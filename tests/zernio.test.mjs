import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceZernio,zernioCandidate,zernioTikTokUrl,zernioRequest} from '../lib/kbl/zernio-core.mjs';

const baseInput=(over={})=>({
 storyId:'story123',
 kind:'gold',
 accountId:'acc_tiktok_1',
 username:'tiemvangkimbaolam',
 editionAt:1000000,
 caption:'Bảng giá vàng Kim Bảo Lâm hôm nay #GiaVang',
 externalId:'kbl:story123',
 idempotencyKey:'kbl-tiktok-story123',
 mediaUrl:'https://tiemvangkimbaolam.id.vn/api/publishing-media/'+'a'.repeat(64),
 allowComment:true,
 aiGenerated:false,
 ...over
});

test('Zernio posts once with Idempotency-Key + v2 TikTok platformOptions, polls until TikTok URL resolves',async()=>{
 const calls=[],checkpoints=[];
 let now=1005000,resolveUrl=false;
 const io={
  now:()=>now,
  async checkpoint(s){checkpoints.push(structuredClone(s));},
  async request(path,opts={}){
   calls.push({path,opts});
   if(path==='/posts'&&opts.method==='POST'){
    const body=JSON.parse(opts.body);
    assert.equal(opts.headers['Idempotency-Key'],'kbl-tiktok-story123');
    assert.equal(body.publishNow,true);
    assert.equal(body.externalId,'kbl:story123');
    assert.equal(body.mediaItems[0].type,'video');
    assert.equal(body.platforms[0].platform,'tiktok');
    assert.equal(body.platforms[0].accountId,'acc_tiktok_1');
    assert.equal(body.platforms[0].platformOptions.privacyLevel,'PUBLIC_TO_EVERYONE');
    assert.equal(body.platforms[0].platformOptions.commercialContentType,'none');
    assert.equal(body.platforms[0].platformOptions.videoMadeWithAi,false);
    assert.equal(body.platforms[0].platformOptions.contentPreviewConfirmed,true);
    assert.equal(body.platforms[0].platformOptions.expressConsentGiven,true);
    assert.equal(body.platforms[0].platformOptions.allowComment,true);
    assert.equal(body.platforms[0].platformOptions.allowDuet,false);
    assert.equal(body.platforms[0].platformOptions.allowStitch,false);
    return {id:'post_z_1',status:'published',platforms:[{platform:'tiktok',accountId:'acc_tiktok_1',status:'published',platformPostUrl:null}]};
   }
   if(path==='/posts/post_z_1'){
    return {id:'post_z_1',status:'published',platforms:[{platform:'tiktok',accountId:'acc_tiktok_1',status:'published',platformPostUrl:resolveUrl?'https://www.tiktok.com/@tiemvangkimbaolam/video/7488888888888888888?is_from_webapp=1':null}]};
   }
   throw Error('unexpected '+path);
  }
 };
 const state={phase:'ready'};
 await advanceZernio(state,baseInput(),io);
 assert.equal(state.phase,'verify');
 assert.equal(state.postId,'post_z_1');
 assert.equal(checkpoints[0].phase,'sending');
 // Still waiting for TikTok URL
 now+=60000;
 await advanceZernio(state,baseInput(),io);
 assert.equal(state.phase,'verify');
 // URL arrives on next poll
 resolveUrl=true;
 now+=60000;
 await advanceZernio(state,baseInput(),io);
 assert.equal(state.phase,'complete');
 assert.equal(state.externalId,'7488888888888888888');
 assert.equal(state.url,'https://www.tiktok.com/@tiemvangkimbaolam/video/7488888888888888888');
 // Idempotent no-op after completion
 await advanceZernio(state,baseInput(),io);
 assert.equal(calls.filter(c=>c.opts.method==='POST').length,1);
});

test('lost POST /posts response is held and reconciled read-only via externalId without posting twice',async()=>{
 const calls=[];
 const state={phase:'ready'};
 const io={
  now:()=>1010000,
  async checkpoint(){},
  async request(path,opts={}){
   calls.push({path,opts});
   if(opts.method==='POST')throw Error('network timeout');
   if(path.startsWith('/posts?externalId=')){
    return {data:[{id:'post_recovered',externalId:'kbl:story123',status:'published',platforms:[{platform:'tiktok',accountId:'acc_tiktok_1',status:'published',platformPostUrl:'https://www.tiktok.com/@tiemvangkimbaolam/video/999888777'}]}]};
   }
   throw Error('unexpected '+path);
  }
 };
 await advanceZernio(state,baseInput(),io);
 assert.equal(state.phase,'attention');
 assert.equal(state.operation,'publish');
 await advanceZernio(state,baseInput(),io);
 assert.equal(state.phase,'complete');
 assert.equal(state.externalId,'999888777');
 assert.equal(calls.filter(c=>c.opts.method==='POST').length,1);
});

test('expired gold (>2h) never sends to Zernio, product uses brand_organic, and invalid TikTok URLs are rejected',async()=>{
 const state={phase:'ready'};
 let called=false;
 await advanceZernio(state,baseInput({editionAt:1000}),{now:()=>1000+121*60000,checkpoint:async()=>{},request:async()=>{called=true;}});
 assert.equal(state.phase,'expired');
 assert.equal(called,false);
 // Product video gets commercialContentType=brand_organic
 let productBody=null;
 await advanceZernio({phase:'ready'},baseInput({kind:'product',storyId:'prod1',aiGenerated:false}),{
  now:()=>1005000,
  checkpoint:async()=>{},
  request:async(_p,o)=>{productBody=JSON.parse(o.body);return {id:'zp_prod',status:'published',platforms:[{platform:'tiktok',accountId:'acc_tiktok_1',status:'published',platformPostUrl:'https://www.tiktok.com/@tiemvangkimbaolam/video/555666777'}]};}
 });
 assert.equal(productBody.platforms[0].platformOptions.commercialContentType,'brand_organic');
 assert.equal(productBody.platforms[0].platformOptions.videoMadeWithAi,false);
 assert.equal(zernioTikTokUrl('https://evil.test/@tiemvangkimbaolam/video/123','tiemvangkimbaolam'),null);
 assert.equal(zernioTikTokUrl('https://www.tiktok.com/@otheraccount/video/123','tiemvangkimbaolam'),null);
 assert.equal(zernioTikTokUrl('https://www.tiktok.com/@tiemvangkimbaolam/video/notdigits','tiemvangkimbaolam'),null);
 assert.deepEqual(zernioTikTokUrl('https://www.tiktok.com/@TiemVangKimBaoLam/video/123456','tiemvangkimbaolam'),{externalId:'123456',url:'https://www.tiktok.com/@TiemVangKimBaoLam/video/123456'});
});

test('zernioCandidate enforces activation watermark and freshness per kind (2h gold window)',()=>{
 const at=2000000000;
 assert.equal(zernioCandidate({variant:'video',kind:'gold',assetIds:['a'],editionAt:at-60000},at-120000,at),true);
 assert.equal(zernioCandidate({variant:'video',kind:'gold',assetIds:['a'],editionAt:at-45*60000},at-60*60000,at),true);
 assert.equal(zernioCandidate({variant:'video',kind:'gold',assetIds:['a'],editionAt:at-180000},at-120000,at),false);
 assert.equal(zernioCandidate({variant:'video',kind:'gold',assetIds:['a'],editionAt:at-125*60000},at-180*60000,at),false);
 assert.equal(zernioCandidate({variant:'video',kind:'guide',assetIds:['a'],editionAt:at-3600000},at-7200000,at),true);
 assert.equal(zernioCandidate({variant:'images',kind:'gold',assetIds:['a'],editionAt:at-1000},at-120000,at),false);
});

test('zernioRequest uses Workers-compatible redirect:manual, refuses 3xx and sanitizes errors',async()=>{
 await assert.rejects(zernioRequest('/evil',{},async()=>Response.json({})),/Đường dẫn Zernio/);
 await assert.rejects(zernioRequest('/accounts',{},async(_u,o)=>{assert.equal(o.redirect,'manual');return new Response(null,{status:302,headers:{location:'https://evil.test'}});}),err=>{
  assert.equal(err.status,502);
  assert.equal(err.httpStatus,302);
  return true;
 });
 await assert.rejects(zernioRequest('/accounts',{},async(_u,o)=>{assert.equal(o.redirect,'manual');return new Response(JSON.stringify({message:'Invalid Bearer sk_secret_123'}),{status:401});}),err=>{
  assert.equal(err.status,409);
  assert.equal(err.httpStatus,401);
  assert.equal(err.message.includes('sk_secret_123'),false);
  return true;
 });
});
