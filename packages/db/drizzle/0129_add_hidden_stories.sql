-- Adds the stories that an editor hid in Berichten (#2147): `hidden_stories`, one row for a source and the key of a story, with the time, the account and the reason of the hide. Only a table is added; no row is written and no existing table changes, so a story that was hidden before stays as it is.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE hidden_stories`; only together with the code from before. A new version of a hidden story then appears on the site again.
CREATE TABLE IF NOT EXISTS `hidden_stories` (
	`source_id` int unsigned NOT NULL,
	`thread_key` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
	`hidden_at` datetime NOT NULL,
	`hidden_by` int unsigned NOT NULL,
	`hidden_reason` varchar(300) NOT NULL,
	CONSTRAINT `hidden_stories_source_id_thread_key_pk` PRIMARY KEY(`source_id`,`thread_key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `hidden_stories` ADD CONSTRAINT `hidden_stories_source_id_sources_id_fk` FOREIGN KEY IF NOT EXISTS (`source_id`) REFERENCES `sources`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `hidden_stories` ADD CONSTRAINT `hidden_stories_hidden_by_admin_users_id_fk` FOREIGN KEY IF NOT EXISTS (`hidden_by`) REFERENCES `admin_users`(`id`) ON DELETE no action ON UPDATE no action;
