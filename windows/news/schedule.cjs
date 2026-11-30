'use strict';
const { DatabaseSync } = require('node:sqlite');
const { digest, MINUTE, HOUR, selectPrice, detectDrop } = require('./core.cjs');
const { calendarEvidence, releaseFor, breakingCandidates, relevant } = require('./sources.cjs');

const goldTimes = [8*60,13*60,19*60+30];
const COOLDOWN = 18*MINUTE;
const BLOCK_BEFORE = 15;
const BLOCK_AFTER = 20;
const clock = t => new Date(t+7*HOUR);
const day = t => clock(t).toISOString().slice(0,10);
const localMinute = t => clock(t).getUTCHours()*60+clock(t).getUTCMinutes();
const slot = (at,min) => Math.floor((at+7*HOUR)/(24*HOUR))*24*HOUR-7*HOUR+min*MINUTE;
const goldHold = at => goldTimes.some(t => localMinute(at)>=t-BLOCK_BEFORE && localMinute(at)<t+BLOCK_AFTER);

function candidates({at,items,events,feed,detector}) {
    const all=items.filter(i=>i.publishedAt<=at);
    const primary=all.filter(relevant);
    const incoming=[];
    const add = (type,key,editionAt,evidence,options={}) => {
        if (evidence.length) incoming.push({id:digest([type,key]).slice(0,32),type,key,editionAt,evidence:evidence.slice(0,7),
            expiresAt:editionAt+(options.ttl||2*HOUR),notBefore:editionAt, prices:options.prices||[], ...options});
    };
    const upNext=events.filter(e=>e.at>at && e.at<=at+8*24*HOUR).slice(0,7);
    const daily=slot(at,510), weekly=slot(at,1080);
    const near=(hours)=>primary.filter(i=>i.publishedAt>=at-hours*HOUR).slice(0,5);
    const nextEvidence=upNext.slice(0,3).map(e=>calendarEvidence(e,at));
    function pricesFor(from,to) {
        if (!feed || to<=from) return [];
        return [selectPrice(feed,{from,to,instrument:feed.instrument,unit:feed.unit},at)].filter(v=>v.points.length);
    }
    for (const event of events) {
        const lead=event.at-HOUR;
        if (at>=lead-10*MINUTE && at<=lead+18*MINUTE) add('event-preview',event.id,lead,[calendarEvidence(event,at),...near(24).slice(0,3)],
            {event,ttl:50*MINUTE});
        const release=releaseFor(event,all,at);
        if (release) add('event-update',event.id,event.at,[release],{event,ttl:4*HOUR,prices:pricesFor(event.at,at)});
    }
    const drop=detectDrop(detector,feed,at);
    if (drop) {
        const coTimed=primary.filter(i=>i.publishedAt>=drop.window.from-30*MINUTE && i.publishedAt<=drop.window.to+2*MINUTE);
        if (coTimed.length) add('drop',feed.instrument+'-'+Math.floor(drop.window.to/(90*MINUTE)),drop.window.to,coTimed,{ttl:45*MINUTE,prices:[drop.price]});
    }
    for (const b of breakingCandidates(all,at)) add('breaking',b.key+'-'+Math.floor(b.items[0].publishedAt/(90*MINUTE)),b.items[0].publishedAt,b.items,{ttl:2*HOUR});
    if (at>=daily-10*MINUTE && at<daily+60*MINUTE) add('daily',day(at),daily,near(48),{ttl:3*HOUR,prices:pricesFor(daily-24*HOUR,Math.min(at,daily))});
    if (clock(at).getUTCDay()===0 && at>=weekly-10*MINUTE && at<weekly+60*MINUTE) add('outlook',day(at),weekly,[...nextEvidence,...near(96)],
        {ttl:3*HOUR,outlookEvents:upNext});
    const priority=['drop','breaking','event-update','event-preview','daily','outlook'];
    return incoming.sort((a,b)=>priority.indexOf(a.type)-priority.indexOf(b.type)).slice(0,8);
}

