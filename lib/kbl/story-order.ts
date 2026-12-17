import {sql} from './store';
export const UNFINISHED_STORY_WHERE = "s.kind='story' AND (json_extract(s.data,'$.status') IN ('working','waiting-revision') OR (json_extract(s.data,'$.status')='published' AND EXISTS(SELECT 1 FROM jobs j WHERE j.story_id=s.id AND j.stage='publish' AND j.status<>'complete' AND j.status<>'cancelled')))";

type Lane = 'gold' | 'product' | 'editorial' | 'api-news' | 'guide';
const laneSQL = "CASE WHEN json_extract(s.data,'$.kind') IN ('gold','product') THEN json_extract(s.data,'$.kind') ELSE 'editorial' END";
const prioritySQL = "CASE WHEN json_extract(s.data,'$.newsMode')='market-impact' THEN 0 WHEN json_extract(s.data,'$.newsMode')='daily-digest' THEN 1 ELSE 2 END";

export function unfinishedStoryHeadQuery(lane?: Lane) {
    // A published product/guide story whose social outbox is parked in attention/manual/expired
    // keeps its outbox for reconciliation, but must not freeze all subsequent days/products.
    const notParkedOutbox = " AND NOT EXISTS(SELECT 1 FROM records ob WHERE ob.kind='publishing-outbox' AND CAST(json_extract(ob.data,'$.storyId') AS TEXT)=s.id AND json_extract(ob.data,'$.state.phase') IN ('attention','manual','expired'))";
    if (lane === 'guide') {
        const columns = `s.id,2 AS priority,s.created_at`;
        return `SELECT id FROM (
            SELECT * FROM (SELECT ${columns} FROM records s INDEXED BY story_status
                WHERE s.kind='story' AND json_extract(s.data,'$.status') IN ('working','waiting-revision') AND json_extract(s.data,'$.kind')='guide'
                ORDER BY s.created_at,s.id LIMIT 1)
            UNION ALL
            SELECT * FROM (SELECT ${columns} FROM jobs j INDEXED BY jobs_publish_unfinished
                CROSS JOIN records s INDEXED BY records_kind_id
                WHERE j.stage='publish' AND j.status<>'complete' AND j.status<>'cancelled' AND s.kind='story' AND s.id=j.story_id AND json_extract(s.data,'$.status')='published' AND json_extract(s.data,'$.kind')='guide'${notParkedOutbox}
                ORDER BY s.created_at,s.id LIMIT 1)
        ) ORDER BY priority,created_at,id LIMIT 1`;
    }
    const scope = lane==='api-news'?" AND json_extract(s.data,'$.newsPolicy')='api-local-news-v1'":lane==='editorial'?` AND (${laneSQL})='editorial' AND COALESCE(json_extract(s.data,'$.newsPolicy'),'')<>'api-local-news-v1' AND COALESCE(json_extract(s.data,'$.kind'),'')<>'guide'`:lane === 'gold' || lane === 'product' ? ` AND (${laneSQL})='${lane}'` : '';
    const activeIndex=lane==='api-news'?'story_api_news_order':'story_active_lane_order';
    const columns = `s.id,${prioritySQL} AS priority,s.created_at`;
    // News already published on the website reconciles each social outbox in
    // place; one unavailable channel must not reserve every following day.
    if(lane==='api-news')return `SELECT s.id FROM records s INDEXED BY story_api_news_order WHERE s.kind='story' AND json_extract(s.data,'$.status') IN ('working','waiting-revision')${scope} ORDER BY ${prioritySQL},s.created_at,s.id LIMIT 1`;
    // Each arm returns only its first candidate. The second arm starts at the
    // unfinished publish jobs, not at all previously published stories.
    // The final sort retains the original priority/time/id order across both.
    const publishedArmGuard = lane === 'product' ? notParkedOutbox : '';
    return `SELECT id FROM (
        SELECT * FROM (SELECT ${columns} FROM records s INDEXED BY ${activeIndex}
            WHERE s.kind='story' AND json_extract(s.data,'$.status') IN ('working','waiting-revision')${scope}
            ORDER BY priority,s.created_at,s.id LIMIT 1)
        UNION ALL
        SELECT * FROM (SELECT ${columns} FROM jobs j INDEXED BY jobs_publish_unfinished
            CROSS JOIN records s INDEXED BY records_kind_id
            WHERE j.stage='publish' AND j.status<>'complete' AND j.status<>'cancelled' AND s.kind='story' AND s.id=j.story_id AND json_extract(s.data,'$.status')='published'${scope}${publishedArmGuard}
            ORDER BY priority,s.created_at,s.id LIMIT 1)
    ) ORDER BY priority,created_at,id LIMIT 1`;
}

// A website receipt alone does not release a story while its selected social
// formats still await receipts. Existing leases and frozen quotes stay intact.
export async function oldestUnfinishedStoryId(lane?: Lane) {
    const row = await sql().prepare(unfinishedStoryHeadQuery(lane)).first<any>();
    return row?.id || null;
}
export async function unfinishedPublicationHeads() {
    return (await Promise.all([oldestUnfinishedStoryId('gold'),oldestUnfinishedStoryId('product'),oldestUnfinishedStoryId('editorial'),oldestUnfinishedStoryId('api-news'),oldestUnfinishedStoryId('guide')])).filter((id): id is string => !!id);
}
