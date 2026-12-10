import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface SeoArticleEntry {
  slug: string;
  title: string;
  shortDescription: string;
  lead: string;
  ogImage: string;
  imageAlt: string;
  portals: string[];
  categories: string[];
  keywords?: string[];
  featuredStatus: string;
}

interface SeoPortalEntry {
  name: string;
  subtitle: string;
  description: string;
  ogImage: string;
}

interface SeoCategoryEntry {
  name: string;
  description: string;
  portalName: string;
}

interface SeoSiteInfo {
  siteName: string;
  fullName: string;
  alternateName: string;
  tagline: string;
  description: string;
  language: string;
  license: string;
  licenseUrl: string;
  editorialTeam: string;
  coreKeywords: string[];
}

interface SeoIndexData {
  siteName: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultImage: string;
  siteInfo?: SeoSiteInfo;
  articles: SeoArticleEntry[];
  portals: SeoPortalEntry[];
  categories: SeoCategoryEntry[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || 3000;

const DEFAULT_FALLBACK_ORIGIN =
  'https://ais-pre-j5cxxkdr7urc25toj4maz2-162091148548.europe-west2.run.app';

const seoIndexPath = path.resolve(__dirname, 'server-seo-index.json');
const seoIndex: SeoIndexData = JSON.parse(
  fs.readFileSync(seoIndexPath, 'utf8')
);

const articleBySlug = new Map<string, SeoArticleEntry>();
for (const art of seoIndex.articles) {
  articleBySlug.set(art.slug, art);
  articleBySlug.set(art.title.trim().replace(/\s+/g, '_'), art);
}

const portalByName = new Map<string, SeoPortalEntry>();
for (const portal of seoIndex.portals) {
  portalByName.set(portal.name, portal);
}

const categoryByName = new Map<string, SeoCategoryEntry>();
for (const cat of seoIndex.categories) {
  categoryByName.set(cat.name, cat);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

function resolveOrigin(req: express.Request): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  if (!forwardedHost) return DEFAULT_FALLBACK_ORIGIN;

  const isLocal =
    forwardedHost.startsWith('localhost') ||
    forwardedHost.startsWith('127.0.0.1');
  const forwardedProto = (req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const proto = isLocal ? forwardedProto : 'https';
  return `${proto}://${forwardedHost}`;
}

interface PageMeta {
  title: string;
  description: string;
  keywords: string[];
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  robots: string;
  jsonLd: Record<string, unknown>;
}

function resolvePageMeta(pathname: string, queryQ: string, origin: string): PageMeta {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const canonicalUrl = `${origin}${cleanPath === '/' ? '/' : cleanPath}`;
  const defaultImg = `${origin}${seoIndex.defaultImage}`;
  const faviconLogo = `${origin}/favicon-192x192.png`;
  const defaultKeywords = seoIndex.siteInfo?.coreKeywords || [
    'ويكي فيلي',
    'الكرد الفيليون',
    'موسوعة الكرد الفيليين',
    'الهوية الوطنية العراقية',
    'عشائر الكرد الفيليين',
    'خانقين',
    'مندلي',
    'بدرة',
    'جصان',
    'إيلام',
    'بشتكوه',
    'اللهجة الفيلية',
  ];

  let title = seoIndex.defaultTitle;
  let description = seoIndex.defaultDescription;
  let keywords: string[] = [...defaultKeywords];
  let ogType: 'website' | 'article' = 'website';
  let ogImage = defaultImg;
  let ogImageAlt = 'سلسلة جبال زاغروس وموطن الكرد الفيليين — موسوعة ويكي فيلي';
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: `${origin}/`,
        name: seoIndex.siteName,
        alternateName: 'Wiki Feyli',
        inLanguage: 'ar',
        description: seoIndex.defaultDescription,
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/wiki/${encodeURIComponent('خاص:بحث')}?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: seoIndex.defaultTitle,
        url: `${origin}/`,
        logo: faviconLogo,
      },
    ],
  };

