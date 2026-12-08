-- SOLID UPNVJ: data contoh untuk mencoba aplikasi di komputer sendiri.
--
-- Cara pakai: impor schema.sql dulu, lalu impor file ini (phpMyAdmin tab Import,
-- atau: mysql -u root < backend/database/seed.sql).
--
-- PERHATIAN: file ini MENGOSONGKAN semua tabel solid_upnvj sebelum mengisi data contoh,
-- jadi jangan dijalankan di database yang datanya mau disimpan. Aman diimpor berulang kali.
--
-- Semua akun memakai password: demo12345
--   demo        akun utama untuk mencoba: punya teman, DM, grup, rencana, dan notifikasi
--   ayu.feb, beni.ft, cici.fh, dika.fikes, eka.fisip, fira.fk, gita.fik, hadi.feb, intan.ft
--
-- Waktu dihitung relatif dari sekarang (WIB), jadi chat dan rencana selalu terlihat baru.

USE solid_upnvj;
SET NAMES utf8mb4;

SET @now = UTC_TIMESTAMP() + INTERVAL 7 HOUR;
SET @pw = '$2y$12$3u8x9MVtDoysWprIEw2BzOs.sYrGzJ9TNBIJYYuM7M5PQ2INdN.je'; -- hash dari "demo12345"

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE world_chat;
TRUNCATE TABLE world_presence;
TRUNCATE TABLE notifications;
TRUNCATE TABLE room_presence;
TRUNCATE TABLE login_attempts;
TRUNCATE TABLE plan_rsvps;
TRUNCATE TABLE messages;
TRUNCATE TABLE plans;
TRUNCATE TABLE conversation_members;
TRUNCATE TABLE conversations;
TRUNCATE TABLE friendships;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- Pengguna. interests: kode minat dipisah koma (maks 5). ukm/ksm/ormawa: dipisah ", ".
-- avatar: skin 0-5, hairStyle 0-6, hairColor 0-7, face 0-3, outfit 0-3, outfitColor 0-7, pants 0-3, acc 0-3.
INSERT INTO users (id, username, email, pass_hash, name, nickname, roblox, instagram, bio, interests, ukm, ksm, ormawa, faculty, angkatan, avatar, created_at, last_seen) VALUES
(1, 'demo', 'demo@solid.test', @pw, 'Demo Pengguna', 'Demo', 'demo_rbx', 'demo.solid', 'Akun contoh. Suka ngoding sambil ngopi.', 'ngoding,kopi,gaming', 'Futsal', 'KSM Programming', 'BEM FIK', 'FIK', 2024,
  '{"skin":2,"hairStyle":1,"hairColor":0,"face":0,"outfit":1,"outfitColor":2,"pants":0,"acc":0}', @now - INTERVAL 30 DAY, @now),
(2, 'ayu.feb', 'ayu@solid.test', @pw, 'Ayu Lestari', 'Ayu', '', 'ayu.lestari', 'Anak FEB yang hobi kulineran di Blok M.', 'kuliner,foto,traveling', 'Paduan Suara', '', 'HIMA Manajemen', 'FEB', 2023,
  '{"skin":1,"hairStyle":4,"hairColor":5,"face":1,"outfit":2,"outfitColor":4,"pants":1,"acc":1}', @now - INTERVAL 28 DAY, @now - INTERVAL 5 MINUTE),
(3, 'beni.ft', 'beni@solid.test', @pw, 'Beni Saputra', 'Beni', 'benibuilds', '', 'Teknik Mesin. Kapten futsal lintas fakultas.', 'futsal,basket,gaming', 'Futsal, Basket', 'KSM Robotik', '', 'FT', 2022,
  '{"skin":3,"hairStyle":2,"hairColor":1,"face":2,"outfit":0,"outfitColor":3,"pants":2,"acc":0}', @now - INTERVAL 27 DAY, @now - INTERVAL 1 HOUR),
(4, 'cici.fh', 'cici@solid.test', @pw, 'Cici Ramadhani', 'Cici', '', 'cici.rmd', 'Hukum, suka debat dan baca novel.', 'baca,film,musik', '', 'KSM Debat', 'BEM FH', 'FH', 2024,
  '{"skin":0,"hairStyle":5,"hairColor":2,"face":1,"outfit":3,"outfitColor":1,"pants":0,"acc":2}', @now - INTERVAL 20 DAY, @now - INTERVAL 2 HOUR),
