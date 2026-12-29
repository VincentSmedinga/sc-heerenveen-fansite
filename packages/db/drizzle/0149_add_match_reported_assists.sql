-- Adds `match_reported_assists` (#2840): the assists a player of ours gave in a match, as the files of TheStatsAPI count them. No existing table changes: `import:match-assists` fills it.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE match_reported_assists`, only together with the code from before; the rows are lost, and `import:match-assists` makes them again.
CREATE TABLE IF NOT EXISTS `match_reported_assists` (
	`match_id` int unsigned NOT NULL,
	`player_id` int unsigned NOT NULL,
	`assists` int unsigned NOT NULL,
	CONSTRAINT `match_reported_assists_pk` PRIMARY KEY(`match_id`,`player_id`),
	CONSTRAINT `match_reported_assists_given` CHECK(`match_reported_assists`.`assists` > 0)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `match_reported_assists` ADD CONSTRAINT `match_reported_assists_match_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_reported_assists` ADD CONSTRAINT `match_reported_assists_player_fk` FOREIGN KEY IF NOT EXISTS (`player_id`) REFERENCES `players`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `match_reported_assists_player_id_idx` ON `match_reported_assists` (`player_id`);