-- Gives `matches` the mark `neutral` (#1855): the match was played on a ground of neither club, so the figures count it as neither home nor away. `home` stays the order of the clubs in the source.
-- The existing matches get the mark by the rule of the importer, `isNeutralMatch`: the round `Finale` of the KNVB Beker and every match of the Johan Cruijff Schaal. Nothing else changes.
-- The statements can run again: MariaDB cannot undo DDL, so a migration that stopped halfway finishes on the next start. The UPDATE only sets a mark that the rule gives, so it gives the same result the second time.
-- To undo it on the host: `ALTER TABLE matches DROP COLUMN neutral`; only together with the code from before.
ALTER TABLE `matches` ADD COLUMN IF NOT EXISTS `neutral` boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `matches` SET `neutral` = 1 WHERE `competition` = 'Johan Cruijff Schaal' OR (`competition` = 'KNVB Beker' AND `round` = 'Finale');
