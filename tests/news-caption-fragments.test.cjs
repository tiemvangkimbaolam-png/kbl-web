const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),captions=require('../windows/runtime/kbl-bulletin-captions.js');
const file=path.join(os.tmpdir(),'kbl-caption-fragments-'+process.pid+'.mp3');process.on('exit',()=>{try{fs.unlinkSync(file+'.json')}catch{}});
test('numeric speech fragments retain exact original characters and service boundaries',()=>{fs.writeFileSync(file+'.json',JSON.stringify([{part:'Lãi',start:0,end:300},{part:'4%-',start:400,end:600},{part:'4.',start:620,end:900},{part:'25%.',start:920,end:1200}]));assert.deepEqual(captions.read(file,'Lãi 4%-4.25%.',2),[{text:'Lãi',start:0,end:.3},{text:'4%-4.25%.',start:.4,end:1.2}]);});
test('different numbers, missing fragments and invalid service times stay rejected',()=>{for(const rows of [[{part:'4%-4.29%.',start:0,end:900}],[{part:'4%-4.',start:0,end:900}],[{part:'4%-4.25%.',start:1000,end:900}]]){fs.writeFileSync(file+'.json',JSON.stringify(rows));assert.deepEqual(captions.read(file,'4%-4.25%.',2),[]);}});
test('fromBoundaries aligns multi-word Edge TTS spans, split numbers and standalone punctuation',()=>{
 const text='Giá giảm từ 3.731,24 đến 3.725,32 USD/oz — lãi suất 4%-4.25%.';
 const rows=[
  {part:'Giá',start:100,end:300},{part:'giảm',start:300,end:500},{part:'từ',start:500,end:700},
  {part:'3.731,24',start:700,end:1500},{part:'đến',start:1500,end:1700},
  {part:'3.725,32 USD/oz',start:1700,end:3200},
  {part:'lãi',start:3300,end:3500},{part:'suất',start:3500,end:3700},
  {part:'4%',start:3700,end:4000},{part:'4.25%',start:4000,end:4600}
 ];
 const aligned=captions.fromBoundaries(rows,text);
 assert.equal(aligned.find(x=>x.part.includes('USD/oz')).start,1700);
 assert.equal(aligned.find(x=>x.part.includes('USD/oz')).end,3200);
 assert.equal(aligned.at(-1).part,'4%-4.25%.');
 assert.equal(aligned.at(-1).start,3700);
 assert.equal(aligned.at(-1).end,4600);
 fs.writeFileSync(file+'.json',JSON.stringify(aligned));
 const readBack=captions.read(file,text,6);
 assert.equal(readBack.map(x=>x.text).join(' '),text);
});
test('fromBoundaries rejects mismatched numbers, missing or extra words and invalid times',()=>{
 assert.throws(()=>captions.fromBoundaries([{part:'3.725,99 USD/oz',start:100,end:900}],'3.725,32 USD/oz'),/CAPTION_BOUNDARY_INVALID/);
 assert.throws(()=>captions.fromBoundaries([{part:'3.725,32',start:100,end:900}],'3.725,32 USD/oz'),/CAPTION_BOUNDARY_INVALID/);
 assert.throws(()=>captions.fromBoundaries([{part:'Vàng',start:100,end:400},{part:'dư',start:400,end:700}],'Vàng'),/CAPTION_BOUNDARY_INVALID/);
 assert.throws(()=>captions.fromBoundaries([{part:'Vàng',start:500,end:400}],'Vàng'),/CAPTION_BOUNDARY_INVALID/);
});
