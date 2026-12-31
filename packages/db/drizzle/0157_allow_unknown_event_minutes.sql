-- Lets the minute of a substitution and of a red or yellow-red card be empty: we often know who came on for whom, and who was sent off, without the minute. Added time may still only go with a minute. The minute of a missed penalty and of a kick of the shoot-out stays required.
-- The migration only loosens one column and two checks, and changes no row. To undo it on the host, only together with the code from before, first check that no row has an empty minute (`SELECT COUNT(*) FROM match_substitutions WHERE minute IS NULL` and `SELECT COUNT(*) FROM match_cards WHERE kind <> 'geel' AND minute IS NULL`), and only then run `ALTER TABLE match_substitutions MODIFY COLUMN minute int unsigned NOT NULL` and `ALTER TABLE match_cards ADD CONSTRAINT match_cards_red_needs_minute CHECK (kind = 'geel' or minute is not null)`. Until the rows are given a minute, or deleted, MariaDB refuses. The stoppage check may stay.
-- Every statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
ALTER TABLE `match_cards` DROP CONSTRAINT IF EXISTS `match_cards_red_needs_minute`;
--> statement-breakpoint
ALTER TABLE `match_substitutions` MODIFY COLUMN `minute` int unsigned;
--> statement-breakpoint
ALTER TABLE `match_substitutions` DROP CONSTRAINT IF EXISTS `match_substitutions_stoppage_range`;
--> statement-breakpoint
ALTER TABLE `match_substitutions` ADD CONSTRAINT `match_substitutions_stoppage_range` CHECK (`stoppage_minutes` is null or (`stoppage_minutes` between 1 and 15 and `minute` is not null and `minute` in (45, 90, 105, 120)));
