CREATE TABLE `match_recaps` (
	`match_id` int unsigned NOT NULL,
	`summary` text,
	`first_half` text,
	`second_half` text,
	`reactions` text,
	`conclusion` text,
	`hidden_at` datetime,
	CONSTRAINT `match_recaps_match_id` PRIMARY KEY(`match_id`),
	CONSTRAINT `match_recaps_has_text` CHECK(coalesce(`match_recaps`.`summary`, `match_recaps`.`first_half`, `match_recaps`.`second_half`, `match_recaps`.`reactions`, `match_recaps`.`conclusion`) is not null)
);
--> statement-breakpoint
ALTER TABLE `match_recaps` ADD CONSTRAINT `match_recaps_match_id_matches_id_fk` FOREIGN KEY (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;