  if (cleanPath.startsWith('/wiki/')) {
    let rawSegment = cleanPath.slice('/wiki/'.length);
    try {
      rawSegment = decodeURIComponent(rawSegment);
    } catch {
      // keep raw
    }

    if (rawSegment === 'بوابة:تصفح') {
      title = `بوابات ويكي فيلي الرسمية – ${seoIndex.siteName}`;
      description = clamp(
        `تصفح أبواب وبوابات موسوعة ويكي فيلي التسعة المخصصة لتاريخ وعشائر ومدن ولغة وأعلام وتراث الكرد الفيليين (${seoIndex.articles.length} مقالة).`
      );
    } else if (rawSegment.startsWith('بوابة:')) {
      const portalName = rawSegment.slice('بوابة:'.length).trim();
      const portal = portalByName.get(portalName);
      title = `بوابة:${portalName} – ${seoIndex.siteName}`;
      description = clamp(
        portal?.description ||
          `استكشف مقالات وتصنيفات بوابة ${portalName} في موسوعة ويكي فيلي الحرة للكرد الفيليين.`
      );
      if (portal?.ogImage) {
        ogImage = `${origin}${portal.ogImage}`;
        ogImageAlt = `بوابة:${portalName} — ${seoIndex.siteName}`;
      }
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `بوابة:${portalName}`,
        description,
        url: canonicalUrl,
        inLanguage: 'ar',
      };
    } else if (rawSegment.startsWith('تصنيف:')) {
      const catName = rawSegment.slice('تصنيف:'.length).trim();
      const cat = categoryByName.get(catName);
      title = `تصنيف:${catName} – ${seoIndex.siteName}`;
      description = clamp(
        cat?.description ||
          `قائمة المقالات والتصنيفات الفرعية ضمن تصنيف:${catName} في موسوعة ويكي فيلي الحرة.`
      );
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `تصنيف:${catName}`,
        description,
        url: canonicalUrl,
        inLanguage: 'ar',
      };
    } else if (rawSegment === 'خاص:التصنيفات') {
      title = `شجرة التصنيفات الكاملة – ${seoIndex.siteName}`;
      description =
        'دليل التصنيفات الكاملة في موسوعة ويكي فيلي الحرة للكرد الفيليين للوصول المنظم إلى جميع المقالات الموثقة.';
    } else if (rawSegment === 'خاص:بحث') {
      title = queryQ
        ? `بحث: ${queryQ} – ${seoIndex.siteName}`
        : `البحث في ${seoIndex.siteName}`;
      description = clamp(
        `نتائج البحث الموسوعي في ويكي فيلي حول «${queryQ || 'الكرد الفيليون'}» عبر ${seoIndex.articles.length} مقالة موثقة.`
      );
      robots = 'noindex, follow';
    } else if (rawSegment === 'خاص:أحدث_التغييرات') {
      title = `أحدث التغييرات – ${seoIndex.siteName}`;
      description =
        'سجل أحدث التعديلات والمقالات المضافة في موسوعة ويكي فيلي الحرة للكرد الفيليين.';
    } else if (
      rawSegment === 'خاص:دخول' ||
      rawSegment === 'خاص:إنشاء_حساب' ||
      rawSegment === 'خاص:تفضيلات' ||
      rawSegment === 'خاص:قائمة_المراقبة'
    ) {
      title = `${rawSegment.replace('خاص:', '').replace(/_/g, ' ')} – ${seoIndex.siteName}`;
      robots = 'noindex, nofollow';
    } else if (rawSegment === 'مساعدة:محتويات') {
      title = `مساعدة: محتويات وإرشادات التحرير – ${seoIndex.siteName}`;
      description =
        'دليل التصفح والتحرير والتوثيق بالمصادر في موسوعة ويكي فيلي الحرة للكرد الفيليين.';
    } else {
      const normalized = rawSegment.trim().replace(/\s+/g, '_');
      const art = articleBySlug.get(normalized);
      if (art) {
        title = `${art.title} – ${seoIndex.siteName}`;
        description = clamp(`${art.shortDescription}. ${art.lead}`);
        ogType = 'article';
        ogImage = `${origin}${art.ogImage}`;
        ogImageAlt = art.imageAlt || `${art.title} — ${seoIndex.siteName}`;
        keywords =
          art.keywords && art.keywords.length > 0
            ? art.keywords
            : [art.title, ...art.categories, 'الكرد الفيليون', seoIndex.siteName];

        const breadcrumbs: Record<string, unknown>[] = [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'الصفحة الرئيسية',
            item: `${origin}/`,
          },
        ];
        if (art.portals[0]) {
          breadcrumbs.push({
            '@type': 'ListItem',
            position: 2,
            name: `بوابة:${art.portals[0]}`,
            item: `${origin}/wiki/${encodeURIComponent(`بوابة:${art.portals[0]}`)}`,
          });
        }
        breadcrumbs.push({
          '@type': 'ListItem',
          position: breadcrumbs.length + 1,
          name: art.title,
          item: canonicalUrl,
        });

        const fullSiteName = seoIndex.siteInfo?.fullName || seoIndex.defaultTitle;
        const editorialTeam = seoIndex.siteInfo?.editorialTeam || 'محررو ويكي فيلي';

        jsonLd = {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Article',
              headline: art.title,
              name: art.title,
              description,
              inLanguage: 'ar',
              url: canonicalUrl,
              mainEntityOfPage: {
                '@type': 'WebPage',
                '@id': canonicalUrl,
              },
              image: {
                '@type': 'ImageObject',
                url: ogImage,
                width: 1200,
                height: 630,
              },
              articleSection: art.portals[0] || 'الكرد الفيليون',
              keywords: keywords.join(', '),
              isPartOf: {
                '@type': 'WebSite',
                name: fullSiteName,
                alternateName: seoIndex.siteInfo?.alternateName || 'Wiki Feyli',
                url: `${origin}/`,
              },
              publisher: {
                '@type': 'Organization',
                name: fullSiteName,
                url: `${origin}/`,
                logo: {
                  '@type': 'ImageObject',
                  url: faviconLogo,
                  width: 192,
                  height: 192,
                },
              },
              author: {
                '@type': 'Organization',
                name: editorialTeam,
              },
              license:
                seoIndex.siteInfo?.licenseUrl ||
                'https://creativecommons.org/licenses/by-sa/4.0/deed.ar',
              isAccessibleForFree: true,
            },
            {
              '@type': 'BreadcrumbList',
              itemListElement: breadcrumbs,
            },
          ],
        };
      }
    }
  }

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogType,
    ogImage,
    ogImageAlt,
    robots,
    jsonLd,
  };
}

