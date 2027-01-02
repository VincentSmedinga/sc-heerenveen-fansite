-- Adds `black_theme.message`, the short text in the bar under the menu (#3081). It starts empty.
-- The statement can run again. To undo it, deploy the code from before; the column may stay.
ALTER TABLE `black_theme` ADD COLUMN IF NOT EXISTS `message` varchar(300) DEFAULT '' NOT NULL;
