-- Adds `match_book_originals`, where the step `jubileumboek` keeps each match as it was before the centenary book, and `matches.previous_sources`, where such a match came from before. No row changes.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- Every statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host, only together with the code from before and only while no match has the source `jubileumboek` (the kept matches are lost): `DROP TABLE match_book_originals`, then `ALTER TABLE matches DROP COLUMN previous_sources`.
CREATE TABLE IF NOT EXISTS `match_book_originals` (
	`match_id` int unsigned NOT NULL,
	`original` mediumtext,
	`saved_at` datetime NOT NULL DEFAULT (UTC_TIMESTAMP()),
	CONSTRAINT `match_book_originals_match_id` PRIMARY KEY(`match_id`),
	CONSTRAINT `match_book_originals_match_id_matches_id_fk` FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `matches` ADD COLUMN IF NOT EXISTS `previous_sources` set('wikipedia','oude-fansite','redactie');
