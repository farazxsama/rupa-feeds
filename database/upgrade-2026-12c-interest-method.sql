-- =====================================================================
-- Rupa Feeds — interest method per credit bill (December 2026)
--
-- Import ONCE in phpMyAdmin (Import tab), AFTER upgrade-2026-12b-billing-v2.sql.
-- New installs don't need this: schema.sql already contains it.
--
-- Each credit bill remembers how its monthly interest is worked out:
-- simple / compound (on the bill date every month), calendar (1st of every
-- month) or daily (day-wise). Existing bills stay "simple" (how they were
-- calculated until now).
--
-- "Duplicate column name" means this file was already imported.
-- =====================================================================

ALTER TABLE `sales`
  ADD COLUMN `interest_method` VARCHAR(10) NOT NULL DEFAULT 'simple' AFTER `interest_rate`;
