-- Adds the quotes of forum members at a match (#2187): `match_quotes`, up to three rows for a match with the text, the screen name and the address of the post, and who added it and when. It also gives `matches` the column `forum_thread`, the link to the thread of the match, and the log three actions: `quote.add`, `quote.remove` and `forum-thread.set`. No row is written and no existing value changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE match_quotes` and `ALTER TABLE matches DROP COLUMN forum_thread`; only together with the code from before, and the quotes and the links are lost. The three new actions of the log can stay.
CREATE TABLE IF NOT EXISTS `match_quotes` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`match_id` int unsigned NOT NULL,
	`text` varchar(280) NOT NULL,
	`screen_name` varchar(100) NOT NULL,
	`url` varchar(300) NOT NULL,
	`added_by` int unsigned,
	`added_at` datetime NOT NULL,
	CONSTRAINT `match_quotes_id` PRIMARY KEY(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `audit_log` MODIFY COLUMN `action` enum('item.hide','item.show','item.approve','item.unapprove','article.create','article.update','article.publish','article.unpublish','match.edit','match.undo','match.caught-up','match.differs','match.take-over','match.keep','match.add','match.delete','stadium.save','stadium.reset','club-name.save','club-name.reset','player.stats-differ','player.stats-take-over','player.stats-keep','player.add','player.edit','player.remove','player.field-take-over','player.field-keep','person.edit','person.merge','account.create','account.edit','account.disable','account.enable','club.edit','ground.create','ground.edit','ground-name.save','home-ground.save','gap.mark','gap.renew','gap.unmark','club.merge','supporter.rename','supporter.block','supporter.unblock','supporter.forget-address','quiz.create','quiz.edit','quiz.publish','squad.mark-complete','squad.unmark-complete','quote.add','quote.remove','forum-thread.set') NOT NULL;
--> statement-breakpoint
ALTER TABLE `matches` ADD COLUMN IF NOT EXISTS `forum_thread` varchar(300);
--> statement-breakpoint
ALTER TABLE `match_quotes` ADD CONSTRAINT `match_quotes_match_id_matches_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `match_quotes` ADD CONSTRAINT `match_quotes_added_by_admin_users_id_fk` FOREIGN KEY IF NOT EXISTS (`added_by`) REFERENCES `admin_users`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `match_quotes_match_id_idx` ON `match_quotes` (`match_id`);
