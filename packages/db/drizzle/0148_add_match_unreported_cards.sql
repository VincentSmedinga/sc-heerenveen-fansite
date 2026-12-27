CREATE TABLE `match_unreported_cards` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`match_id` int unsigned NOT NULL,
	`ours` boolean NOT NULL,
	`name` varchar(100) NOT NULL,
	`person_id` int unsigned,
	`kind` enum('geel','geel-rood','rood') NOT NULL,
	`minute` int unsigned,
	`stoppage_minutes` int unsigned,
	`created_at` datetime NOT NULL,
	CONSTRAINT `match_unreported_cards_id` PRIMARY KEY(`id`),
	CONSTRAINT `match_unreported_cards_stoppage_needs_minute` CHECK(`match_unreported_cards`.`stoppage_minutes` is null or `match_unreported_cards`.`minute` is not null)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `match_unreported_cards` ADD CONSTRAINT `match_unreported_cards_match_fk` FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_unreported_cards` ADD CONSTRAINT `match_unreported_cards_person_fk` FOREIGN KEY (`person_id`) REFERENCES `persons`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `match_unreported_cards_match_id_idx` ON `match_unreported_cards` (`match_id`);--> statement-breakpoint
CREATE INDEX `match_unreported_cards_person_id_idx` ON `match_unreported_cards` (`person_id`);