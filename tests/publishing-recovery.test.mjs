import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recoverableFacebookDraft,advancePublication,providerRequest} from '../lib/kbl/publishing-core.mjs';
const now=2*86400000,story={kind:'gold'};
const pending=()=>({platform:'facebook',variant:'images',formatVersion:2,imageUrls:['https://shop.test/api/publishing-media/old'],state:{phase:'attention',sendingAt:1,reason:'Chưa rõ nền tảng đã nhận. Không tự gửi lại.'}});
test('legacy first unpublished Facebook photo can be distinguished from a public submission',()=>{
 assert.equal(recoverableFacebookDraft(pending(),story,now),true);
 for(const change of [{photoIds:['photo']},{publishedId:'post'},{externalId:'post'},{remoteId:'remote'},{url:'https://facebook.test/post'},{operation:'facebook-public-feed'},{draftRecovery:{at:5}}])assert.equal(recoverableFacebookDraft({...pending(),state:{...pending().state,...change}},story,now),false);
 for(const change of [{platform:'instagram'},{variant:'video'},{formatVersion:1},{imageUrls:['a','b']}])assert.equal(recoverableFacebookDraft({...pending(),...change},story,now),false);
 assert.equal(recoverableFacebookDraft(pending(),{kind:'news'},now),false);
 assert.equal(recoverableFacebookDraft(pending(),story,100),false);
});
test('unpublished photo operation is saved before network, public feed never follows an ambiguous photo response',async()=>{
 const calls=[],saved=[],state={phase:'ready'},input={platform:'facebook',targetId:'page',token:'private',graphVersion:'v26.0',mediaType:'images',imageUrls:['https://shop.test/image'],caption:'Frozen caption'};
 const io={now:()=>10,checkpoint:async s=>saved.push(structuredClone(s)),request:async(url,o)=>{assert.equal(saved.at(-1).operation,'facebook-unpublished-photo');assert.equal(saved.at(-1).phase,'sending');calls.push(url);assert.equal(o.body.get('published'),'false');throw Error('lost response');}};
 await advancePublication(state,input,io);await advancePublication(state,input,io);
 assert.equal(state.phase,'attention');assert.equal(calls.length,1);assert(calls[0].endsWith('/photos'));assert.equal(state.operation,'facebook-unpublished-photo');
});
test('Graph rejection records only numeric diagnostics; transport/5xx/redirect remain ambiguous',async()=>{
 const url='https://graph.facebook.com/v26.0/page/photos';
 const rejected=await providerRequest(url,{},async()=>Response.json({error:{code:190,error_subcode:463,message:'private TOKEN'}},{status:400})).catch(e=>e);
 assert.equal(rejected.providerRejected,true);assert.equal(rejected.providerCode,190);assert.equal(rejected.message.includes('TOKEN'),false);
 const state={};await advancePublication(state,{platform:'facebook',targetId:'p',token:'t',graphVersion:'v26.0',mediaType:'images',imageUrls:['https://shop.test/a']},{now:()=>10,checkpoint:async()=>{},request:async()=>{throw rejected;}});
 assert.deepEqual(state.rejection,{httpStatus:400,code:190,subcode:463});assert.match(state.reason,/từ chối/);
 for(const status of [302,500]){const e=await providerRequest(url,{},async()=>Response.json({error:{code:190,message:'private'}},{status})).catch(e=>e);assert.equal(e.providerRejected,false);}
});
