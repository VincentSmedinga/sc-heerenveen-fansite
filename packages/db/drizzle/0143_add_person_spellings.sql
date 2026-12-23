-- Adds the other spellings of the name of a person (#2398): `person_spellings`, one row for each person and spelling, with the date the editors took it away. No row is written and no existing value changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE person_spellings`, only together with the code from before; the spellings are lost.
CREATE TABLE IF NOT EXISTS `person_spellings` (
	`person_id` int unsigned NOT NULL,
	`name_key` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
	`name` varchar(100) NOT NULL,
	`removed_at` datetime,
	CONSTRAINT `person_spellings_person_id_name_key_pk` PRIMARY KEY(`person_id`,`name_key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `person_spellings` ADD CONSTRAINT `person_spellings_person_id_persons_id_fk` FOREIGN KEY IF NOT EXISTS (`person_id`) REFERENCES `persons`(`id`) ON DELETE cascade ON UPDATE no action;
