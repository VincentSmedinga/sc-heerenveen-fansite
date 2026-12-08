-- Writes the minutes in the stored lists of goals as `12’` and `45+1’`, with a curly apostrophe, as `describeEntryGoals` now does (#2021).
-- The importer compares those lists with the ones it makes (`edited-matches.ts`, `old-site-goals.ts`), so a list in the old notation would count as a new difference and be reported again.
-- Only the lists of goals change: the changes of the part `goals` in `match_changes`, and `reported_goals` in `match_edits`. A minute stands at the start of the list or after `, `, so a name with an apostrophe stays as it is.
-- The statements can run again: a minute with a curly apostrophe no longer matches.
-- To undo it on the host: the same statements with the two apostrophes swapped.
UPDATE `match_changes`
SET `old_value` = REGEXP_REPLACE(`old_value`, '(^|, )([0-9]+(?:\\+[0-9]+)?)'' ', '\\1\\2’ '),
  `new_value` = REGEXP_REPLACE(`new_value`, '(^|, )([0-9]+(?:\\+[0-9]+)?)'' ', '\\1\\2’ ')
WHERE `part` = 'goals';
--> statement-breakpoint
UPDATE `match_edits`
SET `reported_goals` = REGEXP_REPLACE(`reported_goals`, '(^|, )([0-9]+(?:\\+[0-9]+)?)'' ', '\\1\\2’ ')
WHERE `reported_goals` IS NOT NULL;
