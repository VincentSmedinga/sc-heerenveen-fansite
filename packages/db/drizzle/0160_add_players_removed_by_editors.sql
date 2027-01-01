-- Adds `players.removed_by_editors` (#3041): the editors took the player out of the squad, so no import puts him back. It marks the rows the log of the admin shows as taken out before this column was there.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host, only together with the code from before: `ALTER TABLE players DROP COLUMN removed_by_editors`. The choices of the editors are lost then.
ALTER TABLE `players` ADD COLUMN IF NOT EXISTS `removed_by_editors` boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- A row that is still out of the squad, that the editors took out and did not put back after that.
UPDATE `players` AS `p` SET `p`.`removed_by_editors` = true
WHERE `p`.`in_squad` = false
	AND EXISTS (
		SELECT 1 FROM `audit_log` AS `removal`
		WHERE `removal`.`action` = 'player.remove' AND `removal`.`item_id` = `p`.`id`
			AND NOT EXISTS (
				SELECT 1 FROM `audit_log` AS `restore`
				WHERE `restore`.`action` = 'player.edit' AND `restore`.`item_id` = `p`.`id`
					AND `restore`.`detail` LIKE 'Weer in de selectie gezet:%' AND `restore`.`id` > `removal`.`id`
			)
	);
