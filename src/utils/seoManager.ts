import type React from 'react';
import { WIKI_PORTALS } from '../data/wikiData';
import { WIKI_SITE_INFO } from '../data/wikiSiteMeta';
import { ArticleTab, WikiArticle, WikiRoute } from '../types/wiki';
import { normalizeWikiSlug } from './wikiParser';

const SITE_NAME = WIKI_SITE_INFO.siteName;
const DEFAULT_TITLE = WIKI_SITE_INFO.fullName;
const DEFAULT_DESCRIPTION = WIKI_SITE_INFO.description;
const DEFAULT_IMAGE_PATH = '/og-wikifeyli.jpg';

/**
 * Allows <a href="/wiki/..."> anchors to remain 100% crawlable and support
 * middle-click / Ctrl+click / Cmd+click in new tabs while using SPA routing on normal click.
 */
export function handleSpaLinkClick(
  e: React.MouseEvent<HTMLAnchorElement>,
  onNavigate: () => void
): void {
  if (
    e.defaultPrevented ||
    e.button !== 0 ||
    e.metaKey ||
    e.ctrlKey ||
    e.shiftKey ||
    e.altKey
  ) {
    return;
  }
  e.preventDefault();
  onNavigate();
}

/**
 * Converts a WikiRoute into an authentic, human-readable, SEO-friendly Wikipedia URL path.
 */
export function routeToUrl(route: WikiRoute): string {
  switch (route.view) {
    case 'main':
      return '/';
    case 'article': {
      const base = `/wiki/${encodeURIComponent(route.slug)}`;
      if (route.tab && route.tab !== 'read') {
        return `${base}?tab=${encodeURIComponent(route.tab)}`;
      }
      return base;
    }
    case 'portal':
      return `/wiki/${encodeURIComponent(`بوابة:${route.name}`)}`;
    case 'portals_index':
      return `/wiki/${encodeURIComponent('بوابة:تصفح')}`;
    case 'category':
      return `/wiki/${encodeURIComponent(`تصنيف:${route.name}`)}`;
    case 'categories_index':
      return `/wiki/${encodeURIComponent('خاص:التصنيفات')}`;
    case 'search':
      return route.query
        ? `/wiki/${encodeURIComponent('خاص:بحث')}?q=${encodeURIComponent(route.query)}`
        : `/wiki/${encodeURIComponent('خاص:بحث')}`;
    case 'recent_changes':
      return `/wiki/${encodeURIComponent('خاص:أحدث_التغييرات')}`;
    case 'create_article':
      return route.initialTitle
        ? `/wiki/${encodeURIComponent('خاص:إنشاء_مقالة')}?title=${encodeURIComponent(route.initialTitle)}`
        : `/wiki/${encodeURIComponent('خاص:إنشاء_مقالة')}`;
    case 'login':
      return `/wiki/${encodeURIComponent('خاص:دخول')}`;
    case 'register':
      return `/wiki/${encodeURIComponent('خاص:إنشاء_حساب')}`;
    case 'watchlist':
      return `/wiki/${encodeURIComponent('خاص:قائمة_المراقبة')}`;
    case 'contributions':
      return route.username
        ? `/wiki/${encodeURIComponent(`خاص:مساهمات/${route.username}`)}`
        : `/wiki/${encodeURIComponent('خاص:مساهمات')}`;
    case 'preferences':
      return `/wiki/${encodeURIComponent('خاص:تفضيلات')}`;
    case 'help':
      return `/wiki/${encodeURIComponent('مساعدة:محتويات')}`;
    default:
      return '/';
  }
}

/**
 * Parses the current browser pathname + search params back into a WikiRoute.
 */
