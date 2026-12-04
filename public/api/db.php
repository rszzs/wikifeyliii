<?php
declare(strict_types=1);

/**
 * Shared PDO database, session authentication, and JSON helpers for Wiki Feyli.
 */

function wiki_load_config(): array
{
    $configPath = __DIR__ . '/config.php';
    if (is_file($configPath)) {
        $cfg = require $configPath;
        if (is_array($cfg)) {
            return $cfg;
        }
    }

    return [
        'db_host' => getenv('DB_HOST') ?: 'localhost',
        'db_port' => (int) (getenv('DB_PORT') ?: 3306),
        'db_name' => getenv('DB_NAME') ?: '',
        'db_user' => getenv('DB_USER') ?: '',
        'db_pass' => getenv('DB_PASS') ?: '',
        'site_url' => getenv('APP_URL') ?: '',
    ];
}

function wiki_get_pdo(): ?PDO
{
    static $pdo = null;
    static $attempted = false;

    if ($attempted) {
        return $pdo;
    }
    $attempted = true;

    $cfg = wiki_load_config();
    if (empty($cfg['db_name']) || empty($cfg['db_user'])) {
        return null;
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        (string) $cfg['db_host'],
        (int) ($cfg['db_port'] ?: 3306),
        (string) $cfg['db_name']
    );

    $pdo = new PDO($dsn, (string) $cfg['db_user'], (string) ($cfg['db_pass'] ?? ''), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}

function wiki_json_response(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function wiki_read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    if (strlen($raw) > 2 * 1024 * 1024) {
        wiki_json_response(['ok' => false, 'error' => 'حجم الطلب يتجاوز الحد المسموح.'], 413);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        wiki_json_response(['ok' => false, 'error' => 'صيغة البيانات غير صالحة.'], 400);
    }
    return $decoded;
}

function wiki_normalize_slug(string $title): string
{
    $clean = trim(preg_replace('/\s+/u', '_', $title) ?? '');
    return mb_substr($clean, 0, 240, 'UTF-8');
}

function wiki_format_arabic_timestamp(): string
{
    $months = [
        1 => 'يناير', 2 => 'فبراير', 3 => 'مارس', 4 => 'أبريل',
        5 => 'مايو', 6 => 'يونيو', 7 => 'يوليو', 8 => 'أغسطس',
        9 => 'سبتمبر', 10 => 'أكتوبر', 11 => 'نوفمبر', 12 => 'ديسمبر',
    ];
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Baghdad'));
    $day = $now->format('d');
    $month = $months[(int) $now->format('n')] ?? 'يناير';
    $year = $now->format('Y');
    $time = $now->format('H:i');
    return sprintf('%s %s %s، %s', $day, $month, $year, $time);
}

function wiki_get_bearer_token(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        $headers = getallheaders();
        if (is_array($headers)) {
            foreach ($headers as $k => $v) {
                if (strtolower((string) $k) === 'authorization') {
                    $header = (string) $v;
                    break;
                }
            }
        }
    }
    if (preg_match('/^Bearer\s+([a-f0-9]{64})$/i', trim($header), $m)) {
        return strtolower($m[1]);
    }
    return null;
}

function wiki_get_authenticated_user(PDO $pdo): ?array
{
    $token = wiki_get_bearer_token();
    if ($token === null) {
        return null;
    }
    $tokenHash = hash('sha256', $token);
    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, u.email, u.role, u.signature, u.joined_at
         FROM wiki_sessions s
         INNER JOIN wiki_users u ON u.id = s.user_id
         WHERE s.token_hash = :token_hash AND s.expires_at > NOW()
         LIMIT 1'
    );
    $stmt->execute([':token_hash' => $tokenHash]);
    $user = $stmt->fetch();
    if (!$user) {
        return null;
    }

    $watchStmt = $pdo->prepare('SELECT article_slug FROM wiki_watchlist WHERE user_id = :uid ORDER BY created_at DESC');
    $watchStmt->execute([':uid' => (int) $user['id']]);
    $watchlist = array_column($watchStmt->fetchAll(), 'article_slug');

    return [
        'id' => (int) $user['id'],
        'username' => (string) $user['username'],
        'email' => $user['email'] !== null ? (string) $user['email'] : null,
        'role' => (string) $user['role'],
        'signature' => (string) $user['signature'],
        'joinedAt' => (string) $user['joined_at'],
        'watchlist' => $watchlist,
    ];
}

function wiki_create_session(PDO $pdo, int $userId): string
{
    // Clean expired sessions opportunistically
    $pdo->exec('DELETE FROM wiki_sessions WHERE expires_at <= NOW()');

    $rawToken = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $rawToken);
    $stmt = $pdo->prepare(
        'INSERT INTO wiki_sessions (user_id, token_hash, expires_at)
         VALUES (:user_id, :token_hash, DATE_ADD(NOW(), INTERVAL 30 DAY))'
    );
    $stmt->execute([
        ':user_id' => $userId,
        ':token_hash' => $tokenHash,
    ]);
    return $rawToken;
}