function buildSeoHeadHtml(meta: PageMeta, origin: string): string {
  const safeTitle = escapeHtml(meta.title);
  const safeDesc = escapeHtml(meta.description);
  const safeKeywords = escapeHtml(meta.keywords.join(', '));
  const safeUrl = escapeHtml(meta.canonicalUrl);
  const safeImg = escapeHtml(meta.ogImage);
  const safeImgAlt = escapeHtml(meta.ogImageAlt);
  const safeSiteName = escapeHtml(seoIndex.siteInfo?.fullName || seoIndex.siteName);
  const safeAuthor = escapeHtml(seoIndex.siteInfo?.editorialTeam || 'محررو ويكي فيلي');
  const safeOrigin = escapeHtml(origin);
  const safeJsonLd = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');
  const articleTagsHtml =
    meta.ogType === 'article'
      ? meta.keywords
          .slice(0, 8)
          .map((kw) => `\n    <meta property="article:tag" content="${escapeHtml(kw)}" />`)
          .join('')
      : '';

  return `<!-- WIKI_SEO_HEAD_START -->
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta name="keywords" content="${safeKeywords}" />
    <meta name="robots" content="${escapeHtml(meta.robots)}" />
    <meta name="author" content="${safeAuthor}" />
    <meta name="application-name" content="${safeSiteName}" />
    <meta name="apple-mobile-web-app-title" content="${safeSiteName}" />
    <meta name="theme-color" content="#ffffff" />
    <link rel="canonical" href="${safeUrl}" />
    <link rel="sitemap" type="application/xml" title="Sitemap" href="${safeOrigin}/sitemap.xml" />${articleTagsHtml}

    <!-- Brand Favicons & Mini-Icons for WhatsApp, Telegram, Browsers & Mobile -->
    <link rel="icon" href="${safeOrigin}/favicon.ico" sizes="any" />
    <link rel="shortcut icon" href="${safeOrigin}/favicon.ico" />
    <link rel="icon" type="image/png" sizes="32x32" href="${safeOrigin}/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="${safeOrigin}/favicon-16x16.png" />
    <link rel="icon" type="image/png" sizes="192x192" href="${safeOrigin}/favicon-192x192.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="${safeOrigin}/apple-touch-icon.png" />
    <link rel="manifest" href="${safeOrigin}/site.webmanifest" />

    <!-- Schema.org Microdata Fallbacks (Used by WhatsApp & Android/iOS Scrapers) -->
    <meta itemprop="name" content="${safeTitle}" />
    <meta itemprop="description" content="${safeDesc}" />
    <meta itemprop="image" content="${safeImg}" />

    <!-- OpenGraph Rich Link Preview (WhatsApp, Telegram, Facebook, Discord, iMessage) -->
    <meta property="og:type" content="${meta.ogType}" />
    <meta property="og:locale" content="ar_IQ" />
    <meta property="og:site_name" content="${safeSiteName}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:image" content="${safeImg}" />
    <meta property="og:image:secure_url" content="${safeImg}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${safeImgAlt}" />

    <!-- Twitter / X & Telegram Large Preview Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImg}" />
    <meta name="twitter:image:alt" content="${safeImgAlt}" />

    <!-- Schema.org Structured Data (JSON-LD) -->
    <script id="wiki-dynamic-jsonld" type="application/ld+json">${safeJsonLd}</script>
    <!-- WIKI_SEO_HEAD_END -->`;
}