(5, 'dika.fikes', 'dika@solid.test', @pw, 'Dika Pratama', 'Dika', '', '', 'Gizi. Lagi cari teman lari pagi.', 'futsal,kuliner,musik', 'Futsal', '', '', 'FIKES', 2023,
  '{"skin":4,"hairStyle":0,"hairColor":0,"face":0,"outfit":1,"outfitColor":5,"pants":1,"acc":0}', @now - INTERVAL 25 DAY, @now - INTERVAL 30 MINUTE),
(6, 'eka.fisip', 'eka@solid.test', @pw, 'Eka Wulandari', 'Eka', '', 'eka.wln', 'Hubungan Internasional. Pecinta film dan kopi.', 'film,kopi,desain', 'Teater', '', 'HIMA HI', 'FISIP', 2025,
  '{"skin":1,"hairStyle":6,"hairColor":4,"face":3,"outfit":2,"outfitColor":6,"pants":0,"acc":3}', @now - INTERVAL 10 DAY, @now - INTERVAL 3 HOUR),
(7, 'fira.fk', 'fira@solid.test', @pw, 'Fira Anindya', 'Fira', '', '', 'Kedokteran. Fotografi di waktu luang.', 'foto,baca', 'Fotografi', '', '', 'FK', 2022,
  '{"skin":2,"hairStyle":3,"hairColor":6,"face":0,"outfit":3,"outfitColor":0,"pants":3,"acc":1}', @now - INTERVAL 18 DAY, @now - INTERVAL 1 DAY),
(8, 'gita.fik', 'gita@solid.test', @pw, 'Gita Maharani', 'Gita', 'gitacodes', 'gita.mhr', 'Sistem Informasi. Ngoding dan desain UI.', 'ngoding,desain,kopi', '', 'KSM Programming', 'HIMA SI', 'FIK', 2023,
  '{"skin":0,"hairStyle":4,"hairColor":3,"face":1,"outfit":0,"outfitColor":7,"pants":2,"acc":2}', @now - INTERVAL 26 DAY, @now - INTERVAL 10 MINUTE),
(9, 'hadi.feb', 'hadi@solid.test', @pw, 'Hadi Nugroho', 'Hadi', '', '', 'Akuntansi. Main gitar di UKM musik.', 'musik,gaming', 'Musik', '', '', 'FEB', 2025,
  '{"skin":5,"hairStyle":1,"hairColor":0,"face":2,"outfit":1,"outfitColor":1,"pants":0,"acc":0}', @now - INTERVAL 8 DAY, @now - INTERVAL 2 DAY),
(10, 'intan.ft', 'intan@solid.test', @pw, 'Intan Permata', 'Intan', '', 'intan.prm', 'Teknik Industri. Suka jalan-jalan dan kopi.', 'traveling,kopi,ngoding', '', 'KSM Robotik', 'BEM FT', 'FT', 2024,
  '{"skin":3,"hairStyle":5,"hairColor":7,"face":3,"outfit":2,"outfitColor":3,"pants":1,"acc":3}', @now - INTERVAL 15 DAY, @now - INTERVAL 4 HOUR);

-- Pertemanan. user_a selalu id yang lebih kecil.
INSERT INTO friendships (user_a, user_b, requester_id, status, created_at) VALUES
(1, 2, 2, 'accepted', @now - INTERVAL 20 DAY),
(1, 3, 1, 'accepted', @now - INTERVAL 18 DAY),
(1, 5, 5, 'accepted', @now - INTERVAL 12 DAY),
(1, 8, 1, 'accepted', @now - INTERVAL 9 DAY),
(1, 4, 4, 'pending',  @now - INTERVAL 3 HOUR),   -- permintaan masuk untuk demo
(1, 6, 6, 'pending',  @now - INTERVAL 40 MINUTE), -- permintaan masuk untuk demo
(1, 7, 1, 'pending',  @now - INTERVAL 1 DAY),    -- permintaan keluar dari demo
(2, 3, 2, 'accepted', @now - INTERVAL 15 DAY),
(2, 9, 9, 'accepted', @now - INTERVAL 6 DAY),
(3, 10, 3, 'accepted', @now - INTERVAL 10 DAY),
(5, 8, 8, 'accepted', @now - INTERVAL 11 DAY),
(8, 10, 10, 'pending', @now - INTERVAL 2 DAY);