export function urlToRoute(pathname: string, search: string): WikiRoute {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(search);

  if (cleanPath === '/' || cleanPath === '/index.html') {
    return { view: 'main' };
  }

  if (cleanPath.startsWith('/wiki/')) {
    let rawSegment = cleanPath.slice('/wiki/'.length);
    try {
      rawSegment = decodeURIComponent(rawSegment);
    } catch {
      // keep rawSegment as-is if malformed
    }

    if (rawSegment === 'الصفحة_الرئيسية' || rawSegment === 'الصفحة الرئيسية') {
      return { view: 'main' };
    }
    if (rawSegment === 'بوابة:تصفح') {
      return { view: 'portals_index' };
    }
    if (rawSegment.startsWith('بوابة:')) {
      return { view: 'portal', name: rawSegment.slice('بوابة:'.length).trim() };
    }
    if (rawSegment.startsWith('تصنيف:')) {
      return { view: 'category', name: rawSegment.slice('تصنيف:'.length).trim() };
    }
    if (rawSegment === 'خاص:التصنيفات') {
      return { view: 'categories_index' };
    }
    if (rawSegment === 'خاص:بحث') {
      return { view: 'search', query: params.get('q') || '' };
    }
    if (rawSegment === 'خاص:أحدث_التغييرات') {
      return { view: 'recent_changes' };
    }
    if (rawSegment === 'خاص:إنشاء_مقالة') {
      return {
        view: 'create_article',
        initialTitle: params.get('title') || undefined,
      };
    }
    if (rawSegment === 'خاص:دخول') {
      return { view: 'login' };
    }
    if (rawSegment === 'خاص:إنشاء_حساب') {
      return { view: 'register' };
    }
    if (rawSegment === 'خاص:قائمة_المراقبة') {
      return { view: 'watchlist' };
    }
    if (rawSegment === 'خاص:مساهمات' || rawSegment.startsWith('خاص:مساهمات/')) {
      const username = rawSegment.includes('/')
        ? rawSegment.split('/').slice(1).join('/')
        : undefined;
      return { view: 'contributions', username };
    }
    if (rawSegment === 'خاص:تفضيلات') {
      return { view: 'preferences' };
    }
    if (rawSegment === 'مساعدة:محتويات') {
      return { view: 'help' };
    }

    const tabParam = params.get('tab');
    const validTabs: readonly ArticleTab[] = [
      'read',
      'edit',
      'source',
      'history',
      'talk',
    ];
    const tab: ArticleTab =
      validTabs.find((t) => t === tabParam) || 'read';

    return {
      view: 'article',
      slug: normalizeWikiSlug(rawSegment),
      tab,
    };
  }

  return { view: 'main' };
}

