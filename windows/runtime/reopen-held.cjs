'use strict';
// Reopen the owner of a retained editorial run before looking for a fresh job.
// This only selects an existing profile; openAccount still checks running Chrome.
function heldOwner({accounts,runs,profiles,attempted,at}){
 for(const run of runs){
  if(!['research','write','review','image-review','images'].includes(run.kind)||!['preparing','dispatched','attention','collected'].includes(run.status)||String(run.jobId||'').endsWith('-consult'))continue;
  const owner=accounts.find(a=>a.id===run.accountId);
  if(owner&&!owner.online&&!owner.blocked&&owner.extensionId&&profiles[owner.id]&&at-Number(attempted[owner.id]||0)>300000)return owner;
 }
 return null;
}
function accountStatus(account,runs){
 if(!account.online)return 'offline';
 if(account.blocked)return 'quota';
 const held=runs.filter(r=>r.accountId===account.id&&!['confirmed','expired'].includes(r.status));
 if(held.some(r=>r.status==='attention'))return 'attention';
 if(held.length)return 'working';
 return account.ready?'ready':'attention';
}
module.exports={heldOwner,accountStatus};
