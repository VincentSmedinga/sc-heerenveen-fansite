-- Adds `black_theme` for the black theme of the site (#3081), and `theme.black-on` and `theme.black-off` to the actions of `audit_log`. No row is written: the theme starts off.
-- Both statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and a server can default to latin1, so the CREATE TABLE gets it by hand.
-- To undo it, deploy the code from before; the table and the extra values may stay.
CREATE TABLE IF NOT EXISTS `black_theme` (
	`id` int unsigned NOT NULL,
	`last_day` date NOT NULL,
	CONSTRAINT `black_theme_id` PRIMARY KEY(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `audit_log` MODIFY COLUMN `action` enum('item.hide','item.show','item.approve','item.unapprove','article.create','article.update','article.publish','article.unpublish','match.edit','match.undo','match.caught-up','match.differs','match.take-over','match.keep','match.add','match.delete','stadium.save','stadium.reset','club-name.save','club-name.reset','player.stats-differ','player.stats-take-over','player.stats-keep','player.add','player.edit','player.remove','player.field-take-over','player.field-keep','person.edit','person.merge','account.create','account.edit','account.disable','account.enable','club.edit','ground.create','ground.edit','ground-name.save','home-ground.save','gap.mark','gap.renew','gap.unmark','club.merge','supporter.rename','supporter.block','supporter.unblock','supporter.forget-address','quiz.create','quiz.edit','quiz.publish','squad.mark-complete','squad.unmark-complete','quote.add','quote.remove','forum-thread.set','story.approve','story.reject','story.remove','referee.edit','referee.merge','report.hide','report.show','staff.add','staff.edit','staff.remove','theme.black-on','theme.black-off') NOT NULL;