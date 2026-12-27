CREATE TABLE `inquiry_notifications` (
	`inquiry_id` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` integer NOT NULL,
	`claimed_at` integer,
	`last_error` text,
	`message_id` text,
	`sent_at` integer,
	CONSTRAINT `fk_inquiry_notifications_inquiry_id_inquiries_id_fk` FOREIGN KEY (`inquiry_id`) REFERENCES `inquiries`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX `inquiry_notifications_state_next_attempt_at_idx` ON `inquiry_notifications` (`state`,`next_attempt_at`);