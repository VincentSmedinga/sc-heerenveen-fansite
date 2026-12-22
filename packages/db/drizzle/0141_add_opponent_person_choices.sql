CREATE TABLE `opponent_person_choices` (
	`club_id` int unsigned NOT NULL,
	`name_key` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
	`person_id` int unsigned,
	`chosen_by` int unsigned,
	`chosen_at` datetime NOT NULL,
	CONSTRAINT `opponent_person_choices_club_id_name_key_pk` PRIMARY KEY(`club_id`,`name_key`)
);
--> statement-breakpoint
ALTER TABLE `opponent_person_choices` ADD CONSTRAINT `opponent_person_choices_club_id_clubs_id_fk` FOREIGN KEY (`club_id`) REFERENCES `clubs`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `opponent_person_choices` ADD CONSTRAINT `opponent_person_choices_person_id_persons_id_fk` FOREIGN KEY (`person_id`) REFERENCES `persons`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `opponent_person_choices` ADD CONSTRAINT `opponent_person_choices_chosen_by_admin_users_id_fk` FOREIGN KEY (`chosen_by`) REFERENCES `admin_users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `opponent_person_choices_person_id_idx` ON `opponent_person_choices` (`person_id`);