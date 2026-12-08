# SOLID UPNVJ

Social Online Link for Inter-Department. Web chat dan pertemanan lintas fakultas UPNVJ: cari teman lewat ID, grup, rencana ketemu dengan saran tempat, minat, avatar, dan ruang 3D.

Stack: HTML5, CSS, JavaScript biasa (tanpa framework), PHP 8 (PDO), MySQL atau MariaDB. Jalan di komputer sendiri.

## Isi folder

```
├── README.md
├── router.php                      # router untuk server bawaan PHP
├── backend/
│   ├── api/
│   │   ├── index.php               # satu pintu API: cek metode + header, lalu panggil handler
│   │   ├── config.php              # kredensial DB dan pengaturan (jangan di-commit)
│   │   ├── .htaccess               # menolak akses langsung ke config*.php
│   │   └── lib/
│   │       ├── core.php            # konfigurasi, PDO, helper SQL, sesi, kartu pengguna, avatar, notify
│   │       ├── users.php           # daftar, masuk, profil, cari, pertemanan, statistik fakultas
│   │       ├── chat.php            # overview, DM, grup, pesan, sinkron ruang 3D
│   │       ├── plans.php           # rencana ketemu dan RSVP
│   │       ├── map.php             # badge dan saran teman
│   │       └── world.php           # notifikasi, sinkron dan chat Map kampus
│   └── database/
│       ├── schema.sql              # skema lengkap (database baru)
│       ├── seed.sql                # data contoh, MENGOSONGKAN semua tabel dulu
│       ├── migrasi-desember.sql    # untuk database dari skema lama
│       └── .htaccess               # menolak akses langsung
└── frontend/
    ├── index.html                  # aplikasi (memuat src/js/app.js)
    ├── landing.html                # halaman promosi
    └── src/
        ├── css/
        │   ├── app.css             # gaya aplikasi
        │   └── landing.css         # gaya landing, berdiri sendiri
        └── js/
            ├── app.js              # shell, tab, polling, boot
            ├── api/api.js          # pembungkus fetch ke backend
            ├── auth/               # auth.js (masuk/daftar), validator.js
            ├── chat/               # chat.js (daftar), conversation.js (panel), message.js, group.js
            ├── friends/            # friends.js (tab Teman), search.js, request.js
            ├── notification/       # notification.js (lonceng dan halaman notifikasi)
            ├── meet/               # meetup.js (Ruang 3D + Map), scheduler.js (jadwal), places.js
            ├── profile/            # profile.js, avatar.js (SVG avatar), badge.js
            ├── room/room3D.js      # renderer 3D, tema, tempat aktivitas
            ├── ui/                 # modal.js, dialog.js, toast.js
            └── utils/              # constants.js, helpers.js, formatter.js, storage.js (state `S`)
```

## Menjalankan 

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

## Cara kerja 

Browser membuka file di `frontend/`. Tiap aksi (login, kirim pesan, dll) dikirim `api.js` sebagai POST JSON ke `backend/api/index.php?action=nama_aksi`. `index.php` mencari fungsinya di tabel rute, fungsi itu memeriksa input, bertanya ke MySQL, lalu membalas JSON.

## Catatan

- Semua query memakai prepared statement. Password disimpan dengan `password_hash`.
- Validasi dilakukan dua kali: di browser (cepat, ramah) dan di server (yang menentukan).
- Chat memakai polling (cek tiap beberapa detik), bukan realtime.
- Login dibatasi 5 kali gagal per 10 menit per akun dan IP.