-- Percakapan: tiga DM milik demo dan dua grup. dm_key = "idKecil:idBesar".
-- Kode undangan 6 huruf dari ABCDEFGHJKLMNPQRSTUVWXYZ23456789.
INSERT INTO conversations (id, type, name, description, invite_code, dm_key, created_by, created_at) VALUES
(1, 'dm', NULL, '', NULL, '1:2', 2, @now - INTERVAL 20 DAY),
(2, 'dm', NULL, '', NULL, '1:3', 1, @now - INTERVAL 18 DAY),
(3, 'dm', NULL, '', NULL, '1:8', 1, @now - INTERVAL 9 DAY),
(4, 'group', 'Futsal Lintas Fakultas', 'Main tiap Jumat sore, siapa aja boleh ikut.', 'FUTS4L', NULL, 3, @now - INTERVAL 14 DAY),
(5, 'group', 'Ngopi & Ngoding', 'Belajar bareng sambil ngopi.', 'KPNG26', NULL, 8, @now - INTERVAL 7 DAY);

-- Rencana ketemu (dibuat sebelum pesan karena pesan jenis plan menunjuk ke sini).
INSERT INTO plans (id, conv_id, creator_id, title, place_key, place_name, starts_at, note, created_at) VALUES
(1, 4, 3, 'Futsal Jumat sore', 'kampus-pl', 'Kampus Pondok Labu', DATE(@now) + INTERVAL 2 DAY + INTERVAL 16 HOUR, 'Bawa sepatu futsal, iuran lapangan 20rb.', @now - INTERVAL 1 DAY),
(2, 5, 8, 'Ngoding bareng di Blok M', 'blok-m', 'Blok M', DATE(@now) + INTERVAL 4 DAY + INTERVAL 13 HOUR, 'Bawa laptop, kita bahas tugas web.', @now - INTERVAL 5 HOUR);

-- Pesan. user_id NULL untuk pesan sistem. Isi pesan jenis plan = judul rencana.
INSERT INTO messages (id, conv_id, user_id, kind, body, plan_id, created_at) VALUES
-- DM demo dan Ayu (2 pesan terakhir belum dibaca demo)
(1, 1, 2, 'text', 'Hai! Aku Ayu dari FEB, salam kenal ya.', NULL, @now - INTERVAL 20 DAY),
(2, 1, 1, 'text', 'Halo Ayu! Aku Demo dari FIK. Salam kenal juga.', NULL, @now - INTERVAL 20 DAY + INTERVAL 5 MINUTE),
(3, 1, 2, 'text', 'Kamu suka kulineran nggak? Ada tempat bakso enak di Blok M.', NULL, @now - INTERVAL 2 DAY),
(4, 1, 1, 'text', 'Suka banget, kapan-kapan ajak ya.', NULL, @now - INTERVAL 2 DAY + INTERVAL 10 MINUTE),
(5, 1, 2, 'text', 'Sabtu ini gimana?', NULL, @now - INTERVAL 20 MINUTE),
(6, 1, 2, 'text', 'Nanti aku share lokasinya.', NULL, @now - INTERVAL 19 MINUTE),
-- DM demo dan Beni (sudah dibaca semua)
(7, 2, 1, 'text', 'Ben, grup futsal masih nerima anggota?', NULL, @now - INTERVAL 15 DAY),
(8, 2, 3, 'text', 'Masih dong, aku masukin ya.', NULL, @now - INTERVAL 15 DAY + INTERVAL 3 MINUTE),
(9, 2, 1, 'text', 'Mantap, makasih!', NULL, @now - INTERVAL 15 DAY + INTERVAL 4 MINUTE),
-- DM demo dan Gita (1 belum dibaca)
(10, 3, 1, 'text', 'Git, kamu ambil kelas Pemrograman Web juga?', NULL, @now - INTERVAL 9 DAY),
(11, 3, 8, 'text', 'Iya! Kelas B. Nanti belajar bareng di grup Ngopi & Ngoding aja.', NULL, @now - INTERVAL 1 HOUR),
-- Grup Futsal Lintas Fakultas
(12, 4, NULL, 'system', 'Beni membuat grup ini', NULL, @now - INTERVAL 14 DAY),
(13, 4, NULL, 'system', 'Beni menambahkan Ayu, Demo', NULL, @now - INTERVAL 14 DAY + INTERVAL 1 MINUTE),
(14, 4, NULL, 'system', 'Dika bergabung', NULL, @now - INTERVAL 11 DAY),
(15, 4, 3, 'text', 'Halo semua! Rencananya main tiap Jumat sore ya.', NULL, @now - INTERVAL 11 DAY + INTERVAL 1 HOUR),
(16, 4, 5, 'text', 'Siap, aku ikut terus.', NULL, @now - INTERVAL 11 DAY + INTERVAL 2 HOUR),
(17, 4, 3, 'plan', 'Futsal Jumat sore', 1, @now - INTERVAL 1 DAY),
(18, 4, 2, 'text', 'Aku jadi supporter aja ya hehe.', NULL, @now - INTERVAL 3 HOUR),
-- Grup Ngopi & Ngoding
(19, 5, NULL, 'system', 'Gita membuat grup ini', NULL, @now - INTERVAL 7 DAY),
(20, 5, NULL, 'system', 'Gita menambahkan Demo, Dika', NULL, @now - INTERVAL 7 DAY + INTERVAL 1 MINUTE),
(21, 5, NULL, 'system', 'Intan bergabung', NULL, @now - INTERVAL 6 DAY),
(22, 5, 8, 'text', 'Minggu ini kita bahas fetch API dan PHP ya.', NULL, @now - INTERVAL 6 DAY + INTERVAL 1 HOUR),
(23, 5, 10, 'text', 'Boleh, aku masih bingung soal session.', NULL, @now - INTERVAL 6 DAY + INTERVAL 2 HOUR),
(24, 5, 8, 'plan', 'Ngoding bareng di Blok M', 2, @now - INTERVAL 5 HOUR);

