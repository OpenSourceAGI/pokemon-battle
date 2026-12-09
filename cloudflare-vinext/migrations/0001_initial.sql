-- Better Auth + Showdown schema for pokemon-showdown-vinext (D1 / SQLite)

CREATE TABLE `user` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL UNIQUE,
	`email_verified` integer DEFAULT false NOT NULL,
	`image` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`is_anonymous` integer
);

CREATE TABLE `session` (
	`id` text PRIMARY KEY NOT NULL,
	`expires_at` integer NOT NULL,
	`token` text NOT NULL UNIQUE,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`ip_address` text,
	`user_agent` text,
	`user_id` text NOT NULL REFERENCES `user`(`id`) ON DELETE cascade
);
CREATE INDEX `session_user_id_idx` ON `session` (`user_id`);

CREATE TABLE `account` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text NOT NULL,
	`provider_id` text NOT NULL,
	`user_id` text NOT NULL REFERENCES `user`(`id`) ON DELETE cascade,
	`access_token` text,
	`refresh_token` text,
	`id_token` text,
	`access_token_expires_at` integer,
	`refresh_token_expires_at` integer,
	`scope` text,
	`password` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
CREATE INDEX `account_user_id_idx` ON `account` (`user_id`);

CREATE TABLE `verification` (
	`id` text PRIMARY KEY NOT NULL,
	`identifier` text NOT NULL,
	`value` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer,
	`updated_at` integer
);
CREATE INDEX `verification_identifier_idx` ON `verification` (`identifier`);

CREATE TABLE `users` (
	`userid` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`auth_user_id` text NOT NULL UNIQUE REFERENCES `user`(`id`) ON DELETE cascade,
	`created_at` integer NOT NULL
);

CREATE TABLE `battles` (
	`id` text PRIMARY KEY NOT NULL,
	`format` text NOT NULL,
	`rated` integer DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	`p1` text NOT NULL,
	`p2` text,
	`winner` text,
	`turns` integer,
	`log` text,
	`input_log` text,
	`created_at` integer NOT NULL,
	`ended_at` integer
);
CREATE INDEX `battles_status_created` ON `battles` (`status`, `created_at`);
CREATE INDEX `battles_format_created` ON `battles` (`format`, `created_at`);
CREATE INDEX `battles_p1` ON `battles` (`p1`, `created_at`);
CREATE INDEX `battles_p2` ON `battles` (`p2`, `created_at`);

CREATE TABLE `ladder` (
	`userid` text NOT NULL,
	`format` text NOT NULL,
	`elo` real DEFAULT 1000 NOT NULL,
	`w` integer DEFAULT 0 NOT NULL,
	`l` integer DEFAULT 0 NOT NULL,
	`t` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY (`userid`, `format`)
);
CREATE INDEX `ladder_format_elo` ON `ladder` (`format`, `elo`);
