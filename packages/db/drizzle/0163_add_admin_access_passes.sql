-- Adds `admin_access_passes` for #302: who may see the site on acceptance, with the hash of the token of the cookie. No row is written by the migration.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and a server can default to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE admin_access_passes`; on acceptance everybody logs in again.
CREATE TABLE IF NOT EXISTS `admin_access_passes` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`user_id` int unsigned NOT NULL,
	`created_at` datetime NOT NULL,
	`last_seen_at` datetime NOT NULL,
	CONSTRAINT `admin_access_passes_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_access_passes_token_hash_unique` UNIQUE(`token_hash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--> statement-breakpoint
ALTER TABLE `admin_access_passes` ADD CONSTRAINT `admin_access_passes_user_id_admin_users_id_fk` FOREIGN KEY IF NOT EXISTS (`user_id`) REFERENCES `admin_users`(`id`) ON DELETE cascade ON UPDATE no action;