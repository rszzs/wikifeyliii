<?php
declare(strict_types=1);

/**
 * Wiki Feyli (ويكي فيلي) — Hostinger PHP/MySQL REST API
 *
 * Replaces browser localStorage with centralized MySQL storage for:
 * - Articles (create, edit, revision history, talk discussions & replies)
 * - Recent changes log
 * - User registration, bcrypt password verification, bearer token sessions, and watchlists
 */

require_once __DIR__ . '/db.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = isset($_GET['action']) ? trim((string) $_GET['action']) : '';

// Enforce strict same-origin check on state-changing requests
if ($method === 'POST') {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($origin !== '' && $host !== '') {
        $originHost = parse_url($origin, PHP_URL_HOST);
        $originPort = parse_url($origin, PHP_URL_PORT);
        $expectedHost = explode(':', $host)[0];
        if (!is_string($originHost) || strtolower($originHost) !== strtolower($expectedHost)) {
            wiki_json_response(['ok' => false, 'error' => 'طلب غير مصرح به من نطاق خارجي.'], 403);
        }
        unset($originPort);
    }
}

try {
    $pdo = wiki_get_pdo();
} catch (Throwable $e) {
    wiki_json_response([
        'ok' => false,
        'configured' => false,
        'error' => 'تعذر الاتصال بقاعدة بيانات MySQL. يرجى التحقق من ملف api/config.php.',
    ], 503);
}

if ($pdo === null) {
    wiki_json_response([
        'ok' => false,
        'configured' => false,
        'error' => 'قاعدة البيانات غير مضبوطة بعد. قم بإنشاء api/config.php بإعدادات هوستينجر.',
    ], 503);
}

