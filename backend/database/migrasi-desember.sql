-- Untuk database yang sudah dibuat dari schema.sql versi lama (sebelum revisi tim FE bulan Desember).
-- Database baru tidak perlu file ini, cukup impor schema.sql.
-- Dipakai di MariaDB (XAMPP). Aman dijalankan ulang.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS ukm VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ksm VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ormawa VARCHAR(255) NOT NULL DEFAULT '';

-- Kalau kolom sudah ada dari versi sebelumnya (VARCHAR(60)), lebarkan supaya muat banyak UKM/KSM.
ALTER TABLE users
  MODIFY ukm VARCHAR(255) NOT NULL DEFAULT '',
  MODIFY ksm VARCHAR(255) NOT NULL DEFAULT '',
  MODIFY ormawa VARCHAR(255) NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  actor_id INT UNSIGNED NULL,
  kind VARCHAR(20) NOT NULL,
  body VARCHAR(160) NOT NULL,
  seen TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  KEY idx_notif_user (user_id, id),
  CONSTRAINT fk_nt_u FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_nt_a FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS world_presence (
  user_id INT UNSIGNED NOT NULL PRIMARY KEY,
  x DOUBLE NOT NULL DEFAULT 0,
  z DOUBLE NOT NULL DEFAULT 0,
  ry DOUBLE NOT NULL DEFAULT 0,
  emote VARCHAR(10) NOT NULL DEFAULT '',
  emote_at BIGINT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL,
  CONSTRAINT fk_wp_u FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS world_chat (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  body VARCHAR(120) NOT NULL,
  created_at DATETIME NOT NULL,
  KEY idx_wc_time (created_at),
  CONSTRAINT fk_wc_u FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
