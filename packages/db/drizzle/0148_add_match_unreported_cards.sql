-- Adds `match_unreported_cards` (#2729): a card of our player in a match without a report, from the page of the season on Wikipedia. No existing table changes: the importer fills it at its next read.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE match_unreported_cards`, only together with the code from before; the rows are lost, and the next read of the pages makes them again.
CREATE TABLE IF NOT EXISTS `match_unreported_cards` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`match_id` int unsigned NOT NULL,
	`ours` boolean NOT NULL,
	`name` varchar(100) NOT NULL,
	`person_id` int unsigned,
	`kind` enum('geel','geel-rood','rood') NOT NULL,
	`minute` int unsigned,
	`stoppage_minutes` int unsigned,
	`created_at` datetime NOT NULL,
	CONSTRAINT `match_unreported_cards_id` PRIMARY KEY(`id`),
	CONSTRAINT `match_unreported_cards_stoppage_needs_minute` CHECK(`match_unreported_cards`.`stoppage_minutes` is null or `match_unreported_cards`.`minute` is not null)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `match_unreported_cards` ADD CONSTRAINT `match_unreported_cards_match_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_unreported_cards` ADD CONSTRAINT `match_unreported_cards_person_fk` FOREIGN KEY IF NOT EXISTS (`person_id`) REFERENCES `persons`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `match_unreported_cards_match_id_idx` ON `match_unreported_cards` (`match_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `match_unreported_cards_person_id_idx` ON `match_unreported_cards` (`person_id`);