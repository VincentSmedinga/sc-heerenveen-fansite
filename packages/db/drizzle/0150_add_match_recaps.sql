-- Adds the written reports of the archive of the Fansite (#2871): `match_recaps`, at most one row for a match, with the five parts of the text and the moment the editors hid it. Only a table is added; no row is written and no existing table changes, the import of the old site fills it.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE match_recaps`; only together with the code from before. The import fills it again, but which recaps were hidden is lost.
CREATE TABLE IF NOT EXISTS `match_recaps` (
	`match_id` int unsigned NOT NULL,
	`summary` text,
	`first_half` text,
	`second_half` text,
	`reactions` text,
	`conclusion` text,
	`hidden_at` datetime,
	CONSTRAINT `match_recaps_match_id` PRIMARY KEY(`match_id`),
	CONSTRAINT `match_recaps_has_text` CHECK(coalesce(`match_recaps`.`summary`, `match_recaps`.`first_half`, `match_recaps`.`second_half`, `match_recaps`.`reactions`, `match_recaps`.`conclusion`) is not null)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `match_recaps` ADD CONSTRAINT `match_recaps_match_id_matches_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
