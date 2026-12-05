-- A grade of a supporter is 3 to 9.5 in halves (#1956), as a decimal instead of a whole number.
-- A grade given before, from 1 to 10, stays as it is: one under 3 becomes 3 and one above 9.5 becomes 9.5, so the new checks hold on every database.
-- To undo it on the host: the grades are kept, but a half can't go back into a whole number, so restore a backup.
ALTER TABLE `coach_ratings` DROP CONSTRAINT `coach_ratings_grade_in_range`;--> statement-breakpoint
ALTER TABLE `player_ratings` DROP CONSTRAINT `player_ratings_grade_in_range`;--> statement-breakpoint
ALTER TABLE `coach_ratings` MODIFY COLUMN `grade` decimal(3,1) NOT NULL;--> statement-breakpoint
ALTER TABLE `player_ratings` MODIFY COLUMN `grade` decimal(3,1) NOT NULL;--> statement-breakpoint
UPDATE `coach_ratings` SET `grade` = LEAST(GREATEST(`grade`, 3), 9.5);--> statement-breakpoint
UPDATE `player_ratings` SET `grade` = LEAST(GREATEST(`grade`, 3), 9.5);--> statement-breakpoint
ALTER TABLE `coach_ratings` ADD CONSTRAINT `coach_ratings_grade_in_range` CHECK (`coach_ratings`.`grade` between 3 and 9.5 and `coach_ratings`.`grade` * 2 = floor(`coach_ratings`.`grade` * 2));--> statement-breakpoint
ALTER TABLE `player_ratings` ADD CONSTRAINT `player_ratings_grade_in_range` CHECK (`player_ratings`.`grade` between 3 and 9.5 and `player_ratings`.`grade` * 2 = floor(`player_ratings`.`grade` * 2));