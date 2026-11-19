-- Read-only queue lookups must not rescan completed publication history.
-- Preserve every story/job/lease/receipt; only add access paths.
CREATE INDEX IF NOT EXISTS story_active_lane_order ON records(
 CASE WHEN json_extract(data,'$.kind') IN ('gold','product') THEN json_extract(data,'$.kind') ELSE 'editorial' END,
 CASE WHEN json_extract(data,'$.newsMode')='market-impact' THEN 0 WHEN json_extract(data,'$.newsMode')='daily-digest' THEN 1 ELSE 2 END,
 created_at,id
) WHERE kind='story' AND json_extract(data,'$.status') IN ('working','waiting-revision');
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS jobs_publish_unfinished ON jobs(story_id)
WHERE stage='publish' AND status<>'complete';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS jobs_queued_stage ON jobs(stage,created_at)
WHERE status='queued';
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS gold_awaiting_expiry ON editions(created_at)
WHERE kind='gold' AND captured_at IS NULL AND json_extract(data,'$.status')='awaiting-price';
