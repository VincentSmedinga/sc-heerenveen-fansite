-- Adds `match_goals.no_assist` (#2300): the editor chose "Geen assist" at a goal. No row changes: every stored goal stays one of which we don't know the assist.
-- The statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host: `ALTER TABLE match_goals DROP COLUMN no_assist`, only together with the code from before; the choices "Geen assist" are lost.
ALTER TABLE `match_goals` ADD COLUMN IF NOT EXISTS `no_assist` boolean DEFAULT false NOT NULL;
