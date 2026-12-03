CREATE TABLE `admin_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_sessions_token_hash_unique` ON `admin_sessions` (`token_hash`);--> statement-breakpoint
CREATE TABLE `admin_users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`google_sub` text NOT NULL,
	`name` text NOT NULL,
	`avatar_url` text,
	`last_login_at` integer NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_unique` ON `admin_users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_google_sub_unique` ON `admin_users` (`google_sub`);--> statement-breakpoint
CREATE TABLE `inquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`journey_slug` text,
	`group_size` text NOT NULL,
	`preferred_season` text NOT NULL,
	`message` text NOT NULL,
	`locale` text DEFAULT 'en' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`admin_notes` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `journeys` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`region` text NOT NULL,
	`duration` text NOT NULL,
	`season` text NOT NULL,
	`group_size` text NOT NULL,
	`eyebrow` text NOT NULL,
	`title` text NOT NULL,
	`subtitle` text NOT NULL,
	`summary` text NOT NULL,
	`map_eyebrow` text NOT NULL,
	`map_heading` text NOT NULL,
	`map_intro` text NOT NULL,
	`meta_title` text NOT NULL,
	`meta_description` text NOT NULL,
	`tourist_types` text NOT NULL,
	`stops` text NOT NULL,
	`inclusions` text NOT NULL,
	`map` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `journeys_slug_unique` ON `journeys` (`slug`);