-- Adds the announcements of matches with two possible opponents (#1980): `match_announcements`, one row for a season, competition and round. Only a table is added; no row is written and no existing table changes.
-- The statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- drizzle-kit leaves out the character set, and MariaDB 10.11 defaults to latin1, so the CREATE TABLE gets it by hand.
-- To undo it on the host: `DROP TABLE match_announcements`; only together with the code from before. The next import of the season fills the table again.
CREATE TABLE IF NOT EXISTS `match_announcements` (
	`id` int unsigned AUTO_INCREMENT NOT NULL,
	`season` varchar(7) NOT NULL,
	`competition` enum('Eredivisie','KNVB Beker','Play-offs Conference League','Europa League','Play-offs Europa League','Eerste divisie','Champions League','Europacup II','UEFA Cup','Intertoto Cup','Play-offs UEFA Cup','Johan Cruijff Schaal','Play-offs Champions League','Nacompetitie') NOT NULL,
	`round` varchar(60) NOT NULL,
	`opponent` varchar(100) NOT NULL,
	`home` boolean NOT NULL,
	`match_date` date NOT NULL,
	`date_text` varchar(60) NOT NULL,
	`kickoff_at` datetime,
	`stadium` varchar(150),
	CONSTRAINT `match_announcements_id` PRIMARY KEY(`id`),
	CONSTRAINT `match_announcements_season_competition_round_unique` UNIQUE(`season`,`competition`,`round`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
