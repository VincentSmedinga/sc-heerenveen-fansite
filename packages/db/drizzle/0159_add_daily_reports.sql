-- Adds `daily_reports`, one row for each day whose report the importer mailed to the owner (#3029). Only a table is added; no row is written and no existing table changes.
-- The statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host, only together with the code from before: `DROP TABLE daily_reports`. Without the rows, the report of yesterday goes out once more.
CREATE TABLE IF NOT EXISTS `daily_reports` (
	`day` date NOT NULL,
	`sent_at` datetime NOT NULL,
	CONSTRAINT `daily_reports_day` PRIMARY KEY(`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