function upsertMeta(
  attr: 'name' | 'property' | 'itemprop',
  key: string,
  content: string
): void {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Resolves an article image path to its optimized 1200x630 (<150KB) OG preview image URL.
 */
export function resolveOptimizedOgImage(
  rawImg: string | undefined,
  origin: string
): string {
  if (!rawImg) return `${origin}${DEFAULT_IMAGE_PATH}`;
  if (/^https?:\/\//i.test(rawImg)) return rawImg;
  if (rawImg.startsWith('data:')) return `${origin}${DEFAULT_IMAGE_PATH}`;
  const fileName = rawImg.split('/').pop();
  if (fileName && /\.(jpg|jpeg|png)$/i.test(fileName)) {
    return `${origin}/og/${fileName}`;
  }
  return `${origin}${DEFAULT_IMAGE_PATH}`;
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]'
  );
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>): void {
  const id = 'wiki-dynamic-jsonld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function stripWikitext(raw: string): string {
  return raw
    .replace(/\[\[([^|\]]+\|)?([^\]]+)\]\]/g, '$2')
    .replace(/'''/g, '')
    .replace(/''/g, '')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function clampDescription(text: string, max = 158): string {
  const clean = stripWikitext(text);
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Dynamically synchronizes page title, meta description, canonical URL,
 * OpenGraph / Twitter cards, robots directives, and Schema.org JSON-LD.
 */
export function updatePageSeo(params: {
  route: WikiRoute;
  activeArticle: WikiArticle | null;
  totalArticles: number;
}): void {
  const { route, activeArticle, totalArticles } = params;
  const origin = window.location.origin;
  const canonicalUrl = `${origin}${window.location.pathname}`;
  const defaultImageUrl = `${origin}${DEFAULT_IMAGE_PATH}`;

  let title = DEFAULT_TITLE;
  let description = DEFAULT_DESCRIPTION;
  let ogType: 'website' | 'article' = 'website';
  let ogImage = defaultImageUrl;
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1';
  let pageKeywords: string[] = [...WIKI_SITE_INFO.coreKeywords];
  let jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: `${origin}/`,
        name: SITE_NAME,
        alternateName: 'Wiki Feyli',
        inLanguage: 'ar',
        description: DEFAULT_DESCRIPTION,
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
        name: 'ويكي فيلي – الموسوعة الحرة للكرد الفيليين',
        url: `${origin}/`,
        logo: defaultImageUrl,
      },
      {
        '@type': 'ItemList',
        name: 'بوابات ويكي فيلي الرسمية',
        numberOfItems: WIKI_PORTALS.length,
        itemListElement: WIKI_PORTALS.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `بوابة:${p.name}`,
          url: `${origin}${routeToUrl({ view: 'portal', name: p.name })}`,
        })),
      },
    ],
  };

  if (route.view === 'article' && activeArticle) {
    title = `${activeArticle.title} – ${SITE_NAME}`;
    const leadText = activeArticle.leadParagraphs[0] || activeArticle.shortDescription;
    description = clampDescription(
      `${activeArticle.shortDescription}. ${leadText}`
    );
    ogType = 'article';
    ogImage = resolveOptimizedOgImage(activeArticle.infobox?.image, origin);
    if (route.tab && route.tab !== 'read') {
      robots = 'noindex, follow';
    }

    const primaryPortal = activeArticle.portals[0];
    const breadcrumbs: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'الصفحة الرئيسية',
        item: `${origin}/`,
      },
    ];
    if (primaryPortal) {
      breadcrumbs.push({
        '@type': 'ListItem',
        position: 2,
        name: `بوابة:${primaryPortal}`,
        item: `${origin}${routeToUrl({ view: 'portal', name: primaryPortal })}`,
      });
    }
    breadcrumbs.push({
      '@type': 'ListItem',
      position: breadcrumbs.length + 1,
      name: activeArticle.title,
      item: canonicalUrl,
    });

    pageKeywords =
      activeArticle.keywords && activeArticle.keywords.length > 0
        ? activeArticle.keywords
        : [
            activeArticle.title,
            'الكرد الفيليون',
            WIKI_SITE_INFO.siteName,
            ...activeArticle.categories,
          ];

    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: activeArticle.title,
          name: activeArticle.title,
          description,
          inLanguage: 'ar',
          url: canonicalUrl,
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
          image: ogImage,
          articleSection: activeArticle.portals[0] || 'الكرد الفيليون',
          keywords: pageKeywords.join(', '),
          isPartOf: {
            '@type': 'WebSite',
            name: WIKI_SITE_INFO.fullName,
            alternateName: WIKI_SITE_INFO.alternateName,
            url: `${origin}/`,
          },
          publisher: {
            '@type': 'Organization',
            name: WIKI_SITE_INFO.fullName,
            url: `${origin}/`,
          },
          author: {
            '@type': 'Organization',
            name: WIKI_SITE_INFO.editorialTeam,
          },
          license: WIKI_SITE_INFO.licenseUrl,
          isAccessibleForFree: true,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs,
        },
      ],
    };
  } else if (route.view === 'article' && !activeArticle) {
    const missingTitle = route.slug.replace(/_/g, ' ');
    title = `${missingTitle} – صفحة غير موجودة – ${SITE_NAME}`;
    description = `لا توجد مقالة بعنوان «${missingTitle}» في ويكي فيلي حالياً. يمكنك إنشاؤها والمساهمة في إثراء الموسوعة.`;
    robots = 'noindex, follow';
  } else if (route.view === 'portal') {
    const portalObj = WIKI_PORTALS.find((p) => p.name === route.name);
    title = `بوابة:${route.name} – ${SITE_NAME}`;
    description = clampDescription(
      portalObj?.description ||
        `استكشف مقالات وتصنيفات بوابة ${route.name} في موسوعة ويكي فيلي الحرة للكرد الفيليين.`
    );
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: `بوابة:${route.name}`,
          description,
          url: canonicalUrl,
          inLanguage: 'ar',
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'الصفحة الرئيسية', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'البوابات',
              item: `${origin}${routeToUrl({ view: 'portals_index' })}`,
            },
            { '@type': 'ListItem', position: 3, name: `بوابة:${route.name}`, item: canonicalUrl },
          ],
        },
      ],
    };
  } else if (route.view === 'portals_index') {
    title = `بوابات ويكي فيلي الرسمية – ${SITE_NAME}`;
    description = clampDescription(
      `تصفح أبواب وبوابات موسوعة ويكي فيلي التسعة المخصصة لتاريخ وعشائر ومدن ولغة وأعلام وتراث الكرد الفيليين (${totalArticles} مقالة).`
    );
  } else if (route.view === 'category') {
    title = `تصنيف:${route.name} – ${SITE_NAME}`;
    description = clampDescription(
      `قائمة المقالات والتصنيفات الفرعية ضمن تصنيف:${route.name} في موسوعة ويكي فيلي الحرة للكرد الفيليين.`
    );
    jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `تصنيف:${route.name}`,
      description,
      url: canonicalUrl,
      inLanguage: 'ar',
    };
  } else if (route.view === 'categories_index') {
    title = `شجرة التصنيفات الكاملة – ${SITE_NAME}`;
    description = clampDescription(
      `دليل التصنيفات الكاملة في موسوعة ويكي فيلي الحرة للكرد الفيليين للوصول المنظم إلى جميع المقالات الموثقة.`
    );
  } else if (route.view === 'search') {
    title = route.query ? `بحث: ${route.query} – ${SITE_NAME}` : `البحث في ${SITE_NAME}`;
    description = clampDescription(
      `نتائج البحث الموسوعي في ويكي فيلي حول «${route.query || 'الكرد الفيليون'}» عبر ${totalArticles} مقالة موثقة.`
    );
    robots = 'noindex, follow';
  } else if (route.view === 'recent_changes') {
    title = `أحدث التغييرات – ${SITE_NAME}`;
    description = 'سجل أحدث التعديلات والمقالات المضافة في موسوعة ويكي فيلي الحرة للكرد الفيليين.';
  } else if (route.view === 'create_article') {
    title = `إنشاء مقالة جديدة – ${SITE_NAME}`;
    description = 'أضف مقالة جديدة إلى موسوعة ويكي فيلي الحرة باستخدام المحرر المرئي السهل.';
    robots = 'noindex, follow';
  } else if (route.view === 'login') {
    title = `تسجيل الدخول – ${SITE_NAME}`;
    robots = 'noindex, nofollow';
  } else if (route.view === 'register') {
    title = `إنشاء حساب جديد – ${SITE_NAME}`;
    robots = 'noindex, nofollow';
  } else if (route.view === 'preferences' || route.view === 'watchlist') {
    title = `${route.view === 'preferences' ? 'التفضيلات' : 'قائمة المراقبة'} – ${SITE_NAME}`;
    robots = 'noindex, nofollow';
  } else if (route.view === 'help') {
    title = `مساعدة: محتويات وإرشادات التحرير – ${SITE_NAME}`;
    description = 'دليل التصفح والتحرير والتوثيق بالمصادر في موسوعة ويكي فيلي الحرة للكرد الفيليين.';
  }

  const ogImageAlt =
    route.view === 'article' && activeArticle
      ? activeArticle.infobox?.imageAlt || `${activeArticle.title} — ${SITE_NAME}`
      : 'سلسلة جبال زاغروس وموطن الكرد الفيليين — موسوعة ويكي فيلي';

  document.title = title;
  upsertCanonical(canonicalUrl);
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', pageKeywords.join(', '));
  upsertMeta('name', 'application-name', WIKI_SITE_INFO.fullName);
  upsertMeta('name', 'author', WIKI_SITE_INFO.editorialTeam);
  upsertMeta('name', 'robots', robots);
  upsertMeta('itemprop', 'name', title);
  upsertMeta('itemprop', 'description', description);
  upsertMeta('itemprop', 'image', ogImage);
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:site_name', WIKI_SITE_INFO.fullName);
  upsertMeta('property', 'og:locale', 'ar_IQ');
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImage);
  upsertMeta('property', 'og:image:secure_url', ogImage);
  upsertMeta('property', 'og:image:type', 'image/jpeg');
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');
  upsertMeta('property', 'og:image:alt', ogImageAlt);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', ogImage);
  upsertMeta('name', 'twitter:image:alt', ogImageAlt);
  upsertJsonLd(jsonLd);
}
