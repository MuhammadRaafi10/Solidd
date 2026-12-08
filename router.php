<?php
// Dipakai oleh server bawaan PHP:  php -S localhost:8000 -t frontend router.php
// File di folder frontend/ dilayani apa adanya. Alamat /backend/api/ diteruskan
// ke backend/api/index.php. Selain itu ditolak.

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($path === '/backend/api/index.php') {
    require __DIR__ . '/backend/api/index.php';
    return true;
}

if (str_starts_with($path, '/backend/')) {
    http_response_code(404);
    echo 'Tidak ditemukan.';
    return true;
}

return false;
