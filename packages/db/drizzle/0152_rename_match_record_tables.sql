-- Renames `match_reports` to `match_records`, `match_unreported_cards` to `match_unrecorded_cards` and `match_reported_assists` to `match_source_assists` (#2919), with the foreign keys, indexes and checks that carried those names. The rows stay.
-- MariaDB can't rename a foreign key or a check, so one ALTER TABLE drops the old one and adds the new one. Every statement can run again: MariaDB can't undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host, only together with the code from before: put back the dump that the deploy made just before it (see "Teruggaan" in docs/productie.md). Or, to keep what was saved since: run the statements below with the old and the new names swapped, with `IF EXISTS` as here, and then `DELETE FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1` if this is still the newest migration.
RENAME TABLE IF EXISTS `match_reports` TO `match_records`;--> statement-breakpoint
RENAME TABLE IF EXISTS `match_unreported_cards` TO `match_unrecorded_cards`;--> statement-breakpoint
ALTER TABLE `match_records` RENAME INDEX IF EXISTS `match_reports_saved_by_admin_users_id_fk` TO `match_records_saved_by_admin_users_id_fk`;--> statement-breakpoint
ALTER TABLE `match_records`
	DROP FOREIGN KEY IF EXISTS `match_reports_match_id_matches_id_fk`,
	DROP FOREIGN KEY IF EXISTS `match_reports_saved_by_admin_users_id_fk`,
	DROP CONSTRAINT IF EXISTS `match_reports_source_not_empty`,
	DROP CONSTRAINT IF EXISTS `match_reports_formation_ours_shape`,
	DROP CONSTRAINT IF EXISTS `match_reports_formation_opponent_shape`;--> statement-breakpoint
ALTER TABLE `match_records` ADD CONSTRAINT `match_records_match_id_matches_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_records` ADD CONSTRAINT `match_records_saved_by_admin_users_id_fk` FOREIGN KEY IF NOT EXISTS (`saved_by`) REFERENCES `admin_users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_records` ADD CONSTRAINT IF NOT EXISTS `match_records_source_not_empty` CHECK (`source` is null or char_length(`source`) > 0);--> statement-breakpoint
ALTER TABLE `match_records` ADD CONSTRAINT IF NOT EXISTS `match_records_formation_ours_shape` CHECK (`formation_ours` is null or `formation_ours` regexp '^[1-9][0-9]*(-[1-9][0-9]*)*$');--> statement-breakpoint
ALTER TABLE `match_records` ADD CONSTRAINT IF NOT EXISTS `match_records_formation_opponent_shape` CHECK (`formation_opponent` is null or `formation_opponent` regexp '^[1-9][0-9]*(-[1-9][0-9]*)*$');--> statement-breakpoint
ALTER TABLE `match_appearances` DROP FOREIGN KEY IF EXISTS `match_appearances_match_id_match_reports_match_id_fk`;--> statement-breakpoint
ALTER TABLE `match_appearances` ADD CONSTRAINT `match_appearances_match_id_match_records_match_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `match_records`(`match_id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_shootout_kicks` DROP FOREIGN KEY IF EXISTS `match_shootout_kicks_match_id_match_reports_match_id_fk`;--> statement-breakpoint
ALTER TABLE `match_shootout_kicks` ADD CONSTRAINT `match_shootout_kicks_match_id_match_records_match_id_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `match_records`(`match_id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_unrecorded_cards` RENAME INDEX IF EXISTS `match_unreported_cards_match_id_idx` TO `match_unrecorded_cards_match_id_idx`;--> statement-breakpoint
ALTER TABLE `match_unrecorded_cards` RENAME INDEX IF EXISTS `match_unreported_cards_person_id_idx` TO `match_unrecorded_cards_person_id_idx`;--> statement-breakpoint
ALTER TABLE `match_unrecorded_cards`
	DROP FOREIGN KEY IF EXISTS `match_unreported_cards_match_fk`,
	DROP FOREIGN KEY IF EXISTS `match_unreported_cards_person_fk`,
	DROP CONSTRAINT IF EXISTS `match_unreported_cards_stoppage_needs_minute`;--> statement-breakpoint
ALTER TABLE `match_unrecorded_cards` ADD CONSTRAINT `match_unrecorded_cards_match_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_unrecorded_cards` ADD CONSTRAINT `match_unrecorded_cards_person_fk` FOREIGN KEY IF NOT EXISTS (`person_id`) REFERENCES `persons`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_unrecorded_cards` ADD CONSTRAINT IF NOT EXISTS `match_unrecorded_cards_stoppage_needs_minute` CHECK (`stoppage_minutes` is null or `minute` is not null);--> statement-breakpoint
RENAME TABLE IF EXISTS `match_reported_assists` TO `match_source_assists`;--> statement-breakpoint
ALTER TABLE `match_source_assists` RENAME INDEX IF EXISTS `match_reported_assists_player_id_idx` TO `match_source_assists_player_id_idx`;--> statement-breakpoint
ALTER TABLE `match_source_assists`
	DROP FOREIGN KEY IF EXISTS `match_reported_assists_match_fk`,
	DROP FOREIGN KEY IF EXISTS `match_reported_assists_player_fk`,
	DROP CONSTRAINT IF EXISTS `match_reported_assists_given`;--> statement-breakpoint
ALTER TABLE `match_source_assists` ADD CONSTRAINT `match_source_assists_match_fk` FOREIGN KEY IF NOT EXISTS (`match_id`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_source_assists` ADD CONSTRAINT `match_source_assists_player_fk` FOREIGN KEY IF NOT EXISTS (`player_id`) REFERENCES `players`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `match_source_assists` ADD CONSTRAINT IF NOT EXISTS `match_source_assists_given` CHECK (`assists` > 0);
