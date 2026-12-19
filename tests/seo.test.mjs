import {before,test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createRequire} from 'node:module';import {DatabaseSync} from 'node:sqlite';
const {build}=createRequire(fs.realpathSync('node_modules/wrangler/package.json'))('esbuild'),db=new DatabaseSync(':memory:');let handle,read,seo,robots,map,home,llmsFull;const owner={'Content-Type':'application/json','oai-authenticated-user-id':'fixture','oai-authenticated-user-email':'vlam1881997@gmail.com'};
const seed=(kind,id,data)=>db.prepare('INSERT OR REPLACE INTO records(kind,id,data,created_at,updated_at) VALUES(?,?,?,?,?)').run(kind,id,JSON.stringify(data),Date.now(),Date.now());
async function call(route,method='GET',body,headers=owner){const r=await handle(new Request('https://kbl.test/api/'+route,{method,headers,...(body?{body:JSON.stringify(body)}:{})}));return {status:r.status,data:await r.json()};}
before(async()=>{for(const f of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8').replaceAll('--> statement-breakpoint',''));const DB={prepare(q){let a=[];const s={bind(...p){a=p;return s;},async first(){return db.prepare(q).get(...a)||null;},async all(){return{results:db.prepare(q).all(...a)};},async run(){return{meta:{changes:Number(db.prepare(q).run(...a).changes)}};}};return s;}};globalThis.__SEO_ENV={DB};const plugin={name:'env',setup(b){b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'env',namespace:'seo'}));b.onLoad({filter:/.*/,namespace:'seo'},()=>({contents:'export const env=globalThis.__SEO_ENV;'}));}};async function bundle(file,name){await build({entryPoints:[file],bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/seo-'+name+'.mjs',external:['/tien-ich/*','react-dom','react-dom/client','react','react/jsx-runtime','lucide-react','next/navigation'],plugins:[plugin]});return import(pathToFileURL(path.resolve('.sites-runtime/seo-'+name+'.mjs')).href);}
handle=(await bundle('lib/kbl/api.ts','api')).handle;read=(await bundle('lib/kbl/public-catalog.ts','catalog')).publicCatalog;seo=await bundle('lib/kbl/seo.ts','helpers');robots=(await bundle('app/robots.ts','robots')).default;map=(await bundle('app/sitemap.ts','sitemap')).default;home=(await bundle('app/page.tsx','home')).default;llmsFull=(await bundle('app/llms-full.txt/route.ts','llms-full')).GET;
seed('settings','main',{companyName:'Tiệm fixture',address:'Địa chỉ fixture',phone:'0900000000',appSecret:'PRIVATE-KEY'});for(const [id,published,available]of[['visible',true,true],['hidden',false,true],['sold',true,false]])seed('product',id,{sku:id,name:'Nhẫn '+id,published,available,purity:'610',weight:1,price:100,displaySections:['featured','ring'],source:'pos',imageIds:[],sourceCost:12345,customerPhone:'PRIVATE-PHONE',note:'PRIVATE-NOTE'});
seed('article','editorial-1',{id:'editorial-1',headline:'Cẩm nang ngành vàng · Phân biệt vàng 999.9 và 610',summary:'Hướng dẫn chọn vàng',publishedAt:Date.now(),updatedAt:Date.now()});
seed('article','auto-price-1',{id:'auto-price-1',headline:'Bảng giá vàng Kim Bảo Lâm · 08:00:36 19/12/2026',summary:'Bảng giá tự động',publishedAt:Date.now(),updatedAt:Date.now()});
seed('article','auto-prod-1',{id:'auto-prod-1',headline:'Một mẫu trang sức tại Kim Bảo Lâm · 14:00:39 16/12/2026',summary:'Bài sản phẩm tự động',publishedAt:Date.now(),updatedAt:Date.now()});
});
test('public server catalog and initial HTML contain only public products and do not leak settings or private POS fields',async()=>{const data=await read();assert.deepEqual(data.products.map(p=>p.sku),['visible']);const raw=JSON.stringify(data);for(const value of ['PRIVATE-KEY','PRIVATE-PHONE','PRIVATE-NOTE','sourceCost'])assert(!raw.includes(value));const {createElement}=await import('react'),{renderToString}=await import('react-dom/server');const html=renderToString(await home());assert(!html.includes('Khám phá trang sức Kim Bảo Lâm'));assert(!html.includes('/vi/san-pham/hidden'));assert(html.includes('JewelryStore'));assert(html.includes('59/1 Nguyễn Thị Tươi, Phường Tân Đông Hiệp, Tp. Hồ Chí Minh'));assert(!html.includes('Địa chỉ fixture'));assert(!html.includes('PRIVATE-KEY'));});
test('robots open only required public resources while private areas remain disallowed; sitemap includes real categories and omits private/TV routes',async()=>{const r=robots();assert(r.rules[0].allow.includes('/api/media/'));assert(r.rules[0].allow.includes('/api/public/catalog$'));assert(r.rules[0].disallow.includes('/api/'));const rows=await map(),urls=rows.map(r=>r.url);assert(urls.includes(seo.BASE+'/san-pham/nhan'));assert(urls.includes(seo.BASE+'/vi/san-pham/visible'));assert(!urls.some(u=>/hidden|sold|\/tv$|\/admin|\/bao-hanh\//.test(u)));});
test('metadata has consistent canonical and social image URLs; structured data escapes scripts and does not invent reviews',()=>{const m=seo.pageSEO('Tên','Mô tả','/bang-gia');assert.equal(m.alternates.canonical,seo.BASE+'/bang-gia');assert.equal(m.openGraph.url,m.alternates.canonical);const ld=seo.storeLD({name:'<script>bad</script>',address:'fixture'});assert(!seo.jsonLD(ld).includes('<script>'));assert(!JSON.stringify(ld).includes('aggregateRating'));});
test('traffic is aggregated without storing full paths, queries or visitor identifiers; private routes and arbitrary source values rejected',async()=>{const payload={event:'phone',path:'/gioi-thieu',source:'google'};assert.equal((await call('public/traffic','POST',payload,{'Content-Type':'application/json'})).status,200);await call('public/traffic','POST',payload);assert.equal((await call('admin/seo-status','GET',null,{})).status,401);const data=(await call('admin/seo-status')).data;assert.equal(data.rows[0].count,2);assert(!JSON.stringify(data.rows).includes('/gioi-thieu'));for(const patch of [{path:'/bao-hanh/SECRET'},{path:'/admin'},{path:'/khach-hang'},{source:'0900000000'},{path:'/?phone=0900000000'}])assert.equal((await call('public/traffic','POST',{...payload,...patch})).status,422);});
test('traffic accuracy: filters bots & prefetch, deduplicates daily unique visits, supports VN timezone & new public routes/AI sources',async()=>{
 const botHeaders={'Content-Type':'application/json','User-Agent':'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)','cf-connecting-ip':'66.249.66.1'};
 const headlessHeaders={'Content-Type':'application/json','User-Agent':'Mozilla/5.0 HeadlessChrome/130.0.0.0','cf-connecting-ip':'1.2.3.4'};
 const prefetchHeaders={'Content-Type':'application/json','User-Agent':'Mozilla/5.0 Chrome/130.0','Sec-Purpose':'prefetch','cf-connecting-ip':'1.2.3.5'};
 const rBot=await call('public/traffic','POST',{event:'view',path:'/bang-gia',source:'google'},botHeaders);
 const rHeadless=await call('public/traffic','POST',{event:'view',path:'/bang-gia',source:'direct'},headlessHeaders);
 const rPrefetch=await call('public/traffic','POST',{event:'view',path:'/tra-cuu',source:'direct'},prefetchHeaders);
 assert.equal(rBot.data.ignored,'bot');
 assert.equal(rHeadless.data.ignored,'bot');
 assert.equal(rPrefetch.data.ignored,'bot');

 // Real visitor daily unique visit deduplicates repeated hits from same IP+UA in same day
 const realA={'Content-Type':'application/json','User-Agent':'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15','cf-connecting-ip':'113.161.10.20'};
 const realB={'Content-Type':'application/json','User-Agent':'Mozilla/5.0 (Linux; Android 14; SM-S918B) Chrome/130.0','cf-connecting-ip':'14.161.22.33'};
 const v1=await call('public/traffic','POST',{event:'visit',path:'/tra-cuu',source:'chatgpt'},realA);
 const v1Dup=await call('public/traffic','POST',{event:'visit',path:'/bang-gia',source:'chatgpt'},realA);
 const v2=await call('public/traffic','POST',{event:'visit',path:'/chinh-sach',source:'chatgpt'},realB);
 assert.equal(v1.data.ignored,undefined);
 assert.equal(v1Dup.data.ignored,'duplicate');
 assert.equal(v2.data.ignored,undefined);

 const summary=(await call('admin/seo-status')).data;
 assert.equal(summary.timezone,'Asia/Ho_Chi_Minh');
 const chatgptVisit=summary.rows.find(r=>r.event==='visit'&&r.source==='chatgpt');
 assert.equal(chatgptVisit?.count,2,'two unique visitors recorded, F5 duplicate ignored');
 // Ensure raw IPs and paths are never leaked in traffic rows
 const serialized=JSON.stringify(summary.rows);
 assert(!serialized.includes('113.161.10.20')&&!serialized.includes('/tra-cuu')&&!serialized.includes('Googlebot'));
 // Confirm bot hits never created view rows
 assert.equal(summary.rows.find(r=>r.event==='view'&&r.source==='google'),undefined);
});
test('SEO/GEO hygiene: sitemap omits noindex /tra-cuu and auto-snapshot articles, enriches Product & JewelryStore entity, and serves llms-full.txt',async()=>{
 const rows=await map(),urls=rows.map(r=>r.url);
 assert(!urls.includes(seo.BASE+'/tra-cuu'),'noindex /tra-cuu must not be in sitemap');
 assert(urls.includes(seo.BASE+'/tin-tuc/editorial-1'),'genuine editorial article remains in sitemap');
 assert(!urls.includes(seo.BASE+'/tin-tuc/auto-price-1'),'ephemeral auto price snapshot omitted from sitemap');
 assert(!urls.includes(seo.BASE+'/tin-tuc/auto-prod-1'),'ephemeral auto product snapshot omitted from sitemap');

 assert.equal(seo.isEphemeralAutoArticle({headline:'Bảng giá vàng Kim Bảo Lâm · 08:00:36 19/12/2026'}),true);
 assert.equal(seo.isEphemeralAutoArticle({headline:'Một mẫu trang sức tại Kim Bảo Lâm · 14:00:39 16/12/2026'}),true);
 assert.equal(seo.isEphemeralAutoArticle({headline:'Cẩm nang ngành vàng · Ai quyết định giá vàng?'}),false);

 const desc=seo.productSEODescription({name:'Miếng dê 2li',sku:'KBL-KA2KW8',purity:'999.0',description:'Miếng dê 2li'},0.05);
 assert(desc.length>=60&&desc.includes('KBL-KA2KW8')&&desc.includes('999.0')&&desc.includes('Kim Bảo Lâm'));

 const ld=seo.storeLD();
 assert(ld.areaServed.includes('Dĩ An')&&ld.areaServed.includes('Bình Dương')&&ld.areaServed.includes('Ngã tư Chiêu Liêu'));
 assert(!JSON.stringify(ld).includes('aggregateRating'));

 const faqs=seo.buildGeoFaqs([]);
 assert(!faqs.some(f=>String(f.linkHref||'').endsWith('.html')),'FAQ links should not point to .html 307 redirects');

 const res=await llmsFull();
 assert.equal(res.status,200);
 assert.match(res.headers.get('content-type')||'',/text\/plain/);
 const txt=await res.text();
 assert(txt.includes('3703496362')&&txt.includes('Dĩ An')&&txt.includes('Bình Dương')&&txt.includes('Ngã tư Chiêu Liêu')&&txt.includes('/bang-gia'));
});
