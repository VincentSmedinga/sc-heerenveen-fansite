-- The index for the headlines (#2428). INPLACE with no lock: the import and the site keep
-- writing and reading `items` while MariaDB builds it, and if the server cannot do it that
-- way, the statement fails instead of locking the table. IF (NOT) EXISTS: MariaDB does not roll
-- back DDL, so a run that stopped halfway can run again.
CREATE INDEX IF NOT EXISTS `items_published_at_id_idx` ON `items` (`published_at`,`id`) ALGORITHM=INPLACE LOCK=NONE;--> statement-breakpoint
DROP INDEX IF EXISTS `match_incidents_appearance_id_idx` ON `match_incidents`;--> statement-breakpoint
DROP INDEX IF EXISTS `match_shootout_kicks_appearance_id_idx` ON `match_shootout_kicks`;
