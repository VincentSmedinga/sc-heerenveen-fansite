-- Adds the mail about doubtful items (#2091): `doubtful_mails` with a row for each moment the importer handled, `doubtful_mail_items` with the items of each mail, and `admin_users.doubtful_mail`, the choice of an account, which starts off. The tables hold no account and no address. No row is written.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so each CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE doubtful_mail_items`, `DROP TABLE doubtful_mails` and `ALTER TABLE admin_users DROP COLUMN doubtful_mail`; only together with the code from before. The choices of the accounts and which items were mailed are lost.
CREATE TABLE IF NOT EXISTS `doubtful_mails` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`moment` varchar(16) NOT NULL,
	`done_at` datetime,
	`sent_at` datetime,
	CONSTRAINT `doubtful_mails_id` PRIMARY KEY(`id`),
	CONSTRAINT `doubtful_mails_moment_unique` UNIQUE(`moment`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `doubtful_mail_items` (
	`mail_id` int unsigned NOT NULL,
	`item_id` int unsigned NOT NULL,
	`title` varchar(500) NOT NULL,
	CONSTRAINT `doubtful_mail_items_mail_id_item_id_pk` PRIMARY KEY(`mail_id`,`item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `admin_users` ADD COLUMN IF NOT EXISTS `doubtful_mail` boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE `doubtful_mail_items` ADD CONSTRAINT `doubtful_mail_items_mail_id_doubtful_mails_id_fk` FOREIGN KEY IF NOT EXISTS (`mail_id`) REFERENCES `doubtful_mails`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `doubtful_mail_items` ADD CONSTRAINT `doubtful_mail_items_item_id_items_id_fk` FOREIGN KEY IF NOT EXISTS (`item_id`) REFERENCES `items`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `doubtful_mail_items_item_id_idx` ON `doubtful_mail_items` (`item_id`);
