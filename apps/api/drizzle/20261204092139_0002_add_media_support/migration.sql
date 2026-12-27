ALTER TABLE `journeys` ADD `cover_image` text;

CREATE TABLE `site_media` (
	`slot` text PRIMARY KEY NOT NULL,
	`image_url` text NOT NULL,
	`image_key` text,
	`alt` text,
	`updated_at` integer NOT NULL
);
