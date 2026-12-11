<?php
declare(strict_types=1);

/**
 * Wiki Feyli (ويكي فيلي) — Hostinger PHP SSR OpenGraph, Semantic Body, Robots & Sitemap Renderer
 *
 * Ensures Googlebot, Bingbot, Archive.org, WhatsApp, Telegram, Facebook, and X/Twitter
 * receive real semantic Arabic article/portal/category HTML inside <div id="root">,
 * true HTTP 404 responses for missing pages, dynamic absolute robots.txt & sitemap.xml,
 * compressed 1200x630 images, favicons, and Schema.org JSON-LD directly in the response.
 */

require_once __DIR__ . '/api/db.php';

function wiki_esc(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function wiki_href(string $segment): string
{
    return '/wiki/' . rawurlencode($segment);
}

function wiki_strip_wikitext(string $raw): string
{
    $clean = preg_replace('/\[\[([^|\]]+\|)?([^\]]+)\]\]/u', '$2', $raw) ?? $raw;
    $clean = str_replace(["'''", "''"], '', $clean);
    $clean = preg_replace('/\[\d+\]/', '', $clean) ?? $clean;
    $clean = preg_replace('/\s+/u', ' ', $clean) ?? $clean;
    return trim($clean);
}

function wiki_clamp(string $text, int $max = 160): string
{
    $clean = wiki_strip_wikitext($text);
    if (mb_strlen($clean, 'UTF-8') <= $max) {
        return $clean;
    }
    return rtrim(mb_substr($clean, 0, $max - 1, 'UTF-8')) . '…';
}

function wiki_resolve_origin(): string
{
    $cfg = wiki_load_config();
    if (!empty($cfg['site_url'])) {
        return rtrim((string) $cfg['site_url'], '/');
    }

    $host = (string) ($_SERVER['HTTP_X_FORWARDED_HOST'] ?? $_SERVER['HTTP_HOST'] ?? 'localhost');
    $host = trim(explode(',', $host)[0]);
    $host = preg_replace('/[^a-zA-Z0-9.\-:]/', '', $host) ?: 'localhost';

    $isLocal = str_starts_with($host, 'localhost') || str_starts_with($host, '127.0.0.1');
    $proto = (!$isLocal || (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'))
        ? 'https'
        : 'http';

    return $proto . '://' . $host;
}

function wiki_safe_og_image(?string $rawImg, string $origin): string
{
    $default = $origin . '/og-wikifeyli.jpg';
    if ($rawImg === null || trim($rawImg) === '') {
        return $default;
    }
    $trimmed = trim($rawImg);
    if (preg_match('#^https://#i', $trimmed)) {
        return $trimmed;
    }
    $base = basename($trimmed);
    if (preg_match('/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png)$/i', $base) && is_file(__DIR__ . '/og/' . $base)) {
        return $origin . '/og/' . $base;
    }
    return $default;
}

function wiki_load_seo_index(): array
{
    $path = __DIR__ . '/seo-index.json';
    if (!is_file($path)) {
        return [
            'siteName' => 'ويكي فيلي',
            'defaultTitle' => 'ويكي فيلي – الموسوعة الحرة للكرد الفيليين',
            'defaultDescription' => 'موسوعة عربية حرة تشاركية متخصصة بتوثيق تاريخ وجغرافيا وعشائر وأعلام ولغة وتراث الكرد الفيليين والهوية الوطنية العراقية الجامعة.',
            'defaultImage' => '/og-wikifeyli.jpg',
            'articles' => [],
            'portals' => [],
            'categories' => [],
        ];
    }
    $decoded = json_decode((string) file_get_contents($path), true);
    return is_array($decoded) ? $decoded : [];
}

$origin = wiki_resolve_origin();
$seoIndex = wiki_load_seo_index();
$siteName = (string) ($seoIndex['siteName'] ?? 'ويكي فيلي');
$siteInfo = is_array($seoIndex['siteInfo'] ?? null) ? $seoIndex['siteInfo'] : [];
$fullSiteName = (string) ($siteInfo['fullName'] ?? ($seoIndex['defaultTitle'] ?? 'ويكي فيلي – الموسوعة الحرة للكرد الفيليين'));
$editorialTeam = (string) ($siteInfo['editorialTeam'] ?? 'هيئة تحرير ومحررو موسوعة ويكي فيلي الحرة');
$licenseUrl = (string) ($siteInfo['licenseUrl'] ?? 'https://creativecommons.org/licenses/by-sa/4.0/deed.ar');

/* ===================== DYNAMIC ROBOTS.TXT MODE ===================== */
if (($_GET['mode'] ?? '') === 'robots') {
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: public, max-age=3600');
    echo "User-agent: *\n";
    echo "Allow: /\n";
    echo "Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%AF%D8%AE%D9%88%D9%84\n";
    echo "Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%A5%D9%86%D8%B4%D8%A7%D8%A1_%D8%AD%D8%B3%D8%A7%D8%A8\n";
    echo "Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%AA%D9%81%D8%B6%D9%8A%D9%84%D8%A7%D8%AA\n";
    echo "Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%82%D8%A8%D8%A9\n";
    echo "Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%A5%D9%86%D8%B4%D8%A7%D8%A1_%D9%85%D9%82%D8%A7%D9%84%D8%A9\n";
    echo "Disallow: /*?tab=edit\n";
    echo "Disallow: /*?tab=source\n";
    echo "Disallow: /*?tab=history\n\n";
    echo "Sitemap: {$origin}/sitemap.xml\n";
    exit;
}

/* ===================== DYNAMIC SITEMAP MODE ===================== */
if (($_GET['mode'] ?? '') === 'sitemap') {
    header('Content-Type: application/xml; charset=utf-8');
    header('Cache-Control: public, max-age=3600');

    $today = date('Y-m-d');
    $entries = [
        ['loc' => $origin . '/', 'freq' => 'daily', 'prio' => '1.0'],
        ['loc' => $origin . '/wiki/' . rawurlencode('بوابة:تصفح'), 'freq' => 'weekly', 'prio' => '0.9'],
        ['loc' => $origin . '/wiki/' . rawurlencode('خاص:التصنيفات'), 'freq' => 'weekly', 'prio' => '0.8'],
        ['loc' => $origin . '/wiki/' . rawurlencode('خاص:أحدث_التغييرات'), 'freq' => 'daily', 'prio' => '0.6'],
        ['loc' => $origin . '/wiki/' . rawurlencode('مساعدة:محتويات'), 'freq' => 'monthly', 'prio' => '0.5'],
    ];

    foreach ($seoIndex['portals'] ?? [] as $p) {
        $entries[] = [
            'loc' => $origin . '/wiki/' . rawurlencode('بوابة:' . (string) $p['name']),
            'freq' => 'weekly',
            'prio' => '0.9',
        ];
    }
    foreach ($seoIndex['categories'] ?? [] as $c) {
        $entries[] = [
            'loc' => $origin . '/wiki/' . rawurlencode('تصنيف:' . (string) $c['name']),
            'freq' => 'weekly',
            'prio' => '0.7',
        ];
    }

    $seenSlugs = [];
    try {
        $pdo = wiki_get_pdo();
        if ($pdo !== null) {
            $stmt = $pdo->query('SELECT slug, featured_status FROM wiki_articles ORDER BY updated_at DESC');
            foreach ($stmt->fetchAll() as $row) {
                $slug = (string) $row['slug'];
                $seenSlugs[$slug] = true;
                $entries[] = [
                    'loc' => $origin . '/wiki/' . rawurlencode($slug),
                    'freq' => 'weekly',
                    'prio' => $row['featured_status'] === 'featured' ? '0.9' : '0.8',
                ];
            }
        }
    } catch (Throwable $e) {
        // Continue gracefully with baseline index
    }

    foreach ($seoIndex['articles'] ?? [] as $a) {
        $slug = (string) $a['slug'];
        if (isset($seenSlugs[$slug])) {
            continue;
        }
        $seenSlugs[$slug] = true;
        $entries[] = [
            'loc' => $origin . '/wiki/' . rawurlencode($slug),
            'freq' => 'weekly',
            'prio' => (($a['featuredStatus'] ?? '') === 'featured') ? '0.9' : '0.8',
        ];
    }

    echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
    echo "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($entries as $e) {
        echo "  <url>\n";
        echo '    <loc>' . wiki_esc($e['loc']) . "</loc>\n";
        echo '    <lastmod>' . $today . "</lastmod>\n";
        echo '    <changefreq>' . $e['freq'] . "</changefreq>\n";
        echo '    <priority>' . $e['prio'] . "</priority>\n";
        echo "  </url>\n";
    }
    echo "</urlset>\n";
    exit;
}

/* ===================== SSR SEMANTIC BODY BUILDERS ===================== */
function wiki_build_footer_html(string $fullSiteName, string $desc, string $editorialTeam): string
{
    return '<footer style="margin-top:2rem;padding-top:1rem;border-top:1px solid #c8ccd1;font-size:0.875rem;color:#54595d">'
        . '<p><strong><a href="/">' . wiki_esc($fullSiteName) . '</a></strong> — ' . wiki_esc($desc) . '</p>'
        . '<p>' . wiki_esc($editorialTeam)
        . ' · <a href="' . wiki_href('بوابة:تصفح') . '">البوابات</a>'
        . ' · <a href="' . wiki_href('خاص:التصنيفات') . '">التصنيفات</a>'
        . ' · <a href="' . wiki_href('خاص:أحدث_التغييرات') . '">أحدث التغييرات</a>'
        . ' · <a href="' . wiki_href('مساعدة:محتويات') . '">مساعدة</a></p></footer>';
}

function wiki_build_homepage_html(array $seoIndex, string $fullSiteName, string $desc, string $editorialTeam): string
{
    $portalsHtml = '';
    foreach ($seoIndex['portals'] ?? [] as $p) {
        $pName = (string) ($p['name'] ?? '');
        $portalsHtml .= '<li><a href="' . wiki_href('بوابة:' . $pName) . '">بوابة:' . wiki_esc($pName) . '</a> — ' . wiki_esc((string) ($p['subtitle'] ?? '')) . '</li>';
    }
    $catsParts = [];
    foreach ($seoIndex['categories'] ?? [] as $c) {
        $cName = (string) ($c['name'] ?? '');
        $catsParts[] = '<a href="' . wiki_href('تصنيف:' . $cName) . '">' . wiki_esc($cName) . '</a>';
    }
    $articles = is_array($seoIndex['articles'] ?? null) ? $seoIndex['articles'] : [];
    $featured = array_slice($articles, 0, 60);
    $recent = array_reverse(array_slice($articles, -40));
    $seen = [];
    $articlesHtml = '';
    foreach (array_merge($featured, $recent) as $a) {
        $slug = (string) ($a['slug'] ?? '');
        if ($slug === '' || isset($seen[$slug])) {
            continue;
        }
        $seen[$slug] = true;
        $articlesHtml .= '<li><a href="' . wiki_href($slug) . '">' . wiki_esc((string) ($a['title'] ?? $slug)) . '</a> — ' . wiki_esc((string) ($a['shortDescription'] ?? '')) . '</li>';
    }

    return '<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">'
        . '<header><h1>' . wiki_esc($fullSiteName) . '</h1><p>' . wiki_esc($desc) . ' (' . count($articles) . ' مقالة موسوعية موثقة).</p></header>'
        . '<section><h2>بوابات ويكي فيلي الرسمية</h2><ul>' . $portalsHtml . '</ul></section>'
        . '<section><h2>التصنيفات الرئيسية والفرعية</h2><nav>' . implode(' · ', $catsParts) . '</nav></section>'
        . '<section><h2>مقالات مختارة ومحدثة</h2><ul>' . $articlesHtml . '</ul></section>'
        . wiki_build_footer_html($fullSiteName, $desc, $editorialTeam)
        . '</main>';
}

function wiki_build_article_html(array $art, string $fullSiteName, string $siteDesc, string $editorialTeam): string
{
    $title = (string) ($art['title'] ?? '');
    $shortDesc = (string) ($art['shortDescription'] ?? '');
    $leadFull = (string) ($art['leadFull'] ?? ($art['lead'] ?? $shortDesc));
    $leadsHtml = '';
    foreach (array_filter(explode("\n", $leadFull)) as $para) {
        $leadsHtml .= '<p>' . wiki_esc($para) . '</p>';
    }

    $sectionsHtml = '';
    foreach ($art['sections'] ?? [] as $sec) {
        $sTitle = (string) ($sec['title'] ?? '');
        $sSummary = (string) ($sec['summary'] ?? '');
        if ($sTitle !== '') {
            $sectionsHtml .= '<section><h2>' . wiki_esc($sTitle) . '</h2>'
                . ($sSummary !== '' ? '<p>' . wiki_esc($sSummary) . '</p>' : '')
                . '</section>';
        }
    }

    $seeAlsoHtml = '';
    foreach ($art['seeAlso'] ?? [] as $sa) {
        $saStr = (string) $sa;
        $seeAlsoHtml .= '<li><a href="' . wiki_href(wiki_normalize_slug($saStr)) . '">' . wiki_esc($saStr) . '</a></li>';
    }

    $catParts = [];
    foreach ($art['categories'] ?? [] as $c) {
        $cStr = (string) $c;
        $catParts[] = '<a href="' . wiki_href('تصنيف:' . $cStr) . '">' . wiki_esc($cStr) . '</a>';
    }
    $kwParts = [];
    foreach ($art['keywords'] ?? [] as $k) {
        $kStr = (string) $k;
        $kwParts[] = '<a href="' . wiki_href('خاص:بحث') . '?q=' . rawurlencode($kStr) . '">' . wiki_esc($kStr) . '</a>';
    }
    $portalNav = !empty($art['portals'][0])
        ? ' / <a href="' . wiki_href('بوابة:' . (string) $art['portals'][0]) . '">بوابة:' . wiki_esc((string) $art['portals'][0]) . '</a>'
        : '';

    return '<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">'
        . '<nav><a href="/">الصفحة الرئيسية</a>' . $portalNav . ' / <span>' . wiki_esc($title) . '</span></nav>'
        . '<article><header><h1>' . wiki_esc($title) . '</h1><p>' . wiki_esc($shortDesc) . '</p></header>'
        . $leadsHtml . $sectionsHtml
        . ($seeAlsoHtml !== '' ? '<section><h2>انظر أيضاً</h2><ul>' . $seeAlsoHtml . '</ul></section>' : '')
        . (count($catParts) > 0 ? '<p><strong>تصنيفات:</strong> ' . implode(' | ', $catParts) . '</p>' : '')
        . (count($kwParts) > 0 ? '<p><strong>كلمات مفتاحية للبحث:</strong> ' . implode(' · ', $kwParts) . '</p>' : '')
        . '</article>'
        . wiki_build_footer_html($fullSiteName, $siteDesc, $editorialTeam)
        . '</main>';
}

function wiki_build_not_found_html(string $missingLabel, string $fullSiteName, string $siteDesc, string $editorialTeam): string
{
    return '<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">'
        . '<h1>الصفحة غير موجودة: ' . wiki_esc($missingLabel) . '</h1>'
        . '<p>لا توجد صفحة مطابقة لهذا العنوان في موسوعة ويكي فيلي حالياً. يمكنك العودة إلى <a href="/">الصفحة الرئيسية</a> أو تصفح <a href="' . wiki_href('بوابة:تصفح') . '">البوابات</a> و<a href="' . wiki_href('خاص:التصنيفات') . '">التصنيفات</a>.</p>'
        . wiki_build_footer_html($fullSiteName, $siteDesc, $editorialTeam)
        . '</main>';
}

/* ===================== SSR HTML OPENGRAPH & CONTENT MODE ===================== */
$requestUri = (string) ($_SERVER['REQUEST_URI'] ?? '/');
$parsedPath = (string) (parse_url($requestUri, PHP_URL_PATH) ?: '/');
$cleanPath = rtrim($parsedPath, '/') ?: '/';
$queryQ = isset($_GET['q']) ? trim((string) $_GET['q']) : '';
$tabParam = isset($_GET['tab']) ? trim((string) $_GET['tab']) : '';

$canonicalUrl = $origin . ($cleanPath === '/' ? '/' : $cleanPath);
$defaultKeywords = is_array($siteInfo['coreKeywords'] ?? null)
    ? $siteInfo['coreKeywords']
    : ['ويكي فيلي', 'الكرد الفيليون', 'موسوعة الكرد الفيليين', 'الهوية الوطنية العراقية', 'عشائر الكرد الفيليين', 'خانقين', 'مندلي', 'بدرة', 'جصان', 'إيلام', 'بشتكوه', 'اللهجة الفيلية'];

$statusCode = 200;
$title = $fullSiteName;
$description = (string) ($seoIndex['defaultDescription'] ?? '');
$keywords = $defaultKeywords;
$ogType = 'website';
$ogImage = $origin . '/og-wikifeyli.jpg';
$ogImageAlt = 'سلسلة جبال زاغروس وموطن الكرد الفيليين — موسوعة ويكي فيلي';
$robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
$xRobotsTag = null;
$faviconLogo = $origin . '/favicon-192x192.png';
$ssrBodyHtml = wiki_build_homepage_html($seoIndex, $fullSiteName, $description, $editorialTeam);

$jsonLd = [
    '@context' => 'https://schema.org',
    '@graph' => [
        [
            '@type' => 'WebSite',
            '@id' => $origin . '/#website',
            'url' => $origin . '/',
            'name' => $siteName,
            'alternateName' => 'Wiki Feyli',
            'inLanguage' => 'ar',
            'description' => $description,
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => $origin . '/wiki/' . rawurlencode('خاص:بحث') . '?q={search_term_string}',
                'query-input' => 'required name=search_term_string',
            ],
        ],
        [
            '@type' => 'Organization',
            '@id' => $origin . '/#organization',
            'name' => $title,
            'url' => $origin . '/',
            'logo' => $faviconLogo,
        ],
    ],
];

if (str_starts_with($cleanPath, '/wiki/')) {
    $rawSegment = rawurldecode(substr($cleanPath, strlen('/wiki/')));

    if ($rawSegment === 'الصفحة_الرئيسية' || $rawSegment === 'الصفحة الرئيسية') {
        // homepage
    } elseif ($rawSegment === 'بوابة:تصفح') {
        $title = 'بوابات ويكي فيلي الرسمية – ' . $siteName;
        $description = 'تصفح أبواب وبوابات موسوعة ويكي فيلي التسعة المخصصة لتاريخ وعشائر ومدن ولغة وأعلام وتراث الكرد الفيليين.';
    } elseif (str_starts_with($rawSegment, 'بوابة:')) {
        $portalName = trim(substr($rawSegment, strlen('بوابة:')));
        $matchedPortal = null;
        foreach ($seoIndex['portals'] ?? [] as $p) {
            if (($p['name'] ?? '') === $portalName) {
                $matchedPortal = $p;
                break;
            }
        }
        if ($matchedPortal !== null) {
            $title = 'بوابة:' . $portalName . ' – ' . $siteName;
            $description = wiki_clamp((string) ($matchedPortal['description'] ?? ''));
            $ogImage = wiki_safe_og_image($matchedPortal['ogImage'] ?? null, $origin);
            $ogImageAlt = 'بوابة:' . $portalName . ' — ' . $siteName;
            $pCats = is_array($matchedPortal['categories'] ?? null) ? $matchedPortal['categories'] : [];
            $pLinks = '';
            foreach ($seoIndex['articles'] ?? [] as $a) {
                $inP = in_array($portalName, $a['portals'] ?? [], true) || count(array_intersect($a['categories'] ?? [], $pCats)) > 0;
                if ($inP) {
                    $pLinks .= '<li><a href="' . wiki_href((string) $a['slug']) . '">' . wiki_esc((string) $a['title']) . '</a></li>';
                }
            }
            $ssrBodyHtml = '<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem"><h1>بوابة:' . wiki_esc($portalName) . '</h1><p>' . wiki_esc($description) . '</p><ul>' . $pLinks . '</ul>' . wiki_build_footer_html($fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam) . '</main>';
            $jsonLd = [
                '@context' => 'https://schema.org',
                '@type' => 'CollectionPage',
                'name' => 'بوابة:' . $portalName,
                'description' => $description,
                'url' => $canonicalUrl,
                'inLanguage' => 'ar',
            ];
        } else {
            $statusCode = 404;
            $title = 'بوابة:' . $portalName . ' – غير موجودة – ' . $siteName;
            $robots = 'noindex, follow';
            $xRobotsTag = 'noindex, follow';
            $ssrBodyHtml = wiki_build_not_found_html('بوابة:' . $portalName, $fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam);
        }
    } elseif (str_starts_with($rawSegment, 'تصنيف:')) {
        $catName = trim(substr($rawSegment, strlen('تصنيف:')));
        $matchedCat = null;
        foreach ($seoIndex['categories'] ?? [] as $c) {
            if (($c['name'] ?? '') === $catName) {
                $matchedCat = $c;
                break;
            }
        }
        if ($matchedCat !== null) {
            $title = 'تصنيف:' . $catName . ' – ' . $siteName;
            $description = wiki_clamp((string) ($matchedCat['description'] ?? ''));
            $cLinks = '';
            foreach ($seoIndex['articles'] ?? [] as $a) {
                if (in_array($catName, $a['categories'] ?? [], true)) {
                    $cLinks .= '<li><a href="' . wiki_href((string) $a['slug']) . '">' . wiki_esc((string) $a['title']) . '</a></li>';
                }
            }
            $ssrBodyHtml = '<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem"><h1>تصنيف:' . wiki_esc($catName) . '</h1><p>' . wiki_esc($description) . '</p><ul>' . $cLinks . '</ul>' . wiki_build_footer_html($fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam) . '</main>';
            $jsonLd = [
                '@context' => 'https://schema.org',
                '@type' => 'CollectionPage',
                'name' => 'تصنيف:' . $catName,
                'description' => $description,
                'url' => $canonicalUrl,
                'inLanguage' => 'ar',
            ];
        } else {
            $statusCode = 404;
            $title = 'تصنيف:' . $catName . ' – غير موجود – ' . $siteName;
            $robots = 'noindex, follow';
            $xRobotsTag = 'noindex, follow';
            $ssrBodyHtml = wiki_build_not_found_html('تصنيف:' . $catName, $fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam);
        }
    } elseif ($rawSegment === 'خاص:التصنيفات') {
        $title = 'شجرة التصنيفات الكاملة – ' . $siteName;
        $description = 'دليل التصنيفات الكاملة في موسوعة ويكي فيلي الحرة للكرد الفيليين.';
    } elseif ($rawSegment === 'خاص:بحث') {
        $title = $queryQ !== '' ? ('بحث: ' . $queryQ . ' – ' . $siteName) : ('البحث في ' . $siteName);
        $robots = 'noindex, follow';
        $xRobotsTag = 'noindex, follow';
    } elseif ($rawSegment === 'خاص:أحدث_التغييرات') {
        $title = 'أحدث التغييرات – ' . $siteName;
    } elseif (in_array($rawSegment, ['خاص:دخول', 'خاص:إنشاء_حساب', 'خاص:تفضيلات', 'خاص:قائمة_المراقبة', 'خاص:إنشاء_مقالة', 'خاص:مساهمات'], true) || str_starts_with($rawSegment, 'خاص:مساهمات/')) {
        $title = str_replace(['خاص:', '_'], ['', ' '], $rawSegment) . ' – ' . $siteName;
        $robots = 'noindex, nofollow';
        $xRobotsTag = 'noindex, nofollow';
    } elseif ($rawSegment === 'مساعدة:محتويات') {
        $title = 'مساعدة: محتويات وإرشادات التحرير – ' . $siteName;
    } else {
        $slug = wiki_normalize_slug($rawSegment);
        $matchedArticle = null;

        try {
            $pdo = wiki_get_pdo();
            if ($pdo !== null) {
                $stmt = $pdo->prepare('SELECT article_json FROM wiki_articles WHERE slug = :slug LIMIT 1');
                $stmt->execute([':slug' => $slug]);
                $row = $stmt->fetch();
                if ($row) {
                    $decoded = json_decode((string) $row['article_json'], true);
                    if (is_array($decoded)) {
                        $leads = is_array($decoded['leadParagraphs'] ?? null) ? array_map('wiki_strip_wikitext', $decoded['leadParagraphs']) : [];
                        $secs = [];
                        foreach ($decoded['sections'] ?? [] as $s) {
                            $secs[] = [
                                'title' => (string) ($s['title'] ?? ''),
                                'summary' => wiki_strip_wikitext((string) ($s['paragraphs'][0] ?? '')),
                            ];
                        }
                        $matchedArticle = [
                            'title' => (string) ($decoded['title'] ?? $slug),
                            'shortDescription' => (string) ($decoded['shortDescription'] ?? ''),
                            'lead' => (string) ($leads[0] ?? ''),
                            'leadFull' => implode("\n", $leads),
                            'sections' => $secs,
                            'seeAlso' => is_array($decoded['seeAlso'] ?? null) ? $decoded['seeAlso'] : [],
                            'ogImage' => $decoded['infobox']['image'] ?? null,
                            'imageAlt' => (string) ($decoded['infobox']['imageAlt'] ?? ($decoded['title'] ?? '')),
                            'portals' => is_array($decoded['portals'] ?? null) ? $decoded['portals'] : [],
                            'categories' => is_array($decoded['categories'] ?? null) ? $decoded['categories'] : [],
                            'keywords' => is_array($decoded['keywords'] ?? null) ? $decoded['keywords'] : [],
                        ];
                    }
                }
            }
        } catch (Throwable $e) {
            // Fall back to static SEO index
        }

        if ($matchedArticle === null) {
            foreach ($seoIndex['articles'] ?? [] as $a) {
                if (($a['slug'] ?? '') === $slug || wiki_normalize_slug((string) ($a['title'] ?? '')) === $slug) {
                    $matchedArticle = $a;
                    break;
                }
            }
        }

        if ($matchedArticle !== null) {
            $artTitle = (string) $matchedArticle['title'];
            $title = $artTitle . ' – ' . $siteName;
            $description = wiki_clamp(
                trim((string) ($matchedArticle['shortDescription'] ?? '')) . '. ' . trim((string) ($matchedArticle['lead'] ?? ''))
            );
            $ogType = 'article';
            $ogImage = wiki_safe_og_image($matchedArticle['ogImage'] ?? null, $origin);
            $ogImageAlt = (string) ($matchedArticle['imageAlt'] ?? ($artTitle . ' — ' . $siteName));
            $artKeywords = is_array($matchedArticle['keywords'] ?? null) ? $matchedArticle['keywords'] : [];
            $keywords = count($artKeywords) > 0
                ? $artKeywords
                : array_values(array_unique(array_merge([$artTitle, 'الكرد الفيليون', $siteName], is_array($matchedArticle['categories'] ?? null) ? $matchedArticle['categories'] : [])));
            $ssrBodyHtml = wiki_build_article_html($matchedArticle, $fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam);

            if ($tabParam !== '' && $tabParam !== 'read') {
                $robots = 'noindex, follow';
                $xRobotsTag = 'noindex, follow';
            }

            $breadcrumbs = [
                [
                    '@type' => 'ListItem',
                    'position' => 1,
                    'name' => 'الصفحة الرئيسية',
                    'item' => $origin . '/',
                ],
            ];
            if (!empty($matchedArticle['portals'][0])) {
                $pName = (string) $matchedArticle['portals'][0];
                $breadcrumbs[] = [
                    '@type' => 'ListItem',
                    'position' => 2,
                    'name' => 'بوابة:' . $pName,
                    'item' => $origin . '/wiki/' . rawurlencode('بوابة:' . $pName),
                ];
            }
            $breadcrumbs[] = [
                '@type' => 'ListItem',
                'position' => count($breadcrumbs) + 1,
                'name' => $artTitle,
                'item' => $canonicalUrl,
            ];

            $jsonLd = [
                '@context' => 'https://schema.org',
                '@graph' => [
                    [
                        '@type' => 'Article',
                        'headline' => $artTitle,
                        'name' => $artTitle,
                        'description' => $description,
                        'inLanguage' => 'ar',
                        'url' => $canonicalUrl,
                        'mainEntityOfPage' => ['@type' => 'WebPage', '@id' => $canonicalUrl],
                        'image' => ['@type' => 'ImageObject', 'url' => $ogImage, 'width' => 1200, 'height' => 630],
                        'keywords' => implode(', ', $keywords),
                        'isPartOf' => [
                            '@type' => 'WebSite',
                            'name' => $fullSiteName,
                            'alternateName' => (string) ($siteInfo['alternateName'] ?? 'Wiki Feyli'),
                            'url' => $origin . '/',
                        ],
                        'publisher' => [
                            '@type' => 'Organization',
                            'name' => $fullSiteName,
                            'url' => $origin . '/',
                            'logo' => ['@type' => 'ImageObject', 'url' => $faviconLogo, 'width' => 192, 'height' => 192],
                        ],
                        'author' => ['@type' => 'Organization', 'name' => $editorialTeam],
                        'license' => $licenseUrl,
                        'isAccessibleForFree' => true,
                    ],
                    [
                        '@type' => 'BreadcrumbList',
                        'itemListElement' => $breadcrumbs,
                    ],
                ],
            ];
        } else {
            $missingTitle = str_replace('_', ' ', $rawSegment);
            $statusCode = 404;
            $title = $missingTitle . ' – صفحة غير موجودة – ' . $siteName;
            $description = 'لا توجد مقالة بعنوان «' . $missingTitle . '» في ويكي فيلي حالياً.';
            $robots = 'noindex, follow';
            $xRobotsTag = 'noindex, follow';
            $ssrBodyHtml = wiki_build_not_found_html($missingTitle, $fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam);
        }
    }
} elseif ($cleanPath !== '/' && $cleanPath !== '/index.html') {
    $statusCode = 404;
    $title = 'صفحة غير موجودة – ' . $siteName;
    $description = 'الصفحة المطلوبة غير موجودة في موسوعة ويكي فيلي.';
    $robots = 'noindex, follow';
    $xRobotsTag = 'noindex, follow';
    $ssrBodyHtml = wiki_build_not_found_html($cleanPath, $fullSiteName, (string) ($seoIndex['defaultDescription'] ?? ''), $editorialTeam);
}

$safeTitle = wiki_esc($title);
$safeDesc = wiki_esc($description);
$safeKeywords = wiki_esc(implode(', ', $keywords));
$safeUrl = wiki_esc($canonicalUrl);
$safeImg = wiki_esc($ogImage);
$safeImgAlt = wiki_esc($ogImageAlt);
$safeSite = wiki_esc($fullSiteName);
$safeAuthor = wiki_esc($editorialTeam);
$safeOrigin = wiki_esc($origin);
$safeRobots = wiki_esc($robots);
$safeJsonLd = json_encode($jsonLd, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);

$articleTagsHtml = '';
if ($ogType === 'article') {
    foreach (array_slice($keywords, 0, 8) as $kw) {
        $articleTagsHtml .= "\n    <meta property=\"article:tag\" content=\"" . wiki_esc((string) $kw) . '" />';
    }
}

$headBlock = <<<HTML
<!-- WIKI_SEO_HEAD_START -->
    <title>{$safeTitle}</title>
    <meta name="description" content="{$safeDesc}" />
    <meta name="keywords" content="{$safeKeywords}" />
    <meta name="robots" content="{$safeRobots}" />
    <meta name="author" content="{$safeAuthor}" />
    <meta name="application-name" content="{$safeSite}" />
    <meta name="apple-mobile-web-app-title" content="{$safeSite}" />
    <meta name="theme-color" content="#ffffff" />
    <link rel="canonical" href="{$safeUrl}" />
    <link rel="sitemap" type="application/xml" title="Sitemap" href="{$safeOrigin}/sitemap.xml" />{$articleTagsHtml}

    <link rel="icon" type="image/x-icon" sizes="16x16" href="{$safeOrigin}/favicon.ico" />
    <link rel="shortcut icon" type="image/x-icon" href="{$safeOrigin}/favicon.ico" />
    <link rel="icon" type="image/png" sizes="32x32" href="{$safeOrigin}/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="{$safeOrigin}/favicon-16x16.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="{$safeOrigin}/favicon-192x192.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="{$safeOrigin}/apple-touch-icon.png" />
    <link rel="manifest" href="{$safeOrigin}/site.webmanifest" />

    <meta itemprop="name" content="{$safeTitle}" />
    <meta itemprop="description" content="{$safeDesc}" />
    <meta itemprop="image" content="{$safeImg}" />

    <meta property="og:type" content="{$ogType}" />
    <meta property="og:locale" content="ar_IQ" />
    <meta property="og:site_name" content="{$safeSite}" />
    <meta property="og:title" content="{$safeTitle}" />
    <meta property="og:description" content="{$safeDesc}" />
    <meta property="og:url" content="{$safeUrl}" />
    <meta property="og:image" content="{$safeImg}" />
    <meta property="og:image:secure_url" content="{$safeImg}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="{$safeImgAlt}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{$safeTitle}" />
    <meta name="twitter:description" content="{$safeDesc}" />
    <meta name="twitter:image" content="{$safeImg}" />
    <meta name="twitter:image:alt" content="{$safeImgAlt}" />

    <script id="wiki-dynamic-jsonld" type="application/ld+json">{$safeJsonLd}</script>
    <!-- WIKI_SEO_HEAD_END -->
HTML;

$indexPath = __DIR__ . '/index.html';
$html = is_file($indexPath) ? (string) file_get_contents($indexPath) : '<!doctype html><html><head></head><body><div id="root"></div></body></html>';

$markerPattern = '/<!-- WIKI_SEO_HEAD_START -->[\s\S]*?<!-- WIKI_SEO_HEAD_END -->/';
if (preg_match($markerPattern, $html)) {
    $html = (string) preg_replace($markerPattern, str_replace(['\\', '$'], ['\\\\', '\\$'], $headBlock), $html, 1);
} else {
    $html = str_replace('</head>', $headBlock . "\n  </head>", $html);
}

if ($ssrBodyHtml !== '' && str_contains($html, '<div id="root"></div>')) {
    $html = str_replace('<div id="root"></div>', '<div id="root">' . $ssrBodyHtml . '</div>', $html);
}

http_response_code($statusCode);
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if ($xRobotsTag !== null) {
    header('X-Robots-Tag: ' . $xRobotsTag);
}
echo $html;
