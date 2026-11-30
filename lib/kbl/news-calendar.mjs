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
        const type=title==='Consumer Price Index'?'cpi':title==='Employment Situation'?'jobs':null;
        const stamp=b.match(/^DTSTART(?:;TZID=(?:US-Eastern|America\/New_York))?:(\d{8}T\d{6}Z?)\s*$/m)?.[1];
        const at=stamp&&easternStamp(stamp);
        if (!type || !at || !id) return [];
        return [{id:'bls-'+id,type,at,title,url:BLS+'/schedule/'+(type==='cpi'?'news_release/cpi.htm':'news_release/empsit.htm')}];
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

export {parseBls,parseFed,easternStamp};
