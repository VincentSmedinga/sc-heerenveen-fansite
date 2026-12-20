-- Adds the stories of fans at a player (#2233): `supporter_stories` gets `person_id`, and `match_id` may be empty. A story is about a match or a person, never both, and a supporter has at most one for each person. It goes with the person. No row is written and no existing value changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host: delete the rows with a `person_id`, then drop the check, the foreign key, both keys and the column, and make `match_id` NOT NULL again; only together with the code from before, and the stories at players are lost.
ALTER TABLE `supporter_stories` MODIFY COLUMN `match_id` int unsigned;--> statement-breakpoint
ALTER TABLE `supporter_stories` ADD COLUMN IF NOT EXISTS `person_id` int unsigned;--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `supporter_stories_supporter_id_person_id_unique` ON `supporter_stories` (`supporter_id`,`person_id`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `supporter_stories_person_id_status_idx` ON `supporter_stories` (`person_id`,`status`);--> statement-breakpoint
ALTER TABLE `supporter_stories` ADD CONSTRAINT `supporter_stories_person_id_persons_id_fk` FOREIGN KEY IF NOT EXISTS (`person_id`) REFERENCES `persons`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `supporter_stories` ADD CONSTRAINT IF NOT EXISTS `supporter_stories_match_or_person` CHECK ((`match_id` IS NULL) <> (`person_id` IS NULL));
