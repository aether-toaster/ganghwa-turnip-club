CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`place_id` text NOT NULL,
	`nickname` text NOT NULL,
	`content` text NOT NULL,
	`turnip` text NOT NULL,
	`leaf` integer NOT NULL,
	`entry_date` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `entries_date_idx` ON `entries` (`entry_date`,`created_at`);--> statement-breakpoint
CREATE INDEX `entries_place_idx` ON `entries` (`place_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `reports` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reports_entry_idx` ON `reports` (`entry_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `reports_status_idx` ON `reports` (`status`,`created_at`);