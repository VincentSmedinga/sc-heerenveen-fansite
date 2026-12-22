-- Adds the choices of the editors for scorers of opponents who are in no line-up (#2392): `opponent_scorer_choices`, one row for each match and name with the person, or none, and who chose it when. No row is written and no existing value changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE opponent_scorer_choices`, only together with the code from before; the choices are lost.
CREATE TABLE IF NOT EXISTS `opponent_scorer_choices` (
	`match_id` int unsigned NOT NULL,
	`name_key` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
	`person_id` int unsigned,
	`chosen_by` int unsigned,
	`chosen_at` datetime NOT NULL,
	CONSTRAINT `opponent_scorer_choices_match_id_name_key_pk` PRIMARY KEY(`match_id`,`name_key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `opponent_scorer_choices` ADD CONSTRAINT `opponent_scorer_choices_match_id_matches_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `opponent_scorer_choices` ADD CONSTRAINT `opponent_scorer_choices_person_id_persons_id_fk` FOREIGN KEY IF NOT EXISTS (`person_id`) REFERENCES `persons`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `opponent_scorer_choices` ADD CONSTRAINT `opponent_scorer_choices_chosen_by_admin_users_id_fk` FOREIGN KEY IF NOT EXISTS (`chosen_by`) REFERENCES `admin_users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `opponent_scorer_choices_person_id_idx` ON `opponent_scorer_choices` (`person_id`);
