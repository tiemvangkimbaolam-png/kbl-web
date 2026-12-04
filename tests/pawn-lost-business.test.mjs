import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),ts=require('typescript');
const source=fs.readFileSync('pos-source/renderer.js','utf8'),ast=ts.createSourceFile('renderer.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const code=['pawnLostBusinessInfo','pawnLostDocHtml'].map(name=>ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast)).join('\n');
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function run(header={},mode='frame'){
 const record=Object.freeze({id:'TEST-ONLY',name:'KHÁCH MẪU KIỂM TRA',money:123456789,wTotal:1.25,asset:'TÀI SẢN MẪU'});
 const frame=mode==='denied'?{get contentDocument(){throw Error('unavailable');}}:mode==='missing'?null:{contentDocument:{getElementById:id=>header[id]===undefined?null:{textContent:header[id]}}};
 const context=vm.createContext({activePawnLostRecord:record,getEl:id=>id==='pawn-app-frame'?frame:null,escapeHtml,numberValue:Number,formatVND:n=>String(n)});vm.runInContext(code,context);
 return{render:()=>vm.runInContext('pawnLostDocHtml()',context),context,record};
}
test('lost declaration uses current pawn identity, without borrowing jewelry-company tax information',()=>{
 const h=run({'com-name-1-l1':'HỘ KINH DOANH CẦM ĐỒ NGUYỄN VĂN LÂM','com-addr-l1':'ĐỊA CHỈ CƠ SỞ MẪU','com-phone-l1':'ĐIỆN THOẠI MẪU'}),html=h.render();
 assert.match(html,/HỘ KINH DOANH CẦM ĐỒ NGUYỄN VĂN LÂM/);assert.match(html,/ĐỊA CHỈ CƠ SỞ MẪU/);assert.match(html,/ĐIỆN THOẠI MẪU/);assert.doesNotMatch(html,/CÔNG TY TNHH|MST: 3703496362|NGƯỜI KIỂM TRA KBL/);
 assert.match(html,/123456789/);assert.match(html,/1.25/);assert.equal(h.record.money,123456789);
});
test('lost document re-reads edited pawn headings rather than keeping a stale business snapshot',()=>{
 const header={'com-name-1-l1':'CƠ SỞ MẪU A'},h=run(header);assert.match(h.render(),/CƠ SỞ MẪU A/);header['com-name-1-l1']='CƠ SỞ MẪU B';assert.match(h.render(),/CƠ SỞ MẪU B/);assert.doesNotMatch(h.render(),/CƠ SỞ MẪU A/);
});
test('pawn header is inserted as escaped text, not executable markup',()=>{
 const h=run({'com-name-1-l1':'<img src=x onerror=alert(1)>','com-addr-l1':'A & B','com-phone-l1':'<script>test</script>'});assert.match(h.render(),/&lt;img/);assert.match(h.render(),/A &amp; B/);assert.doesNotMatch(h.render(),/<img|<script/);
});
for(const mode of ['missing','denied'])test('pawn identity remains the requested household when frame is '+mode,()=>{assert.match(run({},mode).render(),/HỘ KINH DOANH CẦM ĐỒ NGUYỄN VĂN LÂM/);});
test('empty heading uses the household fallback and old CẦM ĐÔ typo is corrected only in lost-document text',()=>{
 const header={'com-name-1-l1':'  '},h=run(header);assert.match(h.render(),/HỘ KINH DOANH CẦM ĐỒ NGUYỄN VĂN LÂM/);header['com-name-1-l1']='HỘ KINH DOANH CẦM ĐÔ NGUYỄN VĂN LÂM';assert.match(h.render(),/CẦM ĐỒ NGUYỄN/);assert.match(header['com-name-1-l1'],/CẦM ĐÔ/);
});
