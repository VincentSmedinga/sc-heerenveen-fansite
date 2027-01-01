CREATE TABLE `site_status` (
	`subject` varchar(40) NOT NULL,
	`measured_at` datetime,
	`failed_at` datetime,
	`value` json,
	CONSTRAINT `site_status_subject` PRIMARY KEY(`subject`)
);
