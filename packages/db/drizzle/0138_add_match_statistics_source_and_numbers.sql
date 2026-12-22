-- Gives `match_statistics` a source and the numbers of TheStatsAPI (#2344): `source` (`Oude fansite` or `TheStatsAPI`), and for sc Heerenveen and the opponent the possession, shots, shots on target, big chances and expected goals (xG). Every new number may be empty, and so may the six old ones (corners, offsides, fouls): empty means "not known", never 0. The rows that exist, all from the old fansite, keep their numbers and get the source `Oude fansite`. Nothing reads the table yet.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start. The source gets a default for the rows that exist, and the default goes again, so a row without a source can't be written; a check keeps it to the two known sources (an enum would give a row without a source its first value).
-- To undo it on the host: delete the rows with the source `TheStatsAPI`, make the six old columns NOT NULL again (only when no row has an empty one, which only the rows of TheStatsAPI can have), drop the check, and drop `source` and the ten new columns; only together with the code from before.
ALTER TABLE `match_statistics` MODIFY COLUMN `corners_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` MODIFY COLUMN `corners_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` MODIFY COLUMN `offsides_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` MODIFY COLUMN `offsides_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` MODIFY COLUMN `fouls_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` MODIFY COLUMN `fouls_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `source` varchar(20) DEFAULT 'Oude fansite' NOT NULL;--> statement-breakpoint
ALTER TABLE `match_statistics` ALTER COLUMN `source` DROP DEFAULT;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD CONSTRAINT IF NOT EXISTS `match_statistics_source_known` CHECK (`match_statistics`.`source` in ('Oude fansite', 'TheStatsAPI'));--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `possession_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `possession_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `shots_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `shots_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `shots_on_target_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `shots_on_target_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `big_chances_for` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `big_chances_against` int unsigned;--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `expected_goals_for` decimal(5,2);--> statement-breakpoint
ALTER TABLE `match_statistics` ADD COLUMN IF NOT EXISTS `expected_goals_against` decimal(5,2);
