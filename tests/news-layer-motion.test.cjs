'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {segmentWindow,progress}=require('../windows/news-layer-motion.cjs');
const {raster,shotTransition,signature,theme}=require('../windows/news-motion-data.cjs');
test('split chart scenes preserve a single reveal timeline through overlaps, never restart at each clip',()=>{
 const shots=[{i:0,from:0,limit:96},{i:1,from:83,limit:240,price:true},{i:1,from:240,limit:400,price:true},{i:2,from:400,limit:600}];
 const a=segmentWindow(shots,1,24),b=segmentWindow(shots,2,24);assert.equal(a.start,b.start);assert.equal(a.end,b.end);assert.equal(progress(240/24-a.start,a),progress(0,b));assert.equal(progress(-10,a),0);assert.equal(progress(100,b),1);assert(progress(1,b)>progress(1,a));
});
test('chart reveal separates grid from original raster and leaves every real price point untouched',()=>{
 const price={from:100,to:400,points:[{at:100,value:4000},{at:200,value:3900},{at:300,value:3950},{at:400,value:3920}]},before=JSON.stringify(price),grid=raster(price,false),full=raster(price,true),copper=Buffer.from(theme.copper.slice(1),'hex');
 assert.equal(JSON.stringify(price),before);assert.equal(grid.body.length,full.body.length);assert.notEqual(grid.body.compare(full.body),0);
 assert.equal(grid.body.indexOf(copper),-1);assert(full.body.indexOf(copper)>0);assert.equal(signature().length,64);
});
test('price plots fade at boundaries while context switches use visible slide transitions',()=>{
 assert.equal(shotTransition([{i:0},{i:1,price:true}],1),'fade');assert.equal(shotTransition([{i:1,price:true},{i:2}],1),'fade');assert.equal(shotTransition([{i:1},{i:1}],1),'fade');assert.equal(shotTransition([{i:1},{i:2}],1),'smoothleft');assert.equal(shotTransition([{i:0},{i:1},{i:2}],2),'smoothright');
});
