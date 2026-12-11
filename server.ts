import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface SeoSectionSummary {
  title: string;
  summary: string;
}

interface SeoArticleEntry {
  slug: string;
  title: string;
  shortDescription: string;
  lead: string;
  leadFull?: string;
  sections?: SeoSectionSummary[];
  seeAlso?: string[];
  referencesCount?: number;
  lastModified?: string;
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
  categories?: string[];
}

interface SeoCategoryEntry {
  name: string;
  description: string;
  portalName: string;
  subcategories?: string[];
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

function parseRequestCookies(
  cookieHeader: string | undefined
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const rawVal = part.slice(eqIdx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

function applyCookieThemeToHtml(
  html: string,
  cookieHeader: string | undefined
): string {
  const cookies = parseRequestCookies(cookieHeader);
  const rawAppearance = cookies['wf_appearance'];
  if (!rawAppearance) return html;
  try {
    const parsed = JSON.parse(rawAppearance) as { colorMode?: string };
    if (parsed && parsed.colorMode === 'dark') {
      return html.replace(
        '<html lang="ar" dir="rtl">',
        '<html lang="ar" dir="rtl" class="dark">'
      );
    }
  } catch {
    // ignore malformed cookie JSON
  }
  return html;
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

function wikiHref(segment: string): string {
  return `/wiki/${encodeURIComponent(segment)}`;
}

function resolveOrigin(req: express.Request): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  if (!forwardedHost) return 'http://localhost:3000';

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
  statusCode: number;
  title: string;
  description: string;
  keywords: string[];
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt: string;
  robots: string;
  xRobotsTag?: string;
  jsonLd: Record<string, unknown>;
  ssrBodyHtml: string;
}

function buildSiteFooterHtml(): string {
  const fullName = seoIndex.siteInfo?.fullName || seoIndex.defaultTitle;
  const desc = seoIndex.siteInfo?.description || seoIndex.defaultDescription;
  const editorial = seoIndex.siteInfo?.editorialTeam || 'هيئة تحرير ويكي فيلي';
  return `
    <footer style="margin-top:2rem;padding-top:1rem;border-top:1px solid #c8ccd1;font-size:0.875rem;color:#54595d">
      <p><strong><a href="/">${escapeHtml(fullName)}</a></strong> — ${escapeHtml(desc)}</p>
      <p>${escapeHtml(editorial)} · <a href="${wikiHref('بوابة:تصفح')}">البوابات</a> · <a href="${wikiHref('خاص:التصنيفات')}">التصنيفات</a> · <a href="${wikiHref('خاص:أحدث_التغييرات')}">أحدث التغييرات</a> · <a href="${wikiHref('مساعدة:محتويات')}">مساعدة</a></p>
    </footer>`;
}

function buildHomepageSsrHtml(): string {
  const fullName = seoIndex.siteInfo?.fullName || seoIndex.defaultTitle;
  const desc = seoIndex.siteInfo?.description || seoIndex.defaultDescription;
  const portalsHtml = seoIndex.portals
    .map(
      (p) =>
        `<li><a href="${wikiHref(`بوابة:${p.name}`)}">بوابة:${escapeHtml(p.name)}</a> — ${escapeHtml(p.subtitle)}</li>`
    )
    .join('');
  const categoriesHtml = seoIndex.categories
    .map(
      (c) =>
        `<a href="${wikiHref(`تصنيف:${c.name}`)}">${escapeHtml(c.name)}</a>`
    )
    .join(' · ');
  const featuredList = seoIndex.articles.slice(0, 60);
  const recentList = seoIndex.articles.slice(-40).reverse();
  const seen = new Set<string>();
  const combined = [...featuredList, ...recentList].filter((a) => {
    if (seen.has(a.slug)) return false;
    seen.add(a.slug);
    return true;
  });
  const articlesHtml = combined
    .map(
      (a) =>
        `<li><a href="${wikiHref(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.shortDescription)}</li>`
    )
    .join('');

  return `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">
    <header>
      <h1>${escapeHtml(fullName)}</h1>
      <p>${escapeHtml(desc)} (${seoIndex.articles.length} مقالة موسوعية موثقة).</p>
    </header>
    <section>
      <h2>بوابات ويكي فيلي الرسمية</h2>
      <ul>${portalsHtml}</ul>
    </section>
    <section>
      <h2>التصنيفات الرئيسية والفرعية</h2>
      <nav aria-label="تصنيفات الموسوعة">${categoriesHtml}</nav>
    </section>
    <section>
      <h2>مقالات مختارة ومحدثة في الموسوعة</h2>
      <ul>${articlesHtml}</ul>
    </section>
    ${buildSiteFooterHtml()}
  </main>`;
}

function buildArticleSsrHtml(art: SeoArticleEntry): string {
  const leads = (art.leadFull || art.lead || art.shortDescription)
    .split('\n')
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');

  const sectionsHtml = (art.sections || [])
    .map(
      (sec) =>
        `<section><h2>${escapeHtml(sec.title)}</h2>${sec.summary ? `<p>${escapeHtml(sec.summary)}</p>` : ''}</section>`
    )
    .join('');

  const seeAlsoHtml = (art.seeAlso || [])
    .map((t) => {
      const slug = t.trim().replace(/\s+/g, '_');
      return `<li><a href="${wikiHref(slug)}">${escapeHtml(t)}</a></li>`;
    })
    .join('');

  const categoriesHtml = art.categories
    .map(
      (c) => `<a href="${wikiHref(`تصنيف:${c}`)}">${escapeHtml(c)}</a>`
    )
    .join(' | ');

  const portalsHtml = art.portals
    .map(
      (p) => `<a href="${wikiHref(`بوابة:${p}`)}">بوابة:${escapeHtml(p)}</a>`
    )
    .join(' · ');

  const keywordsHtml = (art.keywords || [])
    .map(
      (k) =>
        `<a href="${wikiHref('خاص:بحث')}?q=${encodeURIComponent(k)}">${escapeHtml(k)}</a>`
    )
    .join(' · ');

  return `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">
    <nav aria-label="مسار التنقل"><a href="/">الصفحة الرئيسية</a>${
      art.portals[0]
        ? ` / <a href="${wikiHref(`بوابة:${art.portals[0]}`)}">بوابة:${escapeHtml(art.portals[0])}</a>`
        : ''
    } / <span>${escapeHtml(art.title)}</span></nav>
    <article>
      <header>
        <h1>${escapeHtml(art.title)}</h1>
        <p>${escapeHtml(art.shortDescription)}</p>
      </header>
      ${leads}
      ${sectionsHtml}
      ${seeAlsoHtml ? `<section><h2>انظر أيضاً</h2><ul>${seeAlsoHtml}</ul></section>` : ''}
      ${portalsHtml ? `<p><strong>بوابات:</strong> ${portalsHtml}</p>` : ''}
      ${categoriesHtml ? `<p><strong>تصنيفات:</strong> ${categoriesHtml}</p>` : ''}
      ${keywordsHtml ? `<p><strong>كلمات مفتاحية للبحث:</strong> ${keywordsHtml}</p>` : ''}
    </article>
    ${buildSiteFooterHtml()}
  </main>`;
}

function buildPortalSsrHtml(portal: SeoPortalEntry): string {
  const portalCats = portal.categories || [];
  const matching = seoIndex.articles.filter(
    (a) =>
      a.portals.includes(portal.name) ||
      a.categories.some((c) => portalCats.includes(c))
  );
  const linksHtml = matching
    .map(
      (a) =>
        `<li><a href="${wikiHref(a.slug)}">${escapeHtml(a.title)}</a> — ${escapeHtml(a.shortDescription)}</li>`
    )
    .join('');
  const catsHtml = portalCats
    .map((c) => `<a href="${wikiHref(`تصنيف:${c}`)}">تصنيف:${escapeHtml(c)}</a>`)
    .join(' · ');

  return `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">
    <nav><a href="/">الصفحة الرئيسية</a> / <a href="${wikiHref('بوابة:تصفح')}">البوابات</a> / <span>بوابة:${escapeHtml(portal.name)}</span></nav>
    <h1>بوابة:${escapeHtml(portal.name)}</h1>
    <p>${escapeHtml(portal.subtitle)}</p>
    <p>${escapeHtml(portal.description)}</p>
    ${catsHtml ? `<p><strong>تصنيفات البوابة:</strong> ${catsHtml}</p>` : ''}
    <section><h2>مقالات البوابة (${matching.length})</h2><ul>${linksHtml}</ul></section>
    ${buildSiteFooterHtml()}
  </main>`;
}

function buildCategorySsrHtml(cat: SeoCategoryEntry): string {
  const matching = seoIndex.articles.filter((a) =>
    a.categories.includes(cat.name)
  );
  const linksHtml = matching
    .map((a) => `<li><a href="${wikiHref(a.slug)}">${escapeHtml(a.title)}</a></li>`)
    .join('');
  const subHtml = (cat.subcategories || [])
    .map((s) => `<a href="${wikiHref(`تصنيف:${s}`)}">${escapeHtml(s)}</a>`)
    .join(' · ');

  return `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">
    <nav><a href="/">الصفحة الرئيسية</a> / <a href="${wikiHref('خاص:التصنيفات')}">التصنيفات</a> / <span>تصنيف:${escapeHtml(cat.name)}</span></nav>
    <h1>تصنيف:${escapeHtml(cat.name)}</h1>
    <p>${escapeHtml(cat.description)}</p>
    ${subHtml ? `<p><strong>تصنيفات فرعية:</strong> ${subHtml}</p>` : ''}
    <section><h2>صفحات التصنيف (${matching.length})</h2><ul>${linksHtml}</ul></section>
    ${buildSiteFooterHtml()}
  </main>`;
}

function buildNotFoundSsrHtml(missingLabel: string): string {
  return `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem;font-family:sans-serif;line-height:1.7">
    <h1>الصفحة غير موجودة: ${escapeHtml(missingLabel)}</h1>
    <p>لا توجد صفحة مطابقة لهذا العنوان في موسوعة ويكي فيلي حالياً. يمكنك العودة إلى <a href="/">الصفحة الرئيسية</a> أو تصفح <a href="${wikiHref('بوابة:تصفح')}">بوابات الموسوعة</a> و<a href="${wikiHref('خاص:التصنيفات')}">شجرة التصنيفات</a>.</p>
    ${buildSiteFooterHtml()}
  </main>`;
}

function resolvePageMeta(
  pathname: string,
  searchParams: URLSearchParams,
  origin: string
): PageMeta {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const queryQ = searchParams.get('q') || '';
  const tabParam = (searchParams.get('tab') || '').trim();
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

  let statusCode = 200;
  let title = seoIndex.defaultTitle;
  let description = seoIndex.defaultDescription;
  let keywords: string[] = [...defaultKeywords];
  let ogType: 'website' | 'article' = 'website';
  let ogImage = defaultImg;
  let ogImageAlt = 'سلسلة جبال زاغروس وموطن الكرد الفيليين — موسوعة ويكي فيلي';
  let robots =
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let xRobotsTag: string | undefined;
  let ssrBodyHtml = buildHomepageSsrHtml();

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

    if (rawSegment === 'الصفحة_الرئيسية' || rawSegment === 'الصفحة الرئيسية') {
      // homepage
    } else if (rawSegment === 'بوابة:تصفح') {
      title = `بوابات ويكي فيلي الرسمية – ${seoIndex.siteName}`;
      description = clamp(
        `تصفح أبواب وبوابات موسوعة ويكي فيلي التسعة المخصصة لتاريخ وعشائر ومدن ولغة وأعلام وتراث الكرد الفيليين (${seoIndex.articles.length} مقالة).`
      );
      ssrBodyHtml = `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem"><h1>${escapeHtml(title)}</h1><ul>${seoIndex.portals
        .map(
          (p) =>
            `<li><a href="${wikiHref(`بوابة:${p.name}`)}">بوابة:${escapeHtml(p.name)}</a> — ${escapeHtml(p.subtitle)}</li>`
        )
        .join('')}</ul>${buildSiteFooterHtml()}</main>`;
    } else if (rawSegment.startsWith('بوابة:')) {
      const portalName = rawSegment.slice('بوابة:'.length).trim();
      const portal = portalByName.get(portalName);
      if (portal) {
        title = `بوابة:${portalName} – ${seoIndex.siteName}`;
        description = clamp(portal.description);
        if (portal.ogImage) {
          ogImage = `${origin}${portal.ogImage}`;
          ogImageAlt = `بوابة:${portalName} — ${seoIndex.siteName}`;
        }
        ssrBodyHtml = buildPortalSsrHtml(portal);
        jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `بوابة:${portalName}`,
          description,
          url: canonicalUrl,
          inLanguage: 'ar',
        };
      } else {
        statusCode = 404;
        title = `بوابة:${portalName} – غير موجودة – ${seoIndex.siteName}`;
        description = `البوابة «${portalName}» غير موجودة في موسوعة ويكي فيلي.`;
        robots = 'noindex, follow';
        xRobotsTag = 'noindex, follow';
        ssrBodyHtml = buildNotFoundSsrHtml(`بوابة:${portalName}`);
      }
    } else if (rawSegment.startsWith('تصنيف:')) {
      const catName = rawSegment.slice('تصنيف:'.length).trim();
      const cat = categoryByName.get(catName);
      if (cat) {
        title = `تصنيف:${catName} – ${seoIndex.siteName}`;
        description = clamp(cat.description);
        ssrBodyHtml = buildCategorySsrHtml(cat);
        jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `تصنيف:${catName}`,
          description,
          url: canonicalUrl,
          inLanguage: 'ar',
        };
      } else {
        statusCode = 404;
        title = `تصنيف:${catName} – غير موجود – ${seoIndex.siteName}`;
        description = `التصنيف «${catName}» غير موجود في موسوعة ويكي فيلي.`;
        robots = 'noindex, follow';
        xRobotsTag = 'noindex, follow';
        ssrBodyHtml = buildNotFoundSsrHtml(`تصنيف:${catName}`);
      }
    } else if (rawSegment === 'خاص:التصنيفات') {
      title = `شجرة التصنيفات الكاملة – ${seoIndex.siteName}`;
      description =
        'دليل التصنيفات الكاملة في موسوعة ويكي فيلي الحرة للكرد الفيليين للوصول المنظم إلى جميع المقالات الموثقة.';
      ssrBodyHtml = `<main dir="rtl" lang="ar" style="max-width:960px;margin:0 auto;padding:1.5rem"><h1>${escapeHtml(title)}</h1><ul>${seoIndex.categories
        .map(
          (c) =>
            `<li><a href="${wikiHref(`تصنيف:${c.name}`)}">تصنيف:${escapeHtml(c.name)}</a> — ${escapeHtml(c.description)}</li>`
        )
        .join('')}</ul>${buildSiteFooterHtml()}</main>`;
    } else if (rawSegment === 'خاص:بحث') {
      title = queryQ
        ? `بحث: ${queryQ} – ${seoIndex.siteName}`
        : `البحث في ${seoIndex.siteName}`;
      description = clamp(
        `نتائج البحث الموسوعي في ويكي فيلي حول «${queryQ || 'الكرد الفيليون'}» عبر ${seoIndex.articles.length} مقالة موثقة.`
      );
      robots = 'noindex, follow';
      xRobotsTag = 'noindex, follow';
    } else if (rawSegment === 'خاص:أحدث_التغييرات') {
      title = `أحدث التغييرات – ${seoIndex.siteName}`;
      description =
        'سجل أحدث التعديلات والمقالات المضافة في موسوعة ويكي فيلي الحرة للكرد الفيليين.';
    } else if (
      rawSegment === 'خاص:دخول' ||
      rawSegment === 'خاص:إنشاء_حساب' ||
      rawSegment === 'خاص:تفضيلات' ||
      rawSegment === 'خاص:قائمة_المراقبة' ||
      rawSegment === 'خاص:إنشاء_مقالة' ||
      rawSegment === 'خاص:مساهمات' ||
      rawSegment.startsWith('خاص:مساهمات/')
    ) {
      title = `${rawSegment.replace('خاص:', '').replace(/_/g, ' ')} – ${seoIndex.siteName}`;
      robots = 'noindex, nofollow';
      xRobotsTag = 'noindex, nofollow';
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
        ssrBodyHtml = buildArticleSsrHtml(art);

        if (tabParam && tabParam !== 'read') {
          robots = 'noindex, follow';
          xRobotsTag = 'noindex, follow';
        }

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
      } else {
        const missingTitle = rawSegment.replace(/_/g, ' ');
        statusCode = 404;
        title = `${missingTitle} – صفحة غير موجودة – ${seoIndex.siteName}`;
        description = `لا توجد مقالة بعنوان «${missingTitle}» في ويكي فيلي حالياً.`;
        robots = 'noindex, follow';
        xRobotsTag = 'noindex, follow';
        ssrBodyHtml = buildNotFoundSsrHtml(missingTitle);
      }
    }
  } else if (cleanPath !== '/' && cleanPath !== '/index.html') {
    statusCode = 404;
    title = `صفحة غير موجودة – ${seoIndex.siteName}`;
    description = 'الصفحة المطلوبة غير موجودة في موسوعة ويكي فيلي.';
    robots = 'noindex, follow';
    xRobotsTag = 'noindex, follow';
    ssrBodyHtml = buildNotFoundSsrHtml(cleanPath);
  }

  return {
    statusCode,
    title,
    description,
    keywords,
    canonicalUrl,
    ogType,
    ogImage,
    ogImageAlt,
    robots,
    xRobotsTag,
    jsonLd,
    ssrBodyHtml,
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
    <link rel="icon" type="image/x-icon" sizes="16x16" href="${safeOrigin}/favicon.ico" />
    <link rel="shortcut icon" type="image/x-icon" href="${safeOrigin}/favicon.ico" />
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
  let updated = markerRegex.test(html)
    ? html.replace(markerRegex, block)
    : html.replace('</head>', `${block}\n  </head>`);

  if (meta.ssrBodyHtml && updated.includes('<div id="root"></div>')) {
    updated = updated.replace(
      '<div id="root"></div>',
      `<div id="root">${meta.ssrBodyHtml}</div>`
    );
  }
  return updated;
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
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%AF%D8%AE%D9%88%D9%84',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%A5%D9%86%D8%B4%D8%A7%D8%A1_%D8%AD%D8%B3%D8%A7%D8%A8',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%AA%D9%81%D8%B6%D9%8A%D9%84%D8%A7%D8%AA',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D9%82%D8%A7%D8%A6%D9%85%D8%A9_%D8%A7%D9%84%D9%85%D8%B1%D8%A7%D9%82%D8%A8%D8%A9',
        'Disallow: /wiki/%D8%AE%D8%A7%D8%B5%3A%D8%A5%D9%86%D8%B4%D8%A7%D8%A1_%D9%85%D9%82%D8%A7%D9%84%D8%A9',
        'Disallow: /*?tab=edit',
        'Disallow: /*?tab=source',
        'Disallow: /*?tab=history',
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
        const meta = resolvePageMeta(
          parsedUrl.pathname,
          parsedUrl.searchParams,
          origin
        );

        const rawHtml = fs.readFileSync(
          path.resolve(__dirname, 'index.html'),
          'utf8'
        );
        const seoHtml = applyCookieThemeToHtml(
          injectSeoIntoHtml(rawHtml, meta, origin),
          req.headers.cookie
        );
        const transformed = await vite.transformIndexHtml(url, seoHtml);

        const headers: Record<string, string> = {
          'Content-Type': 'text/html; charset=utf-8',
          Vary: 'Cookie',
        };
        if (meta.xRobotsTag) {
          headers['X-Robots-Tag'] = meta.xRobotsTag;
        }
        res.status(meta.statusCode).set(headers).end(transformed);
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
        maxAge: '7d',
      })
    );

    app.get('*', (req, res) => {
      const parsedUrl = new URL(req.originalUrl, 'http://localhost');
      const origin = resolveOrigin(req);
      const meta = resolvePageMeta(
        parsedUrl.pathname,
        parsedUrl.searchParams,
        origin
      );
      const finalHtml = applyCookieThemeToHtml(
        injectSeoIntoHtml(distHtmlTemplate, meta, origin),
        req.headers.cookie
      );
      const headers: Record<string, string> = {
        'Content-Type': 'text/html; charset=utf-8',
        Vary: 'Cookie',
        'Cache-Control':
          meta.statusCode === 200 ? 'public, max-age=300' : 'no-cache',
      };
      if (meta.xRobotsTag) {
        headers['X-Robots-Tag'] = meta.xRobotsTag;
      }
      res.status(meta.statusCode).set(headers).end(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Wiki Feyli server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
