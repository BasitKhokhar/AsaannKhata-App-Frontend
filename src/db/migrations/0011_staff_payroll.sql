CREATE TABLE IF NOT EXISTS `staff_expenses` (`id` text PRIMARY KEY NOT NULL, `shop_id` text NOT NULL, `staff_id` text NOT NULL, `amount` real NOT NULL, `description` text NOT NULL, `expense_type` text DEFAULT 'REIMBURSEMENT' NOT NULL, `expense_date` text NOT NULL, `month_key` text NOT NULL, `sync_status` text DEFAULT 'pending' NOT NULL, `created_at` text NOT NULL);
CREATE INDEX IF NOT EXISTS `staff_expenses_shop_month_idx` ON `staff_expenses` (`shop_id`,`month_key`);
CREATE INDEX IF NOT EXISTS `staff_expenses_staff_idx` ON `staff_expenses` (`staff_id`);
