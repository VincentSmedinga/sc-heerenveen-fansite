-- Adds the staff of a season (#3048): `staff_functions`, what a member of the staff does, and `season_staff`, who did it in which season. Only tables are added; no row is written and no existing table changes, and `staff` with the periods of the head coaches stays as it is.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so each CREATE TABLE gets it by hand.
-- To undo it on the host, only together with the code from before: `DROP TABLE season_staff, staff_functions`. The staff and the choices of the editors are lost then.
CREATE TABLE IF NOT EXISTS `staff_functions` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`singular` varchar(60) NOT NULL,
	`plural` varchar(60) NOT NULL,
	`position` smallint unsigned NOT NULL,
	`source` enum('jubileumboek','redactie') NOT NULL,
	CONSTRAINT `staff_functions_id` PRIMARY KEY(`id`),
	CONSTRAINT `staff_functions_singular_unique` UNIQUE(`singular`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `season_staff` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`season` varchar(7) NOT NULL,
	`function_id` int unsigned NOT NULL,
	`name` varchar(100) NOT NULL,
	`source` enum('jubileumboek','redactie') NOT NULL,
	`removed` boolean NOT NULL DEFAULT false,
	CONSTRAINT `season_staff_id` PRIMARY KEY(`id`),
	CONSTRAINT `season_staff_season_function_id_name_unique` UNIQUE(`season`,`function_id`,`name`),
	CONSTRAINT `season_staff_removed_by_editors` CHECK(`season_staff`.`removed` = false or `season_staff`.`source` = 'redactie')
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `season_staff` ADD CONSTRAINT `season_staff_function_id_staff_functions_id_fk` FOREIGN KEY IF NOT EXISTS (`function_id`) REFERENCES `staff_functions`(`id`) ON DELETE no action ON UPDATE no action;