function injectSeoIntoHtml(html: string, meta: PageMeta, origin: string): string {
  const block = buildSeoHeadHtml(meta, origin);
  const markerRegex =
    /<!-- WIKI_SEO_HEAD_START -->[\s\S]*?<!-- WIKI_SEO_HEAD_END -->/;
  if (markerRegex.test(html)) {
    return html.replace(markerRegex, block);
  }
  return html.replace('</head>', `${block}\n  </head>`);
}

function buildSitemapXml(origin: string): string {
  const today = new Date().toISOString().split('T')[0];
  const entries: Array<{ loc: string; freq: string; prio: string }> = [
    { loc: `${origin}/`, freq: 'daily', prio: '1.0' },
    {
      loc: `${origin}/wiki/${encodeURIComponent('بوابة:تصفح')}`,
      freq: 'weekly',
      prio: '0.9',
    },
    {
      loc: `${origin}/wiki/${encodeURIComponent('خاص:التصنيفات')}`,
      freq: 'weekly',
      prio: '0.8',
    },
    {
      loc: `${origin}/wiki/${encodeURIComponent('خاص:أحدث_التغييرات')}`,
      freq: 'daily',
      prio: '0.6',
    },
    {
      loc: `${origin}/wiki/${encodeURIComponent('مساعدة:محتويات')}`,
      freq: 'monthly',
      prio: '0.5',
    },
  ];

  for (const portal of seoIndex.portals) {
    entries.push({
      loc: `${origin}/wiki/${encodeURIComponent(`بوابة:${portal.name}`)}`,
      freq: 'weekly',
      prio: '0.9',
    });
  }
  for (const cat of seoIndex.categories) {
    entries.push({
      loc: `${origin}/wiki/${encodeURIComponent(`تصنيف:${cat.name}`)}`,
      freq: 'weekly',
      prio: '0.7',
    });
  }
  for (const art of seoIndex.articles) {
    entries.push({
      loc: `${origin}/wiki/${encodeURIComponent(art.slug)}`,
      freq: 'weekly',
      prio: art.featuredStatus === 'featured' ? '0.9' : '0.8',
    });
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (u) =>
        `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.freq}</changefreq>\n    <priority>${u.prio}</priority>\n  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);

  // Never expose Hostinger PHP/SQL/htaccess or internal index files when running under Node
  app.use((req, res, next) => {
    if (/\.(php|sql|htaccess)$/i.test(req.path) || req.path === '/seo-index.json') {
      res.status(404).end();
      return;
    }
    next();
  });

  // Dynamic sitemap matching active host
  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveOrigin(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml(origin));
  });

  // Dynamic robots.txt with absolute Sitemap URL
  app.get('/robots.txt', (req, res) => {
    const origin = resolveOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%AF%D8%AE%D9%88%D9%84',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%A5%D9%86%D8%B4%D8%A7%D8%A1_%D8%AD%D8%B3%D8%A7%D8%A8',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%AA%D9%81%D8%B6%D9%8A%D9%84%D8%A7%D8%AA',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%82%D8%A8%D8%A9',
        '',
        `Sitemap: ${origin}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  if (!isProduction) {
    // Serve public static assets cleanly (favicons, /og/*.jpg, manifest)
    app.use(express.static(path.resolve(__dirname, 'public'), { index: false }));

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const parsedUrl = new URL(url, 'http://localhost');
        const origin = resolveOrigin(req);
        const queryQ = parsedUrl.searchParams.get('q') || '';
        const meta = resolvePageMeta(parsedUrl.pathname, queryQ, origin);

        const rawHtml = fs.readFileSync(
          path.resolve(__dirname, 'index.html'),
          'utf8'
        );
        const seoHtml = injectSeoIntoHtml(rawHtml, meta, origin);
        const transformed = await vite.transformIndexHtml(url, seoHtml);

        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const distHtmlTemplate = fs.readFileSync(
      path.resolve(distDir, 'index.html'),
      'utf8'
    );

    // Serve static build files & public assets (favicons, /og/*.jpg, assets)
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );

    app.get('*', (req, res) => {
      const parsedUrl = new URL(req.originalUrl, 'http://localhost');
      const origin = resolveOrigin(req);
      const queryQ = parsedUrl.searchParams.get('q') || '';
      const meta = resolvePageMeta(parsedUrl.pathname, queryQ, origin);
      const finalHtml = injectSeoIntoHtml(distHtmlTemplate, meta, origin);
      res
        .status(200)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        })
        .end(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wiki Feyli server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
