CREATE INDEX IF NOT EXISTS story_api_news_order ON records(
 CASE WHEN json_extract(data,'$.newsMode')='market-impact' THEN 0 WHEN json_extract(data,'$.newsMode')='daily-digest' THEN 1 ELSE 2 END,
 created_at,id
) WHERE kind='story' AND json_extract(data,'$.newsPolicy')='api-local-news-v1' AND json_extract(data,'$.status') IN ('working','waiting-revision');
