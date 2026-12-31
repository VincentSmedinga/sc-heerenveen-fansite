-- Drops `persons.side` (#2982): nothing reads the side of a person. The values are lost.
-- The statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host: the code from before does not work with the database after it, so go back with the dump from before the deploy (_Teruggaan_ in `docs/productie.md`).
ALTER TABLE `persons` DROP COLUMN IF EXISTS `side`;
