-- =====================================================================
-- Rupa Feeds — billing upgrade v2 (December 2026)
--
-- Import ONCE in phpMyAdmin (Import tab) on a database that already has
-- the billing tables (upgrade-2026-12-billing.sql or a recent schema.sql).
-- New installs don't need this: schema.sql already contains everything.
--
-- Adds: feed types (catalogue) + stock per branch, Rupa / RK brand on bills,
-- optional customer phone + photo, custom bill numbers per brand,
-- credit bills with monthly interest and a payment ledger.
--
-- If phpMyAdmin stops with "Duplicate column name" or "already exists",
-- this file was already imported — nothing else to do.
-- =====================================================================

-- Customers: phone is optional now (several customers may have none), photo is optional.
ALTER TABLE `customers`
  MODIFY `phone` VARCHAR(20) NULL,
  ADD COLUMN `photo` VARCHAR(255) NOT NULL DEFAULT '' AFTER `village`;
UPDATE `customers` SET `phone` = NULL WHERE `phone` = '';

-- Bills: brand, credit interest, what was paid at the counter, customer photo snapshot.
ALTER TABLE `sales`
  ADD COLUMN `brand`          VARCHAR(10)   NOT NULL DEFAULT 'rupa' AFTER `bill_no`,
  ADD COLUMN `customer_photo` VARCHAR(255)  NOT NULL DEFAULT '' AFTER `customer_village`,
  ADD COLUMN `initial_paid`   DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER `amount_paid`,
  ADD COLUMN `interest_rate`  DECIMAL(5,2)  NOT NULL DEFAULT 0 AFTER `initial_paid`;
UPDATE `sales` SET `initial_paid` = `amount_paid`;

-- Separate bill number series per brand (RF… for Rupa Feeds, RK… for RK Feeds).
ALTER TABLE `bill_counters`
  ADD COLUMN `brand` VARCHAR(10) NOT NULL DEFAULT 'rupa' FIRST,
  DROP PRIMARY KEY,
  ADD PRIMARY KEY (`brand`, `branch_id`, `year`);

-- Feed types the super admin manages (Floating / Sinking / Polyculture → types).
CREATE TABLE IF NOT EXISTS `billing_products` (
  `id`          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `category`    VARCHAR(60)   NOT NULL,
  `type_name`   VARCHAR(80)   NOT NULL,
  `bag_size_kg` DECIMAL(7,2)  NULL,
  `rate`        DECIMAL(10,2) NOT NULL DEFAULT 0,
  `is_active`   TINYINT(1)    NOT NULL DEFAULT 1,
  `sort_order`  INT           NOT NULL DEFAULT 0,
  `created_at`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_billing_products_name` (`category`, `type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bill lines remember which feed type they were (for stock).
ALTER TABLE `sale_items`
  ADD COLUMN `product_id` INT UNSIGNED NULL AFTER `sale_id`,
  ADD KEY `idx_sale_items_product_id` (`product_id`),
  ADD CONSTRAINT `fk_sale_items_product` FOREIGN KEY (`product_id`) REFERENCES `billing_products` (`id`) ON DELETE RESTRICT;

-- Stock received / corrected per branch. Stock in hand = these moves − bags sold.
CREATE TABLE IF NOT EXISTS `stock_moves` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `branch_id`       INT UNSIGNED NOT NULL,
  `product_id`      INT UNSIGNED NOT NULL,
  `qty`             INT          NOT NULL,
  `kind`            VARCHAR(10)  NOT NULL DEFAULT 'in',
  `note`            VARCHAR(255) NOT NULL DEFAULT '',
  `moved_on`        DATE         NOT NULL,
  `created_by_name` VARCHAR(100) NOT NULL DEFAULT '',
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_stock_moves_branch` (`branch_id`, `product_id`),
  KEY `idx_stock_moves_product` (`product_id`),
  CONSTRAINT `fk_stock_moves_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_stock_moves_product` FOREIGN KEY (`product_id`) REFERENCES `billing_products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Money received after the bill was made (part / full payments of a balance or credit).
CREATE TABLE IF NOT EXISTS `sale_payments` (
  `id`              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `sale_id`         INT UNSIGNED  NOT NULL,
  `amount`          DECIMAL(12,2) NOT NULL,
  `paid_on`         DATE          NOT NULL,
  `mode`            VARCHAR(20)   NOT NULL DEFAULT 'cash',
  `note`            VARCHAR(255)  NOT NULL DEFAULT '',
  `created_by_name` VARCHAR(100)  NOT NULL DEFAULT '',
  `updated_by_name` VARCHAR(100)  NOT NULL DEFAULT '',
  `created_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sale_payments_sale` (`sale_id`, `paid_on`),
  CONSTRAINT `fk_sale_payments_sale` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Payments recorded before this upgrade were added straight to amount_paid;
-- they stay counted in initial_paid (copied above), so balances don't change.
