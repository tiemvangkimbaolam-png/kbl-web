const {test}=require('node:test'),assert=require('node:assert/strict'),C=require('../windows/pos-contract.cjs');
const rates={price_sell_9999:12333000,price_sell_610:7670000};
const item=(type,extra={})=>({code:'FIXTURE-'+type,name:'Miếng kiểm thử',type,weightLy:5,sellWage:800000,status:'Đang bán',...extra});
const map=p=>C.inventory({mode:'snapshot',inventory:[p]},rates)[0];
test('999.0 and legacy999 use the same TCCS ratio and10000 rounding as the existing POS',()=>{for(const type of ['999.0','999']){const p=map(item(type));assert.equal(p.posGoldRate,12320000);assert.equal(p.price,1416000);assert.equal(p.posWorkmanship,800000);assert.equal(p.purity,'999.0');}});
test('999.9 alias uses the exact9999 quote, keeps POS supplied net weight and workmanship',()=>{const p=map(item('999.9',{weightLy:2,sellWage:780000}));assert.equal(p.posGoldRate,12333000);assert.equal(p.price,1026660);assert.equal(p.posDetails.netWeightChi,.02);});
test('explicit per-item quote wins,610 remains unchanged and missing base never fabricates a price',()=>{assert.equal(map(item('999.0',{priceSell:12500000})).price,1425000);assert.equal(map(item('610')).price,1183500);assert.equal(C.inventory({mode:'snapshot',inventory:[item('999.0')]},{})[0].price,null);});
