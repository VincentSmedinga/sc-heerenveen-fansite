-- Sets the time of an item of ESPN NL back to the moment the importer first saw it, when its stored time is later (#2081).
-- The feeds of ESPN give one time per item, and it moves with every edit, so older articles had climbed in the list of news. From now on the importer keeps the earliest time of a known item of ESPN (`earliestTimeSources` in `apps/importer/src/read-feed.ts`).
-- Hidden items are included: an editor can show them again. Every other column, and every item of another source, stays as it is.
-- The statement can run again: a time that was set back is no longer later than the first time seen.
-- It cannot be undone from the table itself: the later times come back only from a backup.
UPDATE `items`
INNER JOIN `sources` ON `sources`.`id` = `items`.`source_id`
SET `items`.`published_at` = `items`.`first_seen_at`
WHERE `sources`.`domain` = 'www.espn.nl' AND `items`.`published_at` > `items`.`first_seen_at`;
