-- Makes a referee a thing of its own (#2240): `referees` (given name, prefix, family name, country), `referee_spellings` (every known spelling, each once, ignoring capitals and accents) and the column `matches.referee_id`. It also adds `referee.edit` and `referee.merge` to the actions of `audit_log`, for the editors (#2242). `matches.referee` stays the text of the source. No row changes: the referees and the links of the existing matches come from a step after the migrations (`linkMatchesToReferees`), which can run again.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so each CREATE TABLE gets it by hand.
-- To undo it on the host: `ALTER TABLE matches DROP FOREIGN KEY matches_referee_id_referees_id_fk, DROP COLUMN referee_id` and `DROP TABLE referee_spellings, referees`; the editors' own work in these tables would be lost, so make a back-up first. A note about a substitute stays in the match.
CREATE TABLE IF NOT EXISTS `referee_spellings` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`spelling` varchar(100) NOT NULL,
	`referee_id` int unsigned NOT NULL,
	CONSTRAINT `referee_spellings_id` PRIMARY KEY(`id`),
	CONSTRAINT `referee_spellings_spelling_unique` UNIQUE(`spelling`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `referees` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`given_name` varchar(100),
	`family_name_prefix` varchar(100),
	`family_name` varchar(100) NOT NULL,
	`country` varchar(6),
	CONSTRAINT `referees_id` PRIMARY KEY(`id`),
	CONSTRAINT `referees_family_name_not_empty` CHECK(char_length(`referees`.`family_name`) > 0)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `audit_log` MODIFY COLUMN `action` enum('item.hide','item.show','item.approve','item.unapprove','article.create','article.update','article.publish','article.unpublish','match.edit','match.undo','match.caught-up','match.differs','match.take-over','match.keep','match.add','match.delete','stadium.save','stadium.reset','club-name.save','club-name.reset','player.stats-differ','player.stats-take-over','player.stats-keep','player.add','player.edit','player.remove','player.field-take-over','player.field-keep','person.edit','person.merge','account.create','account.edit','account.disable','account.enable','club.edit','ground.create','ground.edit','ground-name.save','home-ground.save','gap.mark','gap.renew','gap.unmark','club.merge','supporter.rename','supporter.block','supporter.unblock','supporter.forget-address','quiz.create','quiz.edit','quiz.publish','squad.mark-complete','squad.unmark-complete','quote.add','quote.remove','forum-thread.set','story.approve','story.reject','story.remove','referee.edit','referee.merge') NOT NULL;--> statement-breakpoint
ALTER TABLE `matches` ADD COLUMN IF NOT EXISTS `referee_id` int unsigned;--> statement-breakpoint
ALTER TABLE `referee_spellings` ADD CONSTRAINT `referee_spellings_referee_id_referees_id_fk` FOREIGN KEY IF NOT EXISTS (`referee_id`) REFERENCES `referees`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `referee_spellings_referee_id_idx` ON `referee_spellings` (`referee_id`);--> statement-breakpoint
ALTER TABLE `matches` ADD CONSTRAINT `matches_referee_id_referees_id_fk` FOREIGN KEY IF NOT EXISTS (`referee_id`) REFERENCES `referees`(`id`) ON DELETE set null ON UPDATE no action;