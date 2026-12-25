-- Adds `reader_messages` (#2579): the messages of the forms Help mee and Contact, which the editors handle in Beheer. No existing table changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE reader_messages`, only together with the code from before; the messages are lost.
CREATE TABLE IF NOT EXISTS `reader_messages` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`form` enum('help','contact') NOT NULL,
	`message` varchar(2000) NOT NULL,
	`name` varchar(100),
	`email` varchar(254),
	`page_path` varchar(255),
	`page_name` varchar(255),
	`subject` varchar(100),
	`link` varchar(2000),
	`note` varchar(500) NOT NULL DEFAULT '',
	`sent_at` datetime NOT NULL,
	`handled_at` datetime,
	CONSTRAINT `reader_messages_id` PRIMARY KEY(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `reader_messages_sent_at_idx` ON `reader_messages` (`sent_at`);
