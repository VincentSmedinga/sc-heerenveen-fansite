-- Adds `site_status` for #3063: what the importer last measured for Site › Stand. No row is written by the migration.
-- The statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and a server can default to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE site_status`; the importer measures again after the migration runs.
CREATE TABLE IF NOT EXISTS `site_status` (
	`subject` varchar(40) NOT NULL,
	`measured_at` datetime,
	`failed_at` datetime,
	`value` json,
	CONSTRAINT `site_status_subject` PRIMARY KEY(`subject`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;