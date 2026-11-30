import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advancePubler,publerCandidate,publerReceipt,publerRequest} from '../lib/kbl/publer-core.mjs';
const now=1806552000000;
const input={storyId:'a'.repeat(32),kind:'news',accountId:'fixture-account',caption:'Bản tin fixture #KBLfixture',marker:'#KBLfixture',editionAt:now,allowComment:true};
const media={id:'fixture-media',type:'video',path:'https://media.publer.test/fixture.mp4',thumbnail:'https://media.publer.test/fixture.jpg'};
const row={id:'post-in-publer',network:'tiktok',account_id:input.accountId,state:'published',text:input.caption,post_link:'https://www.tiktok.com/@fixture/video/123456789'};
function io(responses){const calls=[],checkpoints=[];return{calls,checkpoints,now:()=>now,readVideo:async()=>new Uint8Array([1,2,3]),checkpoint:async s=>checkpoints.push(structuredClone(s)),request:async(path,options)=>{calls.push({path,options});const r=responses.shift();if(r instanceof Error)throw r;return r;}};}
test('Publer uploads once, sends actual video with AI/promotional options, then requires native TikTok receipt',async()=>{
 const s={phase:'ready'},t=io([media,{job_id:'job-fixture'},{data:{status:'complete'}},{posts:[]},{data:{status:'complete'}},{posts:[row]}]);
 await advancePubler(s,input,t);assert.equal(s.phase,'media');assert.equal(t.calls[0].options.body.get('file').type,'video/mp4');
 await advancePubler(s,input,t);assert.equal(s.phase,'job');const p=JSON.parse(t.calls[1].options.body).bulk.posts[0];
 assert.equal(p.accounts.length,1);assert.equal(p.networks.tiktok.details.promotional,true);assert.equal(p.networks.tiktok.details.ai_generated,true);assert.equal(p.networks.tiktok.details.paid,false);assert.equal(p.networks.tiktok.details.reminder,false);
 await advancePubler(s,input,t);assert.equal(s.phase,'job');assert.equal(s.externalId,undefined);
 await advancePubler(s,input,t);assert.equal(s.phase,'complete');assert.equal(s.externalId,'123456789');
 await advancePubler(s,input,t);assert.equal(t.calls.filter(c=>c.options?.method==='POST').length,2);
 assert.ok(t.checkpoints.some(c=>c.phase==='sending'&&c.operation==='publish'));
});
test('lost publish response is held and reconciled read-only, never posted twice',async()=>{
 const s={phase:'media',...media,mediaId:media.id,mediaPath:media.path,createdAt:now},t=io([Error('secret fixture-key'),{posts:[row]}]);
 await advancePubler(s,input,t);assert.equal(s.phase,'attention');assert.equal(JSON.stringify(s).includes('fixture-key'),false);
 await advancePubler(s,input,t);assert.equal(s.phase,'complete');assert.equal(t.calls.filter(c=>c.options?.method==='POST').length,1);
});
test('restart in publishing checkpoint never repeats mutation',async()=>{
 const s={phase:'sending',operation:'publish',createdAt:now},t=io([{posts:[]}]);await advancePubler(s,input,t);assert.equal(s.phase,'attention');assert.equal(t.calls.length,1);assert.equal(t.calls[0].options,undefined);
});
test('ambiguous upload remains held and does not import another copy',async()=>{
 const s={phase:'ready'},t=io([Error('timeout')]);await advancePubler(s,input,t);await advancePubler(s,input,t);assert.equal(s.phase,'attention');assert.equal(t.calls.length,1);
});
test('expired gold is never sent to publishing even after media upload',async()=>{
 const s={phase:'media',mediaId:media.id,mediaPath:media.path},t=io([]);await advancePubler(s,{...input,kind:'gold',editionAt:now-300001},t);assert.equal(s.phase,'expired');assert.equal(t.calls.length,0);
});
test('queued or wrong-account links, reminders, ambiguous duplicates cannot create a receipt',async()=>{
 for(const patch of [{state:'scheduled'},{account_id:'other'},{text:'other'},{network:'facebook'},{post_link:'https://app.publer.com/posts/id'},{post_link:'https://www.tiktok.com/@fixture/video/123?token=secret'}])assert.equal(publerReceipt({...row,...patch},input),null);
 assert.equal(publerReceipt(row,{...input,username:'other'}),null);
 const s={phase:'verify',createdAt:now},t=io([{posts:[row,row]}]);await advancePubler(s,input,t);assert.equal(s.phase,'attention');assert.equal(s.externalId,undefined);
});
test('provider read failure keeps job for later; successful job is not itself proof of posting',async()=>{
 const s={phase:'job',jobId:'job-fixture',createdAt:now},t=io([Error('read unavailable'),{data:{status:'complete'}},{posts:[]}]);await assert.rejects(advancePubler(s,input,t));assert.equal(s.phase,'job');await advancePubler(s,input,t);assert.equal(s.phase,'job');assert.equal(s.externalId,undefined);
});
test('activation watermark excludes old prices and future/outdated prepared pointers',()=>{
 const p={kind:'gold',variant:'video',assetIds:['fixture'],editionAt:now};assert.equal(publerCandidate(p,now-100,now),true);
 for(const v of [{...p,editionAt:now-300001},{...p,editionAt:now+1},{...p,variant:'images'},{...p,assetIds:[]}])assert.equal(publerCandidate(v,now-100,now),false);
 assert.equal(publerCandidate(p,now+1,now),false);
});
test('Publer API request fixes host, refuses redirects and sanitizes rejection bodies',async()=>{
 let seen;await assert.rejects(publerRequest('/accounts',{headers:{Authorization:'SECRET'}},async(u,o)=>{seen={u,o};return new Response('SECRET',{status:403});}),e=>e.httpStatus===403&&!e.message.includes('SECRET'));
 assert.equal(seen.u,'https://app.publer.com/api/v1/accounts');assert.equal(seen.o.redirect,'error');
 await assert.rejects(publerRequest('https://evil.test/'));assert.equal(await publerRequest('/accounts',{},async()=>Response.json([])).then(x=>x.length),0);
});
