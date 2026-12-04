const HOUR=3600000;
const BLS='https://www.bls.gov',FED_CAL='https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm';
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const ny = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function easternParts(at) {
    const p=Object.fromEntries(ny.formatToParts(at).map(x=>[x.type,x.value]));
    return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`;
}
function easternStamp(raw) {
    const p=raw.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
    if (!p) return null;
    const t=Date.UTC(+p[1],+p[2]-1,+p[3],+p[4],+p[5],+p[6]);
    if (p[7]) return new Date(t).toISOString().replace(/[-:]|\.000/g,'')===raw?t:null;
    return [t+4*HOUR,t+5*HOUR].find(at=>easternParts(at)===raw)??null;
}
function parseBls(raw) {
    if (!raw.includes('BEGIN:VCALENDAR')) return [];
    return [...raw.replace(/\r?\n[ \t]/g,'').matchAll(/BEGIN:VEVENT\r?\n([\s\S]*?)END:VEVENT/g)].slice(0,1600).flatMap(([,b])=>{
        if (/^STATUS:CANCELLED\s*$/m.test(b)) return [];
        const title=b.match(/^SUMMARY:(.+)$/m)?.[1]?.trim(), id=b.match(/^UID:([a-zA-Z0-9.-]+)\s*$/m)?.[1];
        const type=({'Consumer Price Index':'cpi','Producer Price Index':'ppi','Employment Situation':'jobs','Job Openings and Labor Turnover Survey':'jolts'})[title]||null;
        const stamp=b.match(/^DTSTART(?:;TZID=(?:US-Eastern|America\/New_York))?:(\d{8}T\d{6}Z?)\s*$/m)?.[1];
        const at=stamp&&easternStamp(stamp);
        if (!type || !at || !id) return [];
        return [{id:'bls-'+id,type,at,title,url:BLS+'/schedule/news_release/'+({cpi:'cpi',ppi:'ppi',jobs:'empsit',jolts:'jolts'})[type]+'.htm'}];
    });
}
function parseFed(raw) {
    const rows=[];
    for (const year of raw.split(/(?=\d{4} FOMC Meetings<\/a>)/i).slice(1,10)) {
        const y=Number(year.slice(0,4));
        const months=[...year.matchAll(/fomc-meeting__month[^>]*>\s*<strong>([A-Za-z/]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>([0-9*–—\-/\s]+)<\//g)].slice(0,14);
        for (const [_,mon,date] of months) {
            const month=MONTHS.indexOf(mon.split('/').at(-1))+1, end=date.trim().match(/(\d{1,2})\s*\*?$/)?.[1];
            if (!month || !end) continue;
            const key=''+y+String(month).padStart(2,'0')+end.padStart(2,'0');
            const at=easternStamp(key+'T140000');
            if (at) rows.push({id:'fed-'+key,type:'fed',at,title:'FOMC policy statement (scheduled 2 p.m. ET)',url:FED_CAL,releaseKey:key});
        }
    }
    return rows;
}

function parseBea(raw){
 const table=raw.match(/<table\b[^>]*id=["']release-schedule-table["'][^>]*>([\s\S]*?)<\/table>/i)?.[1];
 const year=table?.match(/>Year\s+(\d{4})\s*</i)?.[1];if(!year)return[];
 const clean=s=>s.replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 return [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap(([,row])=>{
  const title=clean(row.match(/<td\b[^>]*class=["'][^"']*release-title[^"']*["'][^>]*>([\s\S]*?)<\/td>/i)?.[1]||'');
  // National releases only. County/state GDP or PCE are a different dataset.
  const type=/^Personal Income and Outlays\b/.test(title)?'pce':/^(?:Gross Domestic Product|GDP\s*\()/i.test(title)&&!/by (?:county|state)|regional/i.test(title)?'gdp':null;
  const date=clean(row.match(/class=["']release-date["'][^>]*>([\s\S]*?)<\//i)?.[1]||'').match(/^([A-Za-z]+) (\d{1,2})$/);
  const time=clean(row.match(/<small\b[^>]*>([\s\S]*?)<\/small>/i)?.[1]||'').match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
  if(!type||!date||!time||!MONTHS.includes(date[1]))return[];
  const hour=(Number(time[1])%12)+(time[3]==='PM'?12:0),stamp=year+String(MONTHS.indexOf(date[1])+1).padStart(2,'0')+date[2].padStart(2,'0')+'T'+String(hour).padStart(2,'0')+time[2]+'00',at=easternStamp(stamp);
  return at?[{id:'bea-'+type+'-'+stamp,type,at,title,url:'https://www.bea.gov/news/schedule'}]:[];
 });
}
export {parseBls,parseFed,parseBea,easternStamp};
