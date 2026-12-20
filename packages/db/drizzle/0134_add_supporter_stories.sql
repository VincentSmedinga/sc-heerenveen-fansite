-- Adds the stories of fans at a match (#2230): `supporter_stories`, at most one for each supporter and match, with the text, how it stands and when it was last sent. It goes with the account and with the match. `supporters` gets the day and the number of times a supporter sent or changed a story on that day, for the limit of 10. No row is written and no existing value changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE supporter_stories` and `ALTER TABLE supporters DROP COLUMN story_sends_on, DROP COLUMN story_sends`; only together with the code from before, and the stories are lost.
CREATE TABLE IF NOT EXISTS `supporter_stories` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`supporter_id` int unsigned NOT NULL,
	`match_id` int unsigned NOT NULL,
	`text` varchar(320) NOT NULL,
	`status` enum('waiting','approved','rejected') NOT NULL DEFAULT 'waiting',
	`submitted_at` datetime NOT NULL,
	CONSTRAINT `supporter_stories_id` PRIMARY KEY(`id`),
	CONSTRAINT `supporter_stories_supporter_id_match_id_unique` UNIQUE(`supporter_id`,`match_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `supporters` ADD COLUMN IF NOT EXISTS `story_sends_on` date;
--> statement-breakpoint
ALTER TABLE `supporters` ADD COLUMN IF NOT EXISTS `story_sends` int unsigned DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `supporter_stories` ADD CONSTRAINT `supporter_stories_supporter_id_supporters_id_fk` FOREIGN KEY IF NOT EXISTS (`supporter_id`) REFERENCES `supporters`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `supporter_stories` ADD CONSTRAINT `supporter_stories_match_id_matches_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `supporter_stories_match_id_status_idx` ON `supporter_stories` (`match_id`,`status`);
