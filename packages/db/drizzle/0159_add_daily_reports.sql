CREATE TABLE `daily_reports` (
	`day` date NOT NULL,
	`sent_at` datetime NOT NULL,
	CONSTRAINT `daily_reports_day` PRIMARY KEY(`day`)
);