try {
    switch ($action) {
        /* ===================== 1. BOOTSTRAP ===================== */
        case 'bootstrap': {
            $artStmt = $pdo->query('SELECT article_json FROM wiki_articles ORDER BY updated_at DESC');
            $articles = [];
            foreach ($artStmt->fetchAll() as $row) {
                $decoded = json_decode((string) $row['article_json'], true);
                if (is_array($decoded)) {
                    $articles[] = $decoded;
                }
            }

            $rcStmt = $pdo->query(
                'SELECT id, article_slug, article_title, namespace, timestamp_label, author,
                        summary, is_minor, is_new, delta_bytes, size_bytes
                 FROM wiki_recent_changes
                 ORDER BY created_at DESC
                 LIMIT 150'
            );
            $recentChanges = [];
            foreach ($rcStmt->fetchAll() as $r) {
                $recentChanges[] = [
                    'id' => (string) $r['id'],
                    'articleSlug' => (string) $r['article_slug'],
                    'articleTitle' => (string) $r['article_title'],
                    'namespace' => (string) $r['namespace'],
                    'timestamp' => (string) $r['timestamp_label'],
                    'author' => (string) $r['author'],
                    'summary' => (string) $r['summary'],
                    'minor' => (bool) $r['is_minor'],
                    'isNew' => (bool) $r['is_new'],
                    'deltaBytes' => (int) $r['delta_bytes'],
                    'sizeBytes' => (int) $r['size_bytes'],
                ];
            }

            $currentUser = wiki_get_authenticated_user($pdo);

            wiki_json_response([
                'ok' => true,
                'configured' => true,
                'articles' => $articles,
                'recentChanges' => $recentChanges,
                'currentUser' => $currentUser,
            ]);
        }

        /* ===================== 2. REGISTER ===================== */
        case 'register': {
            if ($method !== 'POST') {
                wiki_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
            }
            $body = wiki_read_json_body();
            $username = trim((string) ($body['username'] ?? ''));
            $password = (string) ($body['password'] ?? '');
            $email = isset($body['email']) ? trim((string) $body['email']) : '';

            if (mb_strlen($username, 'UTF-8') < 3 || mb_strlen($username, 'UTF-8') > 40) {
                wiki_json_response(['ok' => false, 'error' => 'يجب أن يكون اسم المستخدم بين 3 و 40 حرفاً.'], 400);
            }
            if (strlen($password) < 6 || strlen($password) > 128) {
                wiki_json_response(['ok' => false, 'error' => 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'], 400);
            }
            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                wiki_json_response(['ok' => false, 'error' => 'يرجى إدخال بريد إلكتروني صالح.'], 400);
            }

            $usernameLower = mb_strtolower($username, 'UTF-8');
            $check = $pdo->prepare('SELECT id FROM wiki_users WHERE username_lower = :u LIMIT 1');
            $check->execute([':u' => $usernameLower]);
            if ($check->fetch()) {
                wiki_json_response(['ok' => false, 'error' => 'اسم المستخدم مستخدم بالفعل. اختر اسماً آخر.'], 409);
            }

            // First registered user becomes admin automatically
            $countUsers = (int) $pdo->query('SELECT COUNT(*) FROM wiki_users')->fetchColumn();
            $role = $countUsers === 0 ? 'admin' : 'editor';

            $joinedAt = explode('،', wiki_format_arabic_timestamp())[0];
            $passwordHash = password_hash($password, PASSWORD_BCRYPT);

            $insert = $pdo->prepare(
                'INSERT INTO wiki_users (username, username_lower, password_hash, email, role, signature, joined_at)
                 VALUES (:username, :username_lower, :password_hash, :email, :role, :signature, :joined_at)'
            );
            $insert->execute([
                ':username' => $username,
                ':username_lower' => $usernameLower,
                ':password_hash' => $passwordHash,
                ':email' => $email !== '' ? $email : null,
                ':role' => $role,
                ':signature' => $username,
                ':joined_at' => $joinedAt,
            ]);

            $userId = (int) $pdo->lastInsertId();

            // Add default welcome watchlist item
            $watchIns = $pdo->prepare(
                'INSERT IGNORE INTO wiki_watchlist (user_id, article_slug) VALUES (:uid, :slug)'
            );
            $watchIns->execute([':uid' => $userId, ':slug' => 'الكرد_الفيليون']);

            $token = wiki_create_session($pdo, $userId);

            wiki_json_response([
                'ok' => true,
                'token' => $token,
                'user' => [
                    'id' => $userId,
                    'username' => $username,
                    'email' => $email !== '' ? $email : null,
                    'role' => $role,
                    'signature' => $username,
                    'joinedAt' => $joinedAt,
                    'watchlist' => ['الكرد_الفيليون'],
                ],
            ], 201);
        }

        /* ===================== 3. LOGIN ===================== */
        case 'login': {
            if ($method !== 'POST') {
                wiki_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
            }
            $body = wiki_read_json_body();
            $username = trim((string) ($body['username'] ?? ''));
            $password = (string) ($body['password'] ?? '');

            if ($username === '' || $password === '') {
                wiki_json_response(['ok' => false, 'error' => 'يرجى إدخال اسم المستخدم وكلمة المرور.'], 400);
            }

            $stmt = $pdo->prepare(
                'SELECT id, username, password_hash, email, role, signature, joined_at
                 FROM wiki_users
                 WHERE username_lower = :u
                 LIMIT 1'
            );
            $stmt->execute([':u' => mb_strtolower($username, 'UTF-8')]);
            $row = $stmt->fetch();

            if (!$row || !password_verify($password, (string) $row['password_hash'])) {
                wiki_json_response(['ok' => false, 'error' => 'اسم المستخدم أو كلمة المرور غير صحيحة.'], 401);
            }

            $userId = (int) $row['id'];
            $token = wiki_create_session($pdo, $userId);

            $watchStmt = $pdo->prepare('SELECT article_slug FROM wiki_watchlist WHERE user_id = :uid ORDER BY created_at DESC');
            $watchStmt->execute([':uid' => $userId]);
            $watchlist = array_column($watchStmt->fetchAll(), 'article_slug');

            wiki_json_response([
                'ok' => true,
                'token' => $token,
                'user' => [
                    'id' => $userId,
                    'username' => (string) $row['username'],
                    'email' => $row['email'] !== null ? (string) $row['email'] : null,
                    'role' => (string) $row['role'],
                    'signature' => (string) $row['signature'],
                    'joinedAt' => (string) $row['joined_at'],
                    'watchlist' => $watchlist,
                ],
            ]);
        }

        /* ===================== 4. LOGOUT ===================== */
        case 'logout': {
            if ($method !== 'POST') {
                wiki_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
            }
            $token = wiki_get_bearer_token();
            if ($token !== null) {
                $stmt = $pdo->prepare('DELETE FROM wiki_sessions WHERE token_hash = :hash');
                $stmt->execute([':hash' => hash('sha256', $token)]);
            }
            wiki_json_response(['ok' => true]);
        }

        /* ===================== 5. SAVE / UPDATE ARTICLE ===================== */
        case 'save_article': {
            if ($method !== 'POST') {
                wiki_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
            }
            $body = wiki_read_json_body();
            $article = $body['article'] ?? null;
            $recentChange = $body['recentChange'] ?? null;

            if (!is_array($article) || empty($article['title'])) {
                wiki_json_response(['ok' => false, 'error' => 'بيانات المقالة غير مكتملة.'], 400);
            }

            $title = trim((string) $article['title']);
            $slug = wiki_normalize_slug((string) ($article['slug'] ?? $title));
            if ($slug === '' || mb_strlen($title, 'UTF-8') < 2 || mb_strlen($title, 'UTF-8') > 200) {
                wiki_json_response(['ok' => false, 'error' => 'عنوان المقالة غير صالح.'], 400);
            }

            // Enforce authenticated username on server if signed in
            $authUser = wiki_get_authenticated_user($pdo);
            $author = $authUser ? $authUser['username'] : 'زائر_غير_مسجل';
            $timestamp = wiki_format_arabic_timestamp();

            $article['slug'] = $slug;
            $article['title'] = $title;
            $article['lastModified'] = $timestamp;

            if (isset($article['infobox']) && is_array($article['infobox']) && isset($article['infobox']['image'])) {
                $img = trim((string) $article['infobox']['image']);
                $isSafeImg = $img === ''
                    || preg_match('#^https://[^\s"\'<>]+$#i', $img)
                    || preg_match('#^/(src/assets|og)/[a-zA-Z0-9._/\-]+\.(jpg|jpeg|png|webp)$#i', $img);
                if (!$isSafeImg) {
                    unset($article['infobox']['image']);
                }
            }

            if (!empty($article['revisions']) && is_array($article['revisions'])) {
                $article['revisions'][0]['author'] = $author;
                $article['revisions'][0]['timestamp'] = $timestamp;
            }

            $shortDescription = mb_substr(trim((string) ($article['shortDescription'] ?? '')), 0, 490, 'UTF-8');
            $featuredStatus = in_array($article['featuredStatus'] ?? 'standard', ['featured', 'good', 'standard'], true)
                ? (string) $article['featuredStatus']
                : 'standard';

            $articleJson = json_encode($article, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            if ($articleJson === false) {
                wiki_json_response(['ok' => false, 'error' => 'تعذر ترميز بيانات المقالة.'], 400);
            }

            $pdo->beginTransaction();

            $upsert = $pdo->prepare(
                'INSERT INTO wiki_articles (slug, title, short_description, featured_status, article_json, last_modified)
                 VALUES (:slug, :title, :short_desc, :featured, :json, :last_mod)
                 ON DUPLICATE KEY UPDATE
                   title = VALUES(title),
                   short_description = VALUES(short_description),
                   featured_status = VALUES(featured_status),
                   article_json = VALUES(article_json),
                   last_modified = VALUES(last_modified)'
            );
            $upsert->execute([
                ':slug' => $slug,
                ':title' => $title,
                ':short_desc' => $shortDescription,
                ':featured' => $featuredStatus,
                ':json' => $articleJson,
                ':last_mod' => $timestamp,
            ]);

            if (is_array($recentChange)) {
                $rcId = mb_substr((string) ($recentChange['id'] ?? ('rc_' . bin2hex(random_bytes(8)))), 0, 90, 'UTF-8');
                $ns = (($recentChange['namespace'] ?? 'مقالة') === 'نقاش') ? 'نقاش' : 'مقالة';
                $summary = mb_substr(trim((string) ($recentChange['summary'] ?? 'تحديث المقالة')), 0, 490, 'UTF-8');

                $rcIns = $pdo->prepare(
                    'INSERT IGNORE INTO wiki_recent_changes
                       (id, article_slug, article_title, namespace, timestamp_label, author, summary, is_minor, is_new, delta_bytes, size_bytes)
                     VALUES
                       (:id, :slug, :title, :ns, :ts, :author, :summary, :minor, :is_new, :delta, :size)'
                );
                $rcIns->execute([
                    ':id' => $rcId,
                    ':slug' => $slug,
                    ':title' => $title,
                    ':ns' => $ns,
                    ':ts' => $timestamp,
                    ':author' => $author,
                    ':summary' => $summary,
                    ':minor' => !empty($recentChange['minor']) ? 1 : 0,
                    ':is_new' => !empty($recentChange['isNew']) ? 1 : 0,
                    ':delta' => (int) ($recentChange['deltaBytes'] ?? 0),
                    ':size' => (int) ($recentChange['sizeBytes'] ?? strlen($articleJson)),
                ]);
            }

            $pdo->commit();

            wiki_json_response([
                'ok' => true,
                'slug' => $slug,
                'timestamp' => $timestamp,
                'author' => $author,
            ]);
        }

        /* ===================== 6. TOGGLE WATCHLIST (AUTH REQUIRED) ===================== */
        case 'toggle_watch': {
            if ($method !== 'POST') {
                wiki_json_response(['ok' => false, 'error' => 'Method not allowed'], 405);
            }
            $authUser = wiki_get_authenticated_user($pdo);
            if ($authUser === null) {
                wiki_json_response(['ok' => false, 'error' => 'يجب تسجيل الدخول لتعديل قائمة المراقبة.'], 401);
            }

            $body = wiki_read_json_body();
            $slug = wiki_normalize_slug((string) ($body['slug'] ?? ''));
            if ($slug === '') {
                wiki_json_response(['ok' => false, 'error' => 'معرف المقالة غير صالح.'], 400);
            }

            $exists = in_array($slug, $authUser['watchlist'], true);
            if ($exists) {
                $del = $pdo->prepare('DELETE FROM wiki_watchlist WHERE user_id = :uid AND article_slug = :slug');
                $del->execute([':uid' => $authUser['id'], ':slug' => $slug]);
                $watchlist = array_values(array_filter($authUser['watchlist'], static fn ($s) => $s !== $slug));
            } else {
                $ins = $pdo->prepare('INSERT IGNORE INTO wiki_watchlist (user_id, article_slug) VALUES (:uid, :slug)');
                $ins->execute([':uid' => $authUser['id'], ':slug' => $slug]);
                $watchlist = array_merge([$slug], $authUser['watchlist']);
            }

            wiki_json_response([
                'ok' => true,
                'watched' => !$exists,
                'watchlist' => $watchlist,
            ]);
        }

        default:
            wiki_json_response(['ok' => false, 'error' => 'إجراء غير معروف.'], 404);
    }
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    wiki_json_response(['ok' => false, 'error' => 'حدث خطأ أثناء معالجة الطلب على الخادم.'], 500);
}
