# SOLID UPNVJ

Social Online Link for Inter-Department. Web chat dan pertemanan lintas fakultas UPNVJ: cari teman lewat ID, grup, rencana ketemu dengan saran tempat, minat, avatar, dan ruang 3D.

Stack: HTML5, CSS, JavaScript biasa (tanpa framework), PHP 8 (PDO), MySQL atau MariaDB. Jalan di komputer sendiri.

## Isi folder

```
solid/
├── frontend/              semua yang tampil di browser
│   ├── index.html         halaman aplikasi (isinya dirender app.js)
│   ├── landing.html       halaman perkenalan
│   └── assets/
│       ├── css/app.css    semua gaya
│       └── js/
│           ├── api.js     satu fungsi API.call(action, data) ke backend
│           ├── app.js     layar: login, chat, teman, jadwal, profil
│           ├── avatar.js  avatar dari angka konfigurasi (SVG)
│           ├── places.js  daftar tempat saran
│           └── room3d.js  ruang 3D (canvas)
├── backend/               semua yang jalan di server
│   ├── api/
│   │   ├── index.php      pintu masuk, tabel rute action ke fungsi
│   │   ├── config.sample.php
│   │   └── lib/
│   │       ├── core.php   koneksi DB, session, validasi, helper
│   │       ├── users.php  daftar, login, profil, teman, minat
│   │       ├── chat.php   percakapan, grup, pesan, ruang 3D
│   │       ├── map.php    badge dan saran teman
│   │       └── plans.php  rencana ketemu (CRUD lengkap)
│   └── database/
│       ├── schema.sql     12 tabel
│       └── migrasi-desember.sql   untuk database lama
├── docs/pengujian-manual.md   daftar uji yang dijalankan tangan
├── router.php             dipakai server bawaan PHP
├── jalankan.bat / .sh     satu perintah untuk menyalakan
└── README.md
```

## Menjalankan (cara paling simpel)

1. Install XAMPP (atau Laragon). Buka XAMPP Control Panel, tekan **Start** di baris MySQL.
2. Buka `http://localhost/phpmyadmin`, tab **Import**, pilih `backend/database/schema.sql`, klik **Import**. Database `solid_upnvj` dibuat otomatis.
   Kalau database `solid_upnvj` sudah dibuat dari versi lama, **jangan impor ulang schema.sql**. Impor `backend/database/migrasi-desember.sql` saja (tab Import, pilih database `solid_upnvj` dulu). Tanpa itu notifikasi, Map, dan chat Map akan error.
3. Salin `backend/api/config.sample.php` jadi `backend/api/config.php`. Kalau MySQL-mu pakai password, isi di situ.
4. Dari folder `solid`, klik dua kali `jalankan.bat` (Windows) atau jalankan `./jalankan.sh` (Linux/Mac).
5. Buka `http://localhost:8000`. Halaman perkenalan ada di `http://localhost:8000/landing.html`.

Perintah di langkah 4 sebenarnya cuma ini, dan butuh PHP ada di PATH:

```
php -S localhost:8000 -t frontend router.php
```

### Alternatif: lewat Apache XAMPP

Salin seluruh folder `solid` ke `htdocs`, lalu buka `http://localhost/solid/frontend/`. Tidak perlu `router.php`.

## MVP dan halaman

| MVP | Halaman | Fungsi |
|-----|---------|--------|
| Finding people | Teman, Map | Cari lewat nama atau ID, saring (fakultas, angkatan, minat, UKM, KSM), rekomendasi berdasar minat, lalu bertemu di Map kampus 3D |
| Chat | Chat | Chat pribadi dan grup, cari teman di daftar chat, rencana ketemu lewat ikon jadwal |
| Badge on profile | Profil | Badge dari jumlah fakultas lain di daftar teman; info UKM, KSM, Ormawa |

Tampilan memakai desain awal proyek: hijau sage dan krem, border tebal, bayangan keras, judul berfont Fraunces. Landing page (`landing.html`) memakai sistem desain yang sama.

Menu: Chat, Teman, Map, Profil. Rencana ketemu (CRUD lengkap) dibuka dari ikon jadwal di dalam chat. Lonceng di halaman Teman berisi permintaan pertemanan dan log aktivitas. Fitur Find My (pelacakan lokasi teman) sengaja tidak dibuat demi privasi.

## Cara kerja singkat

Browser membuka file di `frontend/`. Tiap aksi (login, kirim pesan, dll) dikirim `api.js` sebagai POST JSON ke `backend/api/index.php?action=nama_aksi`. `index.php` mencari fungsinya di tabel rute, fungsi itu memeriksa input, bertanya ke MySQL, lalu membalas JSON.

## Catatan teknis

- Semua query memakai prepared statement. Password disimpan dengan `password_hash`.
- Validasi dilakukan dua kali: di browser (cepat, ramah) dan di server (yang menentukan).
- Chat memakai polling (cek tiap beberapa detik), bukan realtime.
- Login dibatasi 5 kali gagal per 10 menit per akun dan IP.

## Kredit dan alat bantu

- Arah desain (spasi, warna, tipografi, ikon, gerak) mengikuti skill **unslop** oleh Damir Sokolovsky ([@heydamir](https://github.com/heydamir/unslop)), lisensi CC BY 4.0. Gaya penulisan kode mengikuti skill **ponytail**.
- Font DM Sans dan Press Start 2P dari Google Fonts.
- Bantuan AI: kerangka awal kode dibuat dengan bantuan Claude (Anthropic). Tim wajib mempelajari, menguji, dan bisa menjelaskan kode ini. Sesuaikan kalimat ini dengan kenyataan sebelum dikumpulkan.
