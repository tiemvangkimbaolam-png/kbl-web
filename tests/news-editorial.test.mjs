import {test} from 'node:test';
import assert from 'node:assert/strict';
import {editorialBrief,editorialInstructions,editorialImpact,NEWS_CATEGORIES,NEWS_EDITORIAL_POLICY,officialReleaseFor,priceShock} from '../lib/kbl/news-editorial.mjs';
import {parseBls,parseBea,easternStamp} from '../lib/kbl/news-calendar.mjs';
import {priceReference} from '../lib/kbl/news-visual-core.mjs';
import {advancePublication} from '../lib/kbl/publishing-core.mjs';
const at=Date.parse('2026-12-23T13:30:00Z'),url='https://giavang.org/the-gioi/';
test('newsroom defines eight topics and distinct assignments without enabling TikTok or billing',()=>{
 assert.equal(NEWS_CATEGORIES.length,8);
 for(const mode of ['daily-digest','weekly-outlook','event-preview','event-followup','market-impact','price-move']){
  const brief=editorialBrief(mode);assert.equal(brief.policy,NEWS_EDITORIAL_POLICY);assert(brief.assignment.length>80);assert.match(brief.quality,/TikTok\/Publer vẫn tắt/);
  assert.match(editorialInstructions({newsEditorialPolicy:NEWS_EDITORIAL_POLICY,newsMode:mode,newsEditorialBrief:brief}),/QUY TẮC BIÊN TẬP/);
 }
 assert.equal(editorialInstructions({newsMode:'daily-digest'}),'');assert.throws(()=>editorialBrief('random'));
});
test('impact classification includes inflation, labour, policy, demand and sharp moves, excluding unrelated products',()=>{
 for(const [title,key] of [['Producer Price Index released','ppi'],['Personal Income and Outlays, November','pce'],['GDP, (Second Estimate)','gdp'],['Job Openings and Labor Turnover Survey','jolts'],['FOMC statement issued','fed'],['Giá vàng tăng vọt','gold-rally'],['Giá vàng lao dốc','gold-drop'],['Dự thảo nghị định về vàng','vietnam-gold-policy'],['Ngân hàng trung ương mua vàng','gold-demand']])assert.equal(editorialImpact(title),key,title);
 assert.equal(editorialImpact('Trang sức mới đẹp nhất'),null);
});
test('post-event evidence requires exact agency, release path, release subject and released timestamp',()=>{
 const e={type:'pce',at},r={title:'Personal Income and Outlays, November 2026',publishedAt:at,url:'https://www.bea.gov/news/2026/personal-income-and-outlays-november-2026'};
 assert.equal(officialReleaseFor(e,[r],at-1),null);assert.equal(officialReleaseFor(e,[r],at+1000),r);
 for(const bad of [{...r,publishedAt:at-1},{...r,publishedAt:at+2000},{...r,url:'https://bea.gov.evil.test/news/fake'},{...r,url:'https://www.bea.gov/news/schedule'},{...r,title:'PCE by State'}])assert.equal(officialReleaseFor(e,[bad],at+1000),null);
 assert.equal(officialReleaseFor({type:'gdp',at},[{...r,title:'GDP, (Second Estimate) and Corporate Profits'}],at+1000)?.title,'GDP, (Second Estimate) and Corporate Profits');
});
test('BLS calendar parses PPI and JOLTS, respects DST and cancelled events',()=>{
 const event=(id,title,stamp,extra='')=>`BEGIN:VEVENT\nUID:${id}\nSUMMARY:${title}\nDTSTART;TZID=America/New_York:${stamp}\n${extra}END:VEVENT\n`;
 const ics='BEGIN:VCALENDAR\n'+event('ppi-fixture','Producer Price Index','20261210T083000')+event('jobs-fixture','Job Openings and Labor Turnover Survey','20260710T100000')+event('cancel-fixture','Consumer Price Index','20261210T083000','STATUS:CANCELLED\n')+'END:VCALENDAR';
 const events=parseBls(ics);assert.equal(events.length,2);assert.equal(events[0].type,'ppi');assert.equal(events[0].at,Date.parse('2026-12-10T13:30:00Z'));assert.equal(events[1].at,Date.parse('2026-07-10T14:00:00Z'));assert.equal(easternStamp('20260308T023000'),null);
});
test('BEA calendar keeps national PCE/GDP but not county/state aggregates and does not invent missing times',()=>{
 const row=(title,day='December 23',clock='8:30 AM')=>`<tr><td><div class="release-date">${day}</div><small>${clock}</small></td><td class="release-title views-field">${title}</td></tr>`;
 const html='<table id="release-schedule-table"><th>Year 2026</th>'+row('GDP by County and Personal Income by County, 2025')+row('GDP (Third Estimate), Industries, Corporate Profits, State GDP, and State Personal Income, 3rd Quarter 2026')+row('Personal Income and Outlays, November 2026')+row('Real Personal Consumption Expenditures by State')+row('Personal Income and Outlays','December 24','')+'</table>';
 const events=parseBea(html);assert.deepEqual(events.map(e=>e.type),['gdp','pce']);assert(events.every(e=>e.at===at));assert.deepEqual(parseBea(html.replace('Year 2026','Year unknown')),[]);
});
function series(minutes=120,change=-2){return Array.from({length:minutes/5+1},(_,i)=>({at:at-minutes*60000+i*300000,xauUsd:4000*(1+change/100*i/(minutes/5)),source:url}));}
test('price trigger rejects stale, future, sparse, gapped or wrong-source data and quiet market',()=>{
 assert.equal(priceShock(series(120,0.1),at),null);
 assert.equal(priceShock(series(),at+11*60000),null);
 assert.equal(priceShock(series().map(p=>({...p,source:'https://fake.test'})),at),null);
 assert.equal(priceShock(series().filter((_,i)=>i%3===0),at),null);
 assert.equal(priceShock([series()[0],series().at(-1)],at),null);
 assert.equal(priceShock(series().map(p=>({...p,at:p.at+86400000})),at),null);
});
test('sharp-move chart uses exact trigger interval, preserving existing one-hour chart default',()=>{
 const rows=series(30,-1.3),signal=priceShock(rows,at);assert.equal(signal.direction,-1);assert.equal(signal.minutes,30);assert.equal(signal.from,rows[0].at);assert.equal(signal.to,rows.at(-1).at);
 assert.equal(priceReference(rows,at),null);
 const ref=priceReference(rows,at,20*60000);assert.equal(ref.price.direction,signal.direction);assert.equal(ref.price.points[0].value,signal.first);assert.equal(ref.price.points.at(-1).value,signal.last);
 assert.equal(priceShock(series(120,2),at).direction,1);
});
test('event expiry stops new posts and uploads but preserves unknown sends and permits read-only receipt lookup',async()=>{
 const input={platform:'instagram',token:'FIXTURE',targetId:'fixture',graphVersion:'v25.0',expiresAt:at-1};
 const calls=[],checkpoints=[],io={now:()=>at,checkpoint:async s=>checkpoints.push(s),request:async(url,opts)=>{calls.push({url,...opts});return {status_code:'FINISHED',id:'published-fixture',permalink:'https://www.instagram.com/reel/fixture/'};},readVideo:async()=>{throw Error('no upload');}};
 for(const phase of ['ready','session']){const state={phase};await advancePublication(state,input,io);assert.equal(state.phase,'expired');}assert.equal(calls.length,0);
 const unknown={phase:'sending',remoteId:'unknown'};await advancePublication(unknown,input,io);assert.equal(unknown.phase,'attention');assert.equal(unknown.remoteId,'unknown');
 const container={phase:'container',remoteId:'draft-fixture'};await advancePublication(container,input,io);assert.equal(container.phase,'expired');assert(calls.every(c=>!c.method||c.method==='GET'));
 const receipt={phase:'permalink',publishedId:'published-fixture'};await advancePublication(receipt,input,io);assert.equal(receipt.phase,'published');assert(calls.every(c=>!c.method||c.method==='GET'));
});
