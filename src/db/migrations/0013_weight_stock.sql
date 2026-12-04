ALTER TABLE `products` ADD `stock_weight_grams` real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bill_items` ADD `weight_grams` real;
