ALTER TABLE `shops` ADD `sync_status` text DEFAULT 'synced' NOT NULL;
CREATE INDEX `shops_pending_idx` ON `shops` (`admin_id`,`sync_status`);
