import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const {heldOwner,accountStatus}=createRequire(import.meta.url)('../windows/runtime/reopen-held.cjs');
const owner={id:'gemini-held',online:false,extensionId:'existing'},replacement={id:'chatgpt-free',online:false,extensionId:'other'};
const args=()=>({accounts:[replacement,owner],profiles:{'gemini-held':'existing-profile','chatgpt-free':'other-profile'},attempted:{},at:1000000,runs:[{jobId:'KBL-old-image',kind:'images',status:'attention',accountId:'gemini-held'}]});
test('retained image work reopens its original owner even with no fresh queued job',()=>{assert.equal(heldOwner(args()),owner);});
test('profile recovery never transfers ambiguous work or reopens live, blocked, missing or cooling-down accounts',()=>{
 for(const patch of [{online:true},{blocked:true},{extensionId:null}]){const a=args();a.accounts=[replacement,{...owner,...patch}];assert.equal(heldOwner(a),null);}
 for(const patch of [{profiles:{}},{attempted:{'gemini-held':950000}},{accounts:[replacement]}])assert.equal(heldOwner({...args(),...patch}),null);
});
test('finished runs and legacy browser consulting are not restarted by editorial recovery',()=>{
 for(const status of ['confirmed','expired']){const a=args();a.runs[0].status=status;assert.equal(heldOwner(a),null);}
 const a=args();a.runs[0]={jobId:'KBL-old-consult',kind:'write',status:'attention',accountId:owner.id};assert.equal(heldOwner(a),null);
});
test('an online account holding an ambiguous result reports attention rather than falsely working',()=>{
 const a={...owner,online:true,ready:true},r={accountId:a.id,status:'attention'};
 assert.equal(accountStatus(a,[r]),'attention');assert.equal(accountStatus(a,[{...r,status:'dispatched'}]),'working');
 assert.equal(accountStatus(a,[{...r,status:'confirmed'}]),'ready');assert.equal(accountStatus({...a,online:false},[r]),'offline');assert.equal(accountStatus({...a,blocked:true},[r]),'quota');
});
