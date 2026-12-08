<?php
declare(strict_types=1);

// Notifikasi (lonceng) dan Map kampus yang bisa dimasuki semua user.

function h_notif_list(array $in): array
{
    $u = me();
    $meId = (int) $u['id'];
    $lim = max(1, min(100, (int) ($in['limit'] ?? 6)));

    $sql = "SELECT n.*, a.id AS a_id FROM notifications n
            LEFT JOIN users a ON a.id = n.actor_id
            WHERE n.user_id = ? AND n.kind <> 'friend_request'
            ORDER BY n.id DESC LIMIT $lim";
    $items = [];
    foreach (rows($sql, [$meId]) as $r) {
        $actor = $r['a_id'] ? row('SELECT * FROM users WHERE id = ?', [(int) $r['a_id']]) : null;
        $items[] = [
            'id' => (int) $r['id'],
            'kind' => $r['kind'],
            'text' => $r['body'],
            'created_at' => $r['created_at'],
            'seen' => (bool) $r['seen'],
            'actor' => $actor ? user_card($actor) : null,
        ];
    }

    $requests = [];
    $sql = 'SELECT u.* FROM friendships f JOIN users u ON u.id = f.requester_id
            WHERE f.status = ? AND f.requester_id <> ? AND (f.user_a = ? OR f.user_b = ?)
            ORDER BY f.id DESC';
    foreach (rows($sql, ['pending', $meId, $meId, $meId]) as $r) {
        $requests[] = user_card($r);
    }
    $requests = add_badges($requests);

    $unseen = (int) scalar('SELECT COUNT(*) FROM notifications WHERE user_id = ? AND seen = 0', [$meId]);
    return ['items' => $items, 'requests' => $requests, 'unseen' => $unseen];
}

function h_notif_seen(array $in): array
{
    $u = me();
    run('UPDATE notifications SET seen = 1 WHERE user_id = ? AND seen = 0', [(int) $u['id']]);
    return [];
}

function h_world_sync(array $in): array
{
    $u = me();
    $meId = (int) $u['id'];
    $x = max(-WORLD_HALF, min(WORLD_HALF, (float) ($in['x'] ?? 0)));
    $z = max(-WORLD_HALF, min(WORLD_HALF, (float) ($in['z'] ?? 0)));
    $ry = max(-7.0, min(7.0, (float) ($in['ry'] ?? 0)));
    $emote = text($in, 'emote', 10);
    if (!in_array($emote, EMOTES, true)) {
        $emote = '';
    }
    $nowMs = (int) (microtime(true) * 1000);
    $say = text($in, 'say', 120);
    $afterId = (int) ($in['after_id'] ?? 0);

    if ($say !== '') {
        // Satu pesan per detik per orang, supaya Map tidak dibanjiri.
        $last = scalar('SELECT MAX(created_at) FROM world_chat WHERE user_id = ?', [$meId]);
        if ($last && $last >= date('Y-m-d H:i:s', time() - 1)) {
            respond_error('Pelan-pelan, satu pesan per detik.', 429, 'THROTTLE');
        }
        insert('world_chat', ['user_id' => $meId, 'body' => $say, 'created_at' => now()]);
        run('DELETE FROM world_chat WHERE created_at < ?', [date('Y-m-d H:i:s', time() - 600)]);
    }

    if (scalar('SELECT 1 FROM world_presence WHERE user_id = ?', [$meId])) {
        run(
            'UPDATE world_presence SET x = ?, z = ?, ry = ?, updated_at = ? WHERE user_id = ?',
            [$x, $z, $ry, now(), $meId],
        );
        if ($emote !== '') {
            run(
                'UPDATE world_presence SET emote = ?, emote_at = ? WHERE user_id = ?',
                [$emote, $nowMs, $meId],
            );
        }
    } else {
        insert('world_presence', [
            'user_id' => $meId, 'x' => $x, 'z' => $z, 'ry' => $ry,
            'emote' => $emote, 'emote_at' => $emote === '' ? 0 : $nowMs, 'updated_at' => now(),
        ]);
    }

    $since = date('Y-m-d H:i:s', time() - 12);
    $sql = 'SELECT p.*, u.nickname, u.avatar FROM world_presence p
            JOIN users u ON u.id = p.user_id
            WHERE p.user_id <> ? AND p.updated_at >= ? LIMIT 60';
    $peers = [];
    foreach (rows($sql, [$meId, $since]) as $r) {
        // Emote aktif sebentar saja; aktivitas (makan, baca) butuh waktu lebih lama.
        $recent = (int) $r['emote_at'] >= $nowMs - 5500;
        $peers[] = [
            'id' => (int) $r['user_id'],
            'name' => $r['nickname'],
            'avatar' => avatar_clean($r['avatar']),
            'x' => (float) $r['x'],
            'z' => (float) $r['z'],
            'ry' => (float) $r['ry'],
            'emote' => $recent ? $r['emote'] : '',
            'emote_at' => (int) $r['emote_at'],
            'online' => true,
        ];
    }
    // Pengguna lain yang sedang tidak membuka Map tetap ditampilkan (posisinya ditentukan browser).
    $peers = array_merge($peers, offline_peers(
        'SELECT id, nickname, avatar FROM users WHERE id <> ? ORDER BY last_seen DESC LIMIT 200',
        [$meId],
        $peers,
    ));

    // Chat Map: yang baru sejak after_id. Pemanggil pertama hanya dapat 8 pesan dalam semenit terakhir.
    $from = date('Y-m-d H:i:s', time() - 60);
    $sql = 'SELECT c.id, c.user_id, c.body, c.created_at, u.nickname FROM world_chat c
            JOIN users u ON u.id = c.user_id
            WHERE c.id > ? AND c.created_at >= ? ORDER BY c.id DESC LIMIT 8';
    $chat = [];
    foreach (array_reverse(rows($sql, [$afterId, $from])) as $r) {
        $chat[] = [
            'id' => (int) $r['id'],
            'user_id' => (int) $r['user_id'],
            'name' => $r['nickname'],
            'body' => $r['body'],
            'created_at' => $r['created_at'],
        ];
    }
    return ['peers' => $peers, 'chat' => $chat];
}

function h_world_leave(array $in): array
{
    $u = me();
    run('DELETE FROM world_presence WHERE user_id = ?', [(int) $u['id']]);
    return [];
}
