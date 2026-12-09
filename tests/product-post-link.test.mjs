import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {renderToStaticMarkup} from 'react-dom/server';
const {build}=createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild');
const id='eb9a3679a3cfa3f0f9fc4cf9d079d1cc';let Group;
const product=(id,sku=id)=>({id,sku,name:'Nhẫn '+sku,purity:'610',price:100,imageIds:[]});
function fixture(count){globalThis.__PRODUCT_LINK_FIXTURE={story:{kind:'product',editionAt:1796800000000,productSnapshots:Array.from({length:count},(_,i)=>({id:'p'+i}))},ready:true,products:Array.from({length:count},(_,i)=>product('p'+i,'SKU '+i)),sqlCalls:0};return globalThis.__PRODUCT_LINK_FIXTURE;}
const call=(query={},routeId=id)=>Group({params:Promise.resolve({id:routeId}),searchParams:Promise.resolve(query)});
before(async()=>{
 const replacements={
  '@/lib/kbl/store':`export const get=async()=>globalThis.__PRODUCT_LINK_FIXTURE.story;export const sql=()=>({prepare(query){if(!query.includes("stage='render' AND status='complete'"))throw Error('Missing publication gate');return {bind(id){if(id!=='${id}')throw Error('Wrong story');return {async first(){globalThis.__PRODUCT_LINK_FIXTURE.sqlCalls++;return globalThis.__PRODUCT_LINK_FIXTURE.ready?{id:'render'}:null;}}}}}});`,
  '@/lib/kbl/public-catalog':'export const publicCatalog=async()=>({products:globalThis.__PRODUCT_LINK_FIXTURE.products});',
  'next/navigation':`export function notFound(){throw Object.assign(Error('NOT_FOUND'),{code:'NOT_FOUND'})}export function redirect(destination){throw Object.assign(Error('REDIRECT'),{destination})}`,
  '@/app/components/ui':`import {createElement} from 'react';export const Brand=()=>createElement('span',null,'KBL');`
 };
 const plugin={name:'product-link-fixture',setup(b){b.onResolve({filter:/.*/},a=>{if(replacements[a.path])return {path:a.path,namespace:'fixture'};if(a.path.startsWith('@/'))return {path:['.ts','.tsx','.mjs'].map(ext=>path.resolve(a.path.slice(2)+ext)).find(file=>fs.existsSync(file))};});b.onLoad({filter:/.*/,namespace:'fixture'},a=>({contents:replacements[a.path],loader:'js'}));}};
 await build({entryPoints:['app/g/[id]/page.tsx'],bundle:true,platform:'node',format:'esm',jsx:'automatic',outfile:'.sites-runtime/product-post-link-page.mjs',external:['react','react/jsx-runtime'],plugins:[plugin]});
 Group=(await import(pathToFileURL(path.resolve('.sites-runtime/product-post-link-page.mjs')).href)).default;
});
test('one-product published post opens its canonical product and preserves tracking query',async()=>{const f=fixture(1);f.products[0].sku='KBL-KRQH54';await assert.rejects(call({utm_source:'facebook',tag:['a','b']}),e=>e.destination==='/vi/san-pham/KBL-KRQH54?utm_source=facebook&tag=a&tag=b');assert.equal(f.sqlCalls,1);});
test('two and three products remain ordered public product groups with accurate headings',async()=>{for(const count of [2,3]){const f=fixture(count);f.products.reverse();const html=renderToStaticMarkup(await call());assert(html.includes(count+' mẫu'));assert(html.includes('/vi/san-pham/SKU%200'));assert(html.indexOf('Nhẫn SKU 0')<html.indexOf('Nhẫn SKU 1'));}});
test('legacy single snapshot links work',async()=>{const f=fixture(1);f.story.productSnapshot=f.story.productSnapshots[0];delete f.story.productSnapshots;await assert.rejects(call(),e=>e.destination==='/vi/san-pham/SKU%200');});
test('unlisted or sold products show an availability notice without exposing their frozen private data',async()=>{const f=fixture(1);f.story.productSnapshots[0].sku='PRIVATE-SKU';f.products=[];const html=renderToStaticMarkup(await call());assert(html.includes('ngừng trưng bày'));assert(!html.includes('PRIVATE-SKU'));assert(!html.includes('Xem thông tin sản phẩm'));});
test('invalid IDs, nonproduct stories, empty/oversized batches and unfinished renders still fail closed',async()=>{fixture(1);await assert.rejects(call({},'invalid'),e=>e.code==='NOT_FOUND');for(const n of [0,4]){fixture(n);await assert.rejects(call(),e=>e.code==='NOT_FOUND');}fixture(1).story.kind='news';await assert.rejects(call(),e=>e.code==='NOT_FOUND');fixture(1).ready=false;await assert.rejects(call(),e=>e.code==='NOT_FOUND');});

