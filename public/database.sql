-- ============================================================
-- ويكي فيلي (Wiki Feyli) — MySQL / MariaDB Schema for Hostinger
-- Charset: utf8mb4 (Full Arabic, Kurdish & Emoji Support)
-- Import this file via Hostinger hPanel -> phpMyAdmin -> Import
-- ============================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS `wiki_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(64) NOT NULL,
  `username_lower` VARCHAR(64) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `email` VARCHAR(190) DEFAULT NULL,
  `role` ENUM('editor', 'reviewer', 'admin') NOT NULL DEFAULT 'editor',
  `signature` VARCHAR(80) NOT NULL,
  `joined_at` VARCHAR(64) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_wiki_users_username_lower` (`username_lower`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wiki_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_wiki_sessions_token_hash` (`token_hash`),
  KEY `idx_wiki_sessions_user_id` (`user_id`),
  KEY `idx_wiki_sessions_expires_at` (`expires_at`),
  CONSTRAINT `fk_wiki_sessions_user`
    FOREIGN KEY (`user_id`) REFERENCES `wiki_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wiki_watchlist` (
  `user_id` BIGINT UNSIGNED NOT NULL,
  `article_slug` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`, `article_slug`),
  CONSTRAINT `fk_wiki_watchlist_user`
    FOREIGN KEY (`user_id`) REFERENCES `wiki_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wiki_articles` (
  `slug` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `short_description` VARCHAR(500) NOT NULL DEFAULT '',
  `featured_status` ENUM('featured', 'good', 'standard') NOT NULL DEFAULT 'standard',
  `article_json` LONGTEXT NOT NULL,
  `last_modified` VARCHAR(80) NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`slug`),
  KEY `idx_wiki_articles_updated_at` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wiki_recent_changes` (
  `id` VARCHAR(96) NOT NULL,
  `article_slug` VARCHAR(255) NOT NULL,
  `article_title` VARCHAR(255) NOT NULL,
  `namespace` ENUM('مقالة', 'نقاش') NOT NULL DEFAULT 'مقالة',
  `timestamp_label` VARCHAR(80) NOT NULL,
  `author` VARCHAR(80) NOT NULL,
  `summary` VARCHAR(500) NOT NULL,
  `is_minor` TINYINT(1) NOT NULL DEFAULT 0,
  `is_new` TINYINT(1) NOT NULL DEFAULT 0,
  `delta_bytes` INT NOT NULL DEFAULT 0,
  `size_bytes` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_wiki_rc_created_at` (`created_at`),
  KEY `idx_wiki_rc_article_slug` (`article_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
