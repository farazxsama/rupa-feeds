-- =====================================================================
-- Rupa Feeds website — database schema (MySQL 5.7+ / MariaDB 10.3+)
--
-- Hostinger: hPanel → Databases → phpMyAdmin → select your database →
-- "Import" → choose this file → Go.  Safe to re-run: every table is
-- created only if it does not exist yet; existing data is never touched.
--
-- Content is stored as JSON text (LONGTEXT) so new fields can be added in
-- the admin without schema changes. Until a table has rows, the website
-- shows its built-in default content.
--
-- The first admin account is created from the website itself:
-- open /admin/login after deploying and follow "Create the first admin".
-- =====================================================================

SET NAMES utf8mb4;

-- Users (dashboard + billing) -----------------------------------------
--   role  super_admin: website content + billing for every branch + users
--         staff:       billing counter for one branch (branch_id)
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username`      VARCHAR(64)  NOT NULL,
  `password_hash` VARCHAR(100) NOT NULL,
  `full_name`     VARCHAR(100) NOT NULL DEFAULT '',
  `role`          VARCHAR(20)  NOT NULL DEFAULT 'super_admin',
  `branch_id`     INT UNSIGNED NULL,
  `is_active`     TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `last_login_at` DATETIME     NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_users_username` (`username`),
  KEY `idx_admin_users_branch` (`branch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Page documents (settings, home, about, contact, …) ------------------
CREATE TABLE IF NOT EXISTS `site_content` (
  `content_key` VARCHAR(64) NOT NULL,
  `data`        LONGTEXT    NOT NULL,
  `updated_at`  DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by`  VARCHAR(64) NULL,
  PRIMARY KEY (`content_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Collections: one table each, same layout ---------------------------
--   title      copy of the entry's name/title (for browsing in phpMyAdmin)
--   slug       unique key (products only, NULL elsewhere)
--   data       the entry as JSON
CREATE TABLE IF NOT EXISTS `products` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(191) NULL,
  `title`      VARCHAR(255) NOT NULL DEFAULT '',
  `data`       LONGTEXT     NOT NULL,
  `sort_order` INT          NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  KEY `idx_products_order` (`sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `branches` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(191) NULL,
  `title`      VARCHAR(255) NOT NULL DEFAULT '',
  `data`       LONGTEXT     NOT NULL,
  `sort_order` INT          NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_branches_slug` (`slug`),
  KEY `idx_branches_order` (`sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `testimonials` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(191) NULL,
  `title`      VARCHAR(255) NOT NULL DEFAULT '',
  `data`       LONGTEXT     NOT NULL,
  `sort_order` INT          NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_testimonials_slug` (`slug`),
  KEY `idx_testimonials_order` (`sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `certifications` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(191) NULL,
  `title`      VARCHAR(255) NOT NULL DEFAULT '',
  `data`       LONGTEXT     NOT NULL,
  `sort_order` INT          NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_certifications_slug` (`slug`),
  KEY `idx_certifications_order` (`sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `videos` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(191) NULL,
  `title`      VARCHAR(255) NOT NULL DEFAULT '',
  `data`       LONGTEXT     NOT NULL,
  `sort_order` INT          NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_videos_slug` (`slug`),
  KEY `idx_videos_order` (`sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery_images` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug`       VARCHAR(191) NULL,
  `title`      VARCHAR(255) NOT NULL DEFAULT '',
  `data`       LONGTEXT     NOT NULL,
  `sort_order` INT          NOT NULL DEFAULT 0,
  `is_active`  TINYINT(1)   NOT NULL DEFAULT 1,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_gallery_images_slug` (`slug`),
  KEY `idx_gallery_images_order` (`sort_order`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Contact form submissions --------------------------------------------
CREATE TABLE IF NOT EXISTS `contact_inquiries` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(80)  NOT NULL,
  `last_name`  VARCHAR(80)  NOT NULL DEFAULT '',
  `email`      VARCHAR(254) NOT NULL DEFAULT '',
  `phone`      VARCHAR(30)  NOT NULL DEFAULT '',
  `subject`    VARCHAR(120) NOT NULL DEFAULT '',
  `message`    TEXT         NOT NULL,
  `is_read`    TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_inquiries_created` (`created_at`),
  KEY `idx_inquiries_read` (`is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Uploaded files (stored on disk in UPLOAD_DIR, served from /media/…) --
CREATE TABLE IF NOT EXISTS `media` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `filename`      VARCHAR(191) NOT NULL,
  `original_name` VARCHAR(255) NOT NULL DEFAULT '',
  `mime_type`     VARCHAR(100) NOT NULL,
  `size_bytes`    INT UNSIGNED NOT NULL DEFAULT 0,
  `url`           VARCHAR(500) NOT NULL,
  `alt`           VARCHAR(255) NOT NULL DEFAULT '',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_media_filename` (`filename`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- Billing (branch counters)
-- Branches are the rows of the `branches` table above (Admin → Lists →
-- Branches). A branch that has bills cannot be deleted.
-- =====================================================================

-- One row per customer, identified by phone number (digits only) when there is one.
CREATE TABLE IF NOT EXISTS `customers` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(120) NOT NULL,
  `phone`      VARCHAR(20)  NULL,
  `village`    VARCHAR(160) NOT NULL DEFAULT '',
  `photo`      VARCHAR(255) NOT NULL DEFAULT '',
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
  `brand`           VARCHAR(10)   NOT NULL DEFAULT 'rupa',
  `branch_id`       INT UNSIGNED  NOT NULL,
  `customer_id`     INT UNSIGNED  NOT NULL,
  `customer_name`   VARCHAR(120)  NOT NULL,
  `customer_phone`  VARCHAR(20)   NOT NULL,
  `customer_village` VARCHAR(160) NOT NULL DEFAULT '',
  `customer_photo`  VARCHAR(255)  NOT NULL DEFAULT '',
  `sale_date`       DATE          NOT NULL,
  `total_bags`      INT UNSIGNED  NOT NULL DEFAULT 0,
  `subtotal`        DECIMAL(12,2) NOT NULL DEFAULT 0,
  `discount`        DECIMAL(12,2) NOT NULL DEFAULT 0,
  `total`           DECIMAL(12,2) NOT NULL DEFAULT 0,
  `amount_paid`     DECIMAL(12,2) NOT NULL DEFAULT 0,
  `initial_paid`    DECIMAL(12,2) NOT NULL DEFAULT 0,
  `interest_rate`   DECIMAL(5,2)  NOT NULL DEFAULT 0,
  `interest_method` VARCHAR(10)   NOT NULL DEFAULT 'simple',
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

-- Lines of a bill (feed, number of bags, rate).
CREATE TABLE IF NOT EXISTS `sale_items` (
  `id`           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `sale_id`      INT UNSIGNED  NOT NULL,
  `product_id`   INT UNSIGNED  NULL,
  `product_name` VARCHAR(120)  NOT NULL,
  `bag_size_kg`  DECIMAL(7,2)  NULL,
  `bags`         INT UNSIGNED  NOT NULL,
  `rate`         DECIMAL(10,2) NOT NULL DEFAULT 0,
  `amount`       DECIMAL(12,2) NOT NULL DEFAULT 0,
  `sort_order`   INT           NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_sale_items_sale` (`sale_id`, `sort_order`),
  KEY `idx_sale_items_product` (`product_name`),
  KEY `idx_sale_items_product_id` (`product_id`),
  CONSTRAINT `fk_sale_items_sale` FOREIGN KEY (`sale_id`) REFERENCES `sales` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sale_items_product` FOREIGN KEY (`product_id`) REFERENCES `billing_products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Running bill number per brand, branch and year (RF<branch>-<year>-00001 / RK…).
CREATE TABLE IF NOT EXISTS `bill_counters` (
  `brand`     VARCHAR(10)  NOT NULL DEFAULT 'rupa',
  `branch_id` INT UNSIGNED NOT NULL,
  `year`      SMALLINT     NOT NULL,
  `last_no`   INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`brand`, `branch_id`, `year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
