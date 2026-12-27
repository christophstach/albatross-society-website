ALTER TABLE `auth_account` DROP COLUMN `must_change_password`;
--> statement-breakpoint
DELETE FROM `auth_session`;
--> statement-breakpoint
DELETE FROM `auth_account`;
--> statement-breakpoint
DELETE FROM `auth_user`;
--> statement-breakpoint
DELETE FROM `auth_verification`;
--> statement-breakpoint
DELETE FROM `auth_rate_limit`;
