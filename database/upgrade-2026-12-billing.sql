-- =====================================================================
-- Rupa Feeds — upgrade for databases created BEFORE the billing update
-- (December 2026). Run ONCE in phpMyAdmin → your database → Import.
--
-- New installs don't need this: database/schema.sql already includes it.
-- If phpMyAdmin says "Duplicate column name", this upgrade was already
-- applied — that's fine, nothing else to do.
-- =====================================================================

SET NAMES utf8mb4;

-- Users get a role and (for counter staff) a branch. Existing accounts
-- become super admins.
ALTER TABLE `admin_users`
  ADD COLUMN `full_name` VARCHAR(100) NOT NULL DEFAULT '' AFTER `password_hash`,
  ADD COLUMN `role`      VARCHAR(20)  NOT NULL DEFAULT 'super_admin' AFTER `full_name`,
  ADD COLUMN `branch_id` INT UNSIGNED NULL AFTER `role`,
  ADD COLUMN `is_active` TINYINT(1)   NOT NULL DEFAULT 1 AFTER `branch_id`,
  ADD KEY `idx_admin_users_branch` (`branch_id`);

-- The contact form now only requires name and phone.
ALTER TABLE `contact_inquiries` MODIFY `email` VARCHAR(254) NOT NULL DEFAULT '';

-- One row per customer, identified by phone number (digits only).
CREATE TABLE IF NOT EXISTS `customers` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(120) NOT NULL,
  `phone`      VARCHAR(20)  NOT NULL,
  `village`    VARCHAR(160) NOT NULL DEFAULT '',
  `notes`      VARCHAR(500) NOT NULL DEFAULT '',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customers_phone` (`phone`),
  KEY `idx_customers_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A bill. Customer name/phone are copied so old bills stay as printed.
CREATE TABLE IF NOT EXISTS `sales` (
  `id`              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `bill_no`         VARCHAR(32)   NOT NULL,
  `branch_id`       INT UNSIGNED  NOT NULL,
  `customer_id`     INT UNSIGNED  NOT NULL,
  `customer_name`   VARCHAR(120)  NOT NULL,
  `customer_phone`  VARCHAR(20)   NOT NULL,
  `customer_village` VARCHAR(160) NOT NULL DEFAULT '',
  `sale_date`       DATE          NOT NULL,
  `total_bags`      INT UNSIGNED  NOT NULL DEFAULT 0,
  `subtotal`        DECIMAL(12,2) NOT NULL DEFAULT 0,
  `discount`        DECIMAL(12,2) NOT NULL DEFAULT 0,
  `total`           DECIMAL(12,2) NOT NULL DEFAULT 0,
  `amount_paid`     DECIMAL(12,2) NOT NULL DEFAULT 0,
  `payment_mode`    VARCHAR(20)   NOT NULL,
  `payment_ref`     VARCHAR(64)   NOT NULL DEFAULT '',
  `vehicle_no`      VARCHAR(20)   NOT NULL DEFAULT '',
  `notes`           VARCHAR(500)  NOT NULL DEFAULT '',
  `created_by`      INT UNSIGNED  NULL,
  `created_by_name` VARCHAR(100)  NOT NULL DEFAULT '',
  `updated_by_name` VARCHAR(100)  NOT NULL DEFAULT '',
  `created_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sales_bill_no` (`bill_no`),
  KEY `idx_sales_branch_date` (`branch_id`, `sale_date`),
  KEY `idx_sales_customer` (`customer_id`, `sale_date`),
  KEY `idx_sales_date` (`sale_date`),
  CONSTRAINT `fk_sales_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_sales_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Lines of a bill (feed, number of bags, rate).
CREATE TABLE IF NOT EXISTS `sale_items` (
  `id`           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `sale_id`      INT UNSIGNED  NOT NULL,
  `product_name` VARCHAR(120)  NOT NULL,
  `bag_size_kg`  DECIMAL(7,2)  NULL,
  `bags`         INT UNSIGNED  NOT NULL,
  `rate`         DECIMAL(10,2) NOT NULL DEFAULT 0,
  `amount`       DECIMAL(12,2) NOT NULL DEFAULT 0,
  `sort_order`   INT           NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_sale_items_sale` (`sale_id`, `sort_order`),
  KEY `idx_sale_items_product` (`product_name`),
  CONSTRAINT `fk_sale_items_sale` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Running bill number per branch and year (RF<branch>-<year>-00001).
CREATE TABLE IF NOT EXISTS `bill_counters` (
  `branch_id` INT UNSIGNED NOT NULL,
  `year`      SMALLINT     NOT NULL,
  `last_no`   INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`branch_id`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
