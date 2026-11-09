import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const {showAccount}=createRequire(import.meta.url)('../windows/window-control.cjs');
test('login can show only the latest previously verified window of the requested account without touching conversation proof',()=>{
 const c1='a'.repeat(32),c2='b'.repeat(32),calls=[],ledger={get:()=>({['gemini:'+c1]:{accountId:'gemini',at:10},['gemini:'+c2]:{accountId:'gemini',at:20},['chatgpt:'+'c'.repeat(32)]:{accountId:'chatgpt',at:30},'gemini:invalid':{accountId:'gemini',at:40}})};
 const result=showAccount(ledger,'gemini',(...args)=>{calls.push(args);return{mode:'native-shown'};});assert.equal(result.mode,'native-shown');assert.equal(calls.length,1);assert.deepEqual(calls[0].slice(1),['gemini',{action:'show',claim:c2}]);
 assert.deepEqual(showAccount({get:()=>({})},'gemini',()=>{throw Error('must not show');}),{mode:'no-verified-window'});
});