-- Anggota percakapan. last_read_id menentukan jumlah pesan belum dibaca.
INSERT INTO conversation_members (conv_id, user_id, role, last_read_id, joined_at) VALUES
(1, 1, 'member', 4, @now - INTERVAL 20 DAY),
(1, 2, 'member', 6, @now - INTERVAL 20 DAY),
(2, 1, 'member', 9, @now - INTERVAL 18 DAY),
(2, 3, 'member', 9, @now - INTERVAL 18 DAY),
(3, 1, 'member', 10, @now - INTERVAL 9 DAY),
(3, 8, 'member', 11, @now - INTERVAL 9 DAY),
(4, 3, 'owner',  18, @now - INTERVAL 14 DAY),
(4, 1, 'member', 16, @now - INTERVAL 14 DAY),
(4, 2, 'member', 18, @now - INTERVAL 14 DAY),
(4, 5, 'member', 17, @now - INTERVAL 11 DAY),
(5, 8, 'owner',  24, @now - INTERVAL 7 DAY),
(5, 1, 'member', 23, @now - INTERVAL 7 DAY),
(5, 5, 'member', 23, @now - INTERVAL 7 DAY),
(5, 10, 'member', 24, @now - INTERVAL 6 DAY);

-- Jawaban RSVP rencana.
INSERT INTO plan_rsvps (plan_id, user_id, status, updated_at) VALUES
(1, 3, 'going', @now - INTERVAL 1 DAY),
(1, 5, 'going', @now - INTERVAL 20 HOUR),
(1, 2, 'no',    @now - INTERVAL 3 HOUR),
(2, 8, 'going', @now - INTERVAL 5 HOUR),
(2, 10, 'going', @now - INTERVAL 4 HOUR);

-- Notifikasi lonceng. Teksnya sama dengan yang dibuat backend (users.php, chat.php, plans.php).
INSERT INTO notifications (user_id, actor_id, kind, body, seen, created_at) VALUES
(1, 8, 'friend_accept',  'menerima permintaan pertemananmu', 1, @now - INTERVAL 9 DAY),
(1, 8, 'group_add',      'menambahkanmu ke grup Ngopi & Ngoding', 1, @now - INTERVAL 7 DAY),
(1, 3, 'plan',           'membuat rencana "Futsal Jumat sore"', 1, @now - INTERVAL 1 DAY),
(1, 4, 'friend_request', 'mengirim permintaan pertemanan', 0, @now - INTERVAL 3 HOUR),
(1, 8, 'plan',           'membuat rencana "Ngoding bareng di Blok M"', 0, @now - INTERVAL 5 HOUR),
(1, 6, 'friend_request', 'mengirim permintaan pertemanan', 0, @now - INTERVAL 40 MINUTE),
(7, 1, 'friend_request', 'mengirim permintaan pertemanan', 0, @now - INTERVAL 1 DAY),
(8, 10, 'friend_request', 'mengirim permintaan pertemanan', 0, @now - INTERVAL 2 DAY),
(5, 8, 'group_add',      'menambahkanmu ke grup Ngopi & Ngoding', 1, @now - INTERVAL 7 DAY),
(5, 3, 'plan',           'membuat rencana "Futsal Jumat sore"', 0, @now - INTERVAL 1 DAY),
(10, 8, 'plan',          'membuat rencana "Ngoding bareng di Blok M"', 1, @now - INTERVAL 5 HOUR);
