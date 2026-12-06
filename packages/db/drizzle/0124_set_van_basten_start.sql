-- Moves the begin of Marco van Basten as head coach from June 2012 to July 2012 (#1973): he was announced for 2012/13, and Ron Jans coached to the end of 2011/12, so the begin of Van Basten may not fall in that season.
-- The begin date is part of the key of a row (role, name, begin date), so the seed cannot change it: it would add a second row. The statement changes the row where it is, and keeps its id, because the grades of the coach in `match_coach_ratings` point to `staff.id` and go with it on a delete.
-- The migrations run before the seed (`prepare.ts`), which then finds the row by its new begin and writes the new note.
-- The statement can run again: a row that begins in July no longer begins in June.
-- To undo it on the host: the same statement with the two dates swapped, and the old row of the seed back.
UPDATE `staff`
SET `start_date` = '2012-07-01'
WHERE `role` = 'coach' AND `name` = 'Marco van Basten' AND `start_date` = '2012-06-01';
