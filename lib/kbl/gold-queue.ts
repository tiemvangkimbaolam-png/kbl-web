import * as S from './store';
import {oldestUnfinishedStoryId} from './story-order';
// Owner-selected recovery: retain the current edition; archive only gold whose
// write step has never started and which has no downstream work/media/receipt.
export async function preferLatestGold(){
 const cfg=await S.settings();await S.put('settings','main',{...cfg,goldQueuePolicy:'latest-after-active'},cfg.version);
 const head=await oldestUnfinishedStoryId('gold'),requestId=S.id(),at=Date.now();
 const eligible="kind='story' AND json_extract(data,'$.kind')='gold' AND json_extract(data,'$.status')='working' AND id<>? AND EXISTS(SELECT 1 FROM jobs w WHERE w.story_id=records.id AND w.stage='write' AND w.status='queued' AND w.attempt=0 AND w.owner IS NULL AND w.lease_hash IS NULL) AND NOT EXISTS(SELECT 1 FROM jobs j WHERE j.story_id=records.id AND j.stage NOT IN ('research','write')) AND NOT EXISTS(SELECT 1 FROM assets a WHERE a.story_id=records.id) AND NOT EXISTS(SELECT 1 FROM receipts r WHERE r.story_id=records.id) AND NOT EXISTS(SELECT 1 FROM records o WHERE o.kind='publishing-outbox' AND json_extract(o.data,'$.storyId')=records.id)";
 const results=await S.sql().batch([
  S.sql().prepare("UPDATE records SET data=json_set(data,'$.status','superseded','$.supersededAt',?,'$.queueRecovery',?,'$.archiveReason','Chủ chọn giữ bản đang làm, lưu bản chưa xử lý và chuyển giá mới nhất.'),version=version+1,updated_at=? WHERE "+eligible).bind(at,requestId,at,head||''),
  S.sql().prepare("UPDATE jobs SET status='cancelled',error='Đã lưu đối chiếu theo yêu cầu ưu tiên giá mới nhất; chưa gửi hoặc dựng.',updated_at=? WHERE stage='write' AND status='queued' AND attempt=0 AND owner IS NULL AND lease_hash IS NULL AND story_id IN (SELECT id FROM records WHERE kind='story' AND json_extract(data,'$.queueRecovery')=?)").bind(at,requestId)
 ]);
 const rows=(await S.sql().prepare("SELECT id FROM records WHERE kind='story' AND json_extract(data,'$.queueRecovery')=?").bind(requestId).all<any>()).results.map(x=>x.id);
 await S.put('gold-queue-recovery',requestId,{head,archived:rows,at,policy:'latest-after-active',changed:results[0].meta.changes});
 await S.event('gold-queue-coalesced','Giữ bản đang làm; lưu đối chiếu '+rows.length+' bản chưa xử lý. Bản sau dùng giá POS mới nhất.');
 return{archived:rows.length,retainedHead:head,requestId,message:'Đã lưu đối chiếu '+rows.length+' bản chưa xử lý. Giữ bản đang làm; sau đó lấy giá POS mới nhất.'};
}
