<?php
declare(strict_types=1);

const BADGE_LEVELS = [
    6 => 'Satu UPN',
    3 => 'Penjelajah',
    1 => 'Kenalan Baru',
];

function friend_ids(int $meId): array
{
    $sql = "SELECT CASE WHEN user_a = ? THEN user_b ELSE user_a END AS fid
            FROM friendships WHERE status = 'accepted' AND (user_a = ? OR user_b = ?)";
    return array_map('intval', array_column(rows($sql, [$meId, $meId, $meId]), 'fid'));
}

// Badge dihitung dari jumlah fakultas lain di daftar teman, jadi tidak perlu tabel baru.
function badge_for(array $u): array
{
    $ids = friend_ids((int) $u['id']);
    $count = 0;
    if ($ids) {
        $sql = 'SELECT COUNT(DISTINCT faculty) FROM users WHERE id IN (' . marks(count($ids)) . ') AND faculty <> ?';
        $count = (int) scalar($sql, [...$ids, $u['faculty']]);
    }
    $name = '';
    foreach (BADGE_LEVELS as $need => $label) {
        if ($count >= $need) {
            $name = $label;
            break;
        }
    }
    return ['faculties' => $count, 'name' => $name, 'next' => next_badge($count)];
}

// Nama badge untuk banyak pengguna sekaligus (satu query), dipakai kartu di daftar.
function badge_names(array $ids): array
{
    $ids = array_values(array_unique(array_map('intval', $ids)));
    if (!$ids) {
        return [];
    }
    $sql = "SELECT f.me AS uid, COUNT(DISTINCT x.faculty) AS n
            FROM (SELECT user_a AS me, user_b AS other FROM friendships WHERE status = 'accepted'
                  UNION ALL
                  SELECT user_b, user_a FROM friendships WHERE status = 'accepted') f
            JOIN users x ON x.id = f.other
            JOIN users m ON m.id = f.me
            WHERE f.me IN (" . marks(count($ids)) . ') AND x.faculty <> m.faculty
            GROUP BY f.me';
    $out = array_fill_keys($ids, '');
    foreach (rows($sql, $ids) as $r) {
        foreach (BADGE_LEVELS as $need => $label) {
            if ((int) $r['n'] >= $need) {
                $out[(int) $r['uid']] = $label;
                break;
            }
        }
    }
    return $out;
}

// Tempelkan nama badge ke daftar kartu pengguna.
function add_badges(array $cards): array
{
    $names = badge_names(array_column($cards, 'id'));
    foreach ($cards as &$c) {
        $c['badge_name'] = $names[(int) $c['id']] ?? '';
    }
    return $cards;
}

function next_badge(int $count): ?array
{
    $levels = array_reverse(BADGE_LEVELS, true);
    foreach ($levels as $need => $label) {
        if ($count < $need) {
            return ['name' => $label, 'need' => $need];
        }
    }
    return null;
}

// Saran dari sistem: makin banyak minat yang sama makin atas, beda fakultas dapat nilai tambah.
function h_suggest_users(array $in): array
{
    $u = me();
    $meId = (int) $u['id'];
    $skip = array_keys(relation_map($meId));
    $skip[] = $meId;
    $sql = 'SELECT * FROM users WHERE id NOT IN (' . marks(count($skip)) . ') ORDER BY last_seen DESC LIMIT 100';
    $mine = interests_from_db((string) $u['interests']);
    $list = [];
    foreach (rows($sql, $skip) as $r) {
        $card = user_card($r);
        $shared = array_values(array_intersect($mine, $card['interests']));
        $card['shared'] = $shared;
        $card['score'] = count($shared) * 2 + ($r['faculty'] !== $u['faculty'] ? 1 : 0);
        $list[] = $card;
    }
    usort($list, fn($a, $b) => $b['score'] <=> $a['score']);
    return ['users' => add_badges(array_slice($list, 0, 6))];
}
