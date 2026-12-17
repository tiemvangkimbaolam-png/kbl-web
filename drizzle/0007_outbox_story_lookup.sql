-- Locate one story's outboxes without scanning all publication history.
-- Additive only: preserve every story, job, receipt and outbox state.
CREATE INDEX IF NOT EXISTS publishing_outbox_story_phase ON records(
 CAST(json_extract(data,'$.storyId') AS TEXT),json_extract(data,'$.state.phase')
) WHERE kind='publishing-outbox';
