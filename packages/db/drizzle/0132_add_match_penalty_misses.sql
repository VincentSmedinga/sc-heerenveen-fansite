-- Adds the missed penalties of Wikipedia (#408): `match_penalty_misses`, a row for each penalty that a page of a match names as missed, with the side of the taker, his name, his page and person when we know them, the minute and the reason as Wikipedia writes it. No row is written and no existing value changes: the importer fills the table at its next read.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE match_penalty_misses`, only together with the code from before; the rows are lost, and the next read of the pages makes them again.
CREATE TABLE IF NOT EXISTS `match_penalty_misses` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`match_id` int unsigned NOT NULL,
	`ours` boolean NOT NULL,
	`name` varchar(100) NOT NULL,
	`wikipedia_page` varchar(255),
	`person_id` int unsigned,
	`minute` int unsigned,
	`stoppage_minutes` int unsigned,
	`reason` varchar(100),
	`created_at` datetime NOT NULL,
	CONSTRAINT `match_penalty_misses_id` PRIMARY KEY(`id`),
	CONSTRAINT `match_penalty_misses_stoppage_needs_minute` CHECK(`match_penalty_misses`.`stoppage_minutes` is null or `match_penalty_misses`.`minute` is not null)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `match_penalty_misses` ADD CONSTRAINT `match_penalty_misses_match_id_matches_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `match_penalty_misses` ADD CONSTRAINT `match_penalty_misses_person_id_persons_id_fk` FOREIGN KEY IF NOT EXISTS (`person_id`) REFERENCES `persons`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `match_penalty_misses_match_id_idx` ON `match_penalty_misses` (`match_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `match_penalty_misses_person_id_idx` ON `match_penalty_misses` (`person_id`);