function openState(file) {
    const db=new DatabaseSync(file);
    db.exec(`
      PRAGMA busy_timeout=5000;
      PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS news_editions(
          id TEXT PRIMARY KEY, type TEXT NOT NULL, fingerprint TEXT NOT NULL, state TEXT NOT NULL,
          expires INTEGER NOT NULL, candidate TEXT NOT NULL, error TEXT, committed INTEGER, attempts INTEGER NOT NULL DEFAULT 1
      );
      CREATE INDEX IF NOT EXISTS news_ready ON news_editions(state,expires);
      CREATE INDEX IF NOT EXISTS news_by_type ON news_editions(type,committed DESC);
      CREATE INDEX IF NOT EXISTS news_by_fingerprint ON news_editions(fingerprint);
      CREATE INDEX IF NOT EXISTS news_due ON news_editions(state,committed);
      CREATE INDEX IF NOT EXISTS news_expiry ON news_editions(expires);
      CREATE TABLE IF NOT EXISTS news_publish_gate(slot INTEGER PRIMARY KEY CHECK(slot=1), story TEXT NOT NULL, reserved INTEGER NOT NULL);
    `);
    function tx(fn) {
        db.exec('BEGIN IMMEDIATE');
        try { const x=fn(); db.exec('COMMIT'); return x; }
        catch(e) { db.exec('ROLLBACK'); throw e; }
    }
    function admit(c, at) {
        return tx(()=>{
            if (at>=c.expiresAt || db.prepare('SELECT 1 FROM news_editions WHERE id=?').get(c.id)) return false;
            const lead=c.evidence[0].id;
            const fingerprint=digest(lead);
            // For recurring high-impact stories, bound repeats by type and evidence.
            if (['breaking','drop','event-update','daily'].includes(c.type) &&
                db.prepare(`SELECT 1 FROM news_editions WHERE fingerprint=? AND expires>? AND state IN ('building','delayed','ready','handed-off','handoff-unknown') LIMIT 1`).get(fingerprint,at-24*HOUR)) return false;
            if (['breaking','drop'].includes(c.type) && db.prepare("SELECT 1 FROM news_editions WHERE type=? AND (committed>=? OR state IN ('building','delayed')) LIMIT 1").get(c.type,at-90*MINUTE)) return false;
            db.prepare("INSERT INTO news_editions(id,type,fingerprint,state,expires,candidate,committed) VALUES(?,?,?,'building',?,?,?)")
                .run(c.id,c.type,fingerprint,c.expiresAt,JSON.stringify({...c,lead}),at);
            return true;
        });
    }
    function mark(id,state,at,error=null) {
        db.prepare("UPDATE news_editions SET state=?,committed=?,error=? WHERE id=? AND state='building'").run(state,at,error,id);
    }
    function defer(id,at,error) {
        return db.prepare("UPDATE news_editions SET state='delayed',committed=?,error=? WHERE id=? AND state='building' AND attempts<2 AND expires>?")
            .run(at+3*MINUTE,error,id,at+4*MINUTE).changes===1;
    }
    function retry(at) {
        const result=db.prepare(`UPDATE news_editions SET state='building',attempts=attempts+1,committed=? WHERE id=(
            SELECT id FROM news_editions WHERE state='delayed' AND committed<=? AND expires>? ORDER BY committed LIMIT 1
        ) RETURNING candidate`).get(at,at,at);
        return result?JSON.parse(result.candidate):null;
    }
    function reserve(id,at) {
        if (goldHold(at)) return false;
        return tx(()=>{
            const row=db.prepare("SELECT state,expires,candidate FROM news_editions WHERE id=?").get(id);
            const last=db.prepare('SELECT story,reserved FROM news_publish_gate WHERE slot=1').get();
            if (!row || row.state!=='ready' || at>=row.expires || at<JSON.parse(row.candidate).notBefore || last?.story===id || (last && at-last.reserved<COOLDOWN)) return false;
            db.prepare(`INSERT INTO news_publish_gate VALUES(1,?,?) ON CONFLICT(slot)
                DO UPDATE SET story=excluded.story,reserved=excluded.reserved`).run(id,at);
            db.prepare("UPDATE news_editions SET state='handoff-unknown' WHERE id=? AND state='ready'").run(id);
            return true;
        });
    }
    return { db, admit, mark, reserve, defer, retry,
        ready:at=>db.prepare("SELECT id,expires,candidate FROM news_editions WHERE state='ready' AND expires>? ORDER BY expires LIMIT 5").all(at),
        handed:(id,status)=>db.prepare("UPDATE news_editions SET state=? WHERE id=? AND state='handoff-unknown'").run(status,id),
        recoverable:at=>db.prepare("SELECT id,expires,candidate FROM news_editions WHERE state='building' AND expires>? ORDER BY expires LIMIT 5").all(at),
        prune:at=>db.prepare("DELETE FROM news_editions WHERE id IN (SELECT id FROM news_editions WHERE expires<? AND state IN ('ready','rejected','handed-off','building','delayed') LIMIT 60)").run(at-30*24*HOUR),
        close:()=>db.close() };
}

module.exports={ candidates, goldHold, openState, COOLDOWN };
