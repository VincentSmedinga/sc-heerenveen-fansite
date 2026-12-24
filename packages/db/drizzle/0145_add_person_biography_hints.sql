-- Adds the hints of the editors for the biography of a person (#2507): `persons.biography_hints`, empty for everyone. No existing value changes.
-- The statement can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start.
-- To undo it on the host: `ALTER TABLE persons DROP COLUMN biography_hints`, only together with the code from before; the hints are lost.
ALTER TABLE `persons` ADD COLUMN IF NOT EXISTS `biography_hints` text;
