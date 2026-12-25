CREATE TABLE `reader_messages` (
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
);
--> statement-breakpoint
CREATE INDEX `reader_messages_sent_at_idx` ON `reader_messages` (`sent_at`);