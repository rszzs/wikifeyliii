import React, { useEffect, useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { WIKI_CATEGORIES, WIKI_PORTALS } from '../data/wikiData';
import { WIKI_SITE_INFO } from '../data/wikiSiteMeta';
import {
  AppearanceSettings,
  RecentChangeEntry,
  WikiArticle,
  WikiRoute,
  WikiUserAccount,
} from '../types/wiki';
import { CookieConsentPreferences } from '../utils/cookieManager';
import { InlineWikiText } from '../utils/wikiParser';
import { handleSpaLinkClick, routeToUrl } from '../utils/seoManager';
import { VisualArticleTemplateEditor } from './VisualArticleTemplateEditor';

/* ===================== CATEGORY PAGE ===================== */
interface CategoryPageProps {
  categoryName: string;
  articles: WikiArticle[];
  onNavigate: (route: WikiRoute) => void;
}

export const CategoryPageView: React.FC<CategoryPageProps> = ({
  categoryName,
  articles,
  onNavigate,
}) => {
  const catObj = WIKI_CATEGORIES.find((c) => c.name === categoryName);
  const matchingArticles = articles
    .filter((a) => a.categories.includes(categoryName))
    .sort((a, b) => a.title.localeCompare(b.title, 'ar'));

  // Group alphabetically by first Arabic letter (official MediaWiki category grouping)
  const grouped = useMemo(() => {
    const map = new Map<string, WikiArticle[]>();
    matchingArticles.forEach((art) => {
      const cleaned = art.title.replace(/^ال/, '');
      const letter = cleaned.charAt(0) || art.title.charAt(0);
      const list = map.get(letter) || [];
      list.push(art);
      map.set(letter, list);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b, 'ar'));
  }, [matchingArticles]);

  return (
    <div className="space-y-5">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem] font-normal text-[#202122] dark:text-[#eaecf0]">
          تصنيف:{categoryName}
        </h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
          من ويكي فيلي، الموسوعة الحرة للكرد الفيليين
        </div>
      </header>

      <div className="p-3.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-sm space-y-2">
        <p className="text-[#202122] dark:text-[#eaecf0]">
          {catObj?.description ||
            `يضم هذا التصنيف المقالات والصفحات المتعلقة بموضوع «${categoryName}».`}
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#54595d] dark:text-[#a2a9b1]">
          {catObj?.parentCategory && (
            <span>
              التصنيف الأب:{' '}
              <a
                href={routeToUrl({ view: 'category', name: catObj.parentCategory })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'category', name: catObj.parentCategory! })
                  )
                }
                className="wiki-link font-medium"
              >
                {catObj.parentCategory}
              </a>
            </span>
          )}
          {catObj?.portalName && (
            <span>
              البوابة الرئيسية:{' '}
              <a
                href={routeToUrl({ view: 'portal', name: catObj.portalName })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'portal', name: catObj.portalName! })
                  )
                }
                className="wiki-link font-medium"
              >
                بوابة:{catObj.portalName}
              </a>
            </span>
          )}
          <a
            href={routeToUrl({ view: 'categories_index' })}
            onClick={(e) =>
              handleSpaLinkClick(e, () =>
                onNavigate({ view: 'categories_index' })
              )
            }
            className="wiki-link"
          >
            عرض جميع التصنيفات
          </a>
        </div>
      </div>

      {/* Subcategories */}
      {catObj && catObj.subcategories.length > 0 && (
        <section>
          <h2 className="font-wiki-serif text-xl pb-1 mb-3 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
            تصنيفات فرعية
          </h2>
          <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] mb-2.5 tabular-nums">
            يشتمل هذا التصنيف على {catObj.subcategories.length} تصنيفات فرعية:
          </p>
          <ul className="list-disc pr-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            {catObj.subcategories.map((sub) => {
              const count = articles.filter((a) =>
                a.categories.includes(sub)
              ).length;
              return (
                <li key={sub}>
                  <a
                    href={routeToUrl({ view: 'category', name: sub })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({ view: 'category', name: sub })
                      )
                    }
                    className="wiki-link font-medium"
                  >
                    {sub}
                  </a>{' '}
                  <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                    ({count} صفحة)
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Pages in Category (Alphabetical Index) */}
      <section>
        <h2 className="font-wiki-serif text-xl pb-1 mb-3 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
          صفحات تصنيف «{categoryName}»
        </h2>
        <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] mb-4 tabular-nums">
          يشتمل هذا التصنيف على {matchingArticles.length} صفحات منشورة.
        </p>

        {grouped.length === 0 ? (
          <div className="p-4 border border-dashed border-[#c8ccd1] dark:border-[#3a3d42] text-sm text-[#54595d] dark:text-[#a2a9b1]">
            لا توجد مقالات مدرجة مباشرة في هذا التصنيف حالياً. يمكنك{' '}
            <button
              type="button"
              onClick={() => onNavigate({ view: 'create_article' })}
              className="wiki-link font-semibold"
            >
              إنشاء مقالة جديدة
            </button>{' '}
            وإلحاقها به.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {grouped.map(([letter, list]) => (
              <div key={letter}>
                <h3 className="font-bold text-base pb-1 mb-2 border-b border-[#eaecf0] dark:border-[#272c33] text-[#202122] dark:text-[#eaecf0]">
                  {letter}
                </h3>
                <ul className="list-disc pr-5 space-y-1.5 text-sm">
                  {list.map((art) => (
                    <li key={art.slug}>
                      <a
                        href={routeToUrl({ view: 'article', slug: art.slug })}
                        onClick={(e) =>
                          handleSpaLinkClick(e, () =>
                            onNavigate({ view: 'article', slug: art.slug })
                          )
                        }
                        className="wiki-link"
                      >
                        {art.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* ===================== CATEGORIES INDEX ===================== */
export const CategoriesIndexView: React.FC<{
  articles: WikiArticle[];
  onNavigate: (route: WikiRoute) => void;
}> = ({ articles, onNavigate }) => {
  const topCategories = WIKI_CATEGORIES.filter((c) => !c.parentCategory);

  return (
    <div className="space-y-5">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem] font-normal">
          تصنيف:التصنيفات الرئيسية
        </h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
          الهيكلة الرسمية لأبواب وتصنيفات موسوعة ويكي فيلي
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {topCategories.map((cat) => {
          const directCount = articles.filter((a) =>
            a.categories.includes(cat.name)
          ).length;
          return (
            <section
              key={cat.name}
              className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2.5"
            >
              <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-[#eaecf0] dark:border-[#272c33]">
                <a
                  href={routeToUrl({ view: 'category', name: cat.name })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'category', name: cat.name })
                    )
                  }
                  className="wiki-link font-wiki-serif text-lg font-bold"
                >
                  {cat.name}
                </a>
                <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                  {directCount} مقالات مباشرة
                </span>
              </div>
              <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] leading-relaxed">
                {cat.description}
              </p>
              {cat.subcategories.length > 0 && (
                <div className="text-xs pt-1 flex flex-wrap gap-x-2 gap-y-1">
                  <span className="font-semibold text-[#202122] dark:text-[#eaecf0]">
                    فرعية:
                  </span>
                  {cat.subcategories.map((sub, i) => (
                    <React.Fragment key={sub}>
                      <a
                        href={routeToUrl({ view: 'category', name: sub })}
                        onClick={(e) =>
                          handleSpaLinkClick(e, () =>
                            onNavigate({ view: 'category', name: sub })
                          )
                        }
                        className="wiki-link"
                      >
                        {sub}
                      </a>
                      {i < cat.subcategories.length - 1 && (
                        <span aria-hidden="true">·</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};

/* ===================== PORTAL PAGE & PORTALS INDEX ===================== */
export const PortalPageView: React.FC<{
  portalName: string;
  articles: WikiArticle[];
  articleLookup: Map<string, WikiArticle>;
  onNavigate: (route: WikiRoute) => void;
  onCreateRedLink: (title: string) => void;
}> = ({
  portalName,
  articles,
  articleLookup,
  onNavigate,
  onCreateRedLink,
}) => {
  const portal =
    WIKI_PORTALS.find((p) => p.name === portalName) || WIKI_PORTALS[0];
  const featured =
    articleLookup.get(portal.featuredArticleSlug) || articles[0];
  const portalArticles = articles.filter(
    (a) =>
      a.portals.includes(portal.name) ||
      a.categories.some((c) => portal.categories.includes(c))
  );

  return (
    <div className="space-y-5">
      <header className="pb-2 border-b border-[#a2a9b1] dark:border-[#3a3d42] flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-wiki-serif text-[1.95rem] font-normal">
            بوابة:{portal.name}
          </h1>
          <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
            {portal.subtitle}
          </p>
        </div>
        <a
          href={routeToUrl({ view: 'portals_index' })}
          onClick={(e) =>
            handleSpaLinkClick(e, () => onNavigate({ view: 'portals_index' }))
          }
          className="wiki-link text-xs"
        >
          جميع البوابات الرسمية
        </a>
      </header>

      <div className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-sm leading-relaxed">
        <InlineWikiText
          text={portal.description}
          articleLookup={articleLookup}
          onNavigateArticle={(slug) => onNavigate({ view: 'article', slug })}
          onCreateRedLink={onCreateRedLink}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Portal Featured Article */}
        <section className="border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-white dark:bg-[#14191f]">
          <header className="px-4 py-2 bg-[#eaf3ff] dark:bg-[#1b2838] border-b border-[#c8ccd1] dark:border-[#3a3d42] font-wiki-serif font-bold text-base">
            مقالة مختارة من البوابة: {featured.title}
          </header>
          <div className="p-4 text-sm leading-relaxed space-y-2.5">
            {featured.infobox?.image && (
              <img
                src={featured.infobox.image}
                alt={featured.title}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover border border-[#c8ccd1] dark:border-[#3a3d42]"
              />
            )}
            <p>
              <InlineWikiText
                text={featured.leadParagraphs[0]}
                articleLookup={articleLookup}
                onNavigateArticle={(slug) =>
                  onNavigate({ view: 'article', slug })
                }
                onCreateRedLink={onCreateRedLink}
              />
            </p>
            <a
              href={routeToUrl({ view: 'article', slug: featured.slug })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  onNavigate({ view: 'article', slug: featured.slug })
                )
              }
              className="wiki-link text-xs font-semibold inline-block"
            >
              قراءة المقالة كاملة ←
            </a>
          </div>
        </section>

        {/* Portal Highlights & Categories */}
        <div className="space-y-4">
          <section className="border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-white dark:bg-[#14191f]">
            <header className="px-4 py-2 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] font-wiki-serif font-bold text-base">
              محاور بارزة في البوابة
            </header>
            <ul className="p-4 list-disc pr-8 space-y-2 text-sm">
              {portal.highlights.map((h, i) => (
                <li key={i}>
                  <InlineWikiText
                    text={h}
                    articleLookup={articleLookup}
                    onNavigateArticle={(slug) =>
                      onNavigate({ view: 'article', slug })
                    }
                    onCreateRedLink={onCreateRedLink}
                  />
                </li>
              ))}
            </ul>
          </section>

          <section className="border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-white dark:bg-[#14191f]">
            <header className="px-4 py-2 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] font-wiki-serif font-bold text-base">
              تصنيفات البوابة ({portal.categories.length})
            </header>
            <div className="p-4 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
              {portal.categories.map((cat) => (
                <a
                  key={cat}
                  href={routeToUrl({ view: 'category', name: cat })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'category', name: cat })
                    )
                  }
                  className="wiki-link"
                >
                  تصنيف:{cat}
                </a>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* All Articles in Portal */}
      <section className="border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-white dark:bg-[#14191f]">
        <header className="px-4 py-2 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] font-wiki-serif font-bold text-base">
          مقالات البوابة ({portalArticles.length})
        </header>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          {portalArticles.map((art) => (
            <div key={art.slug}>
              <a
                href={routeToUrl({ view: 'article', slug: art.slug })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'article', slug: art.slug })
                  )
                }
                className="wiki-link font-semibold"
              >
                {art.title}
              </a>
              <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
                {art.shortDescription}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const PortalsIndexView: React.FC<{
  articles: WikiArticle[];
  onNavigate: (route: WikiRoute) => void;
}> = ({ articles, onNavigate }) => (
  <div className="space-y-5">
    <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
      <h1 className="font-wiki-serif text-[1.9rem] font-normal">
        بوابة:تصفح — أبواب وبوابات ويكي فيلي الرسمية
      </h1>
      <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
        مدخل موضوعي منظم لأبواب موسوعة الكرد الفيليين التسعة وتوزيع محتوياتها ({articles.length} مقالة)
      </div>
    </header>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {WIKI_PORTALS.map((portal) => {
        const portalArts = articles.filter(
          (a) =>
            a.portals.includes(portal.name) ||
            a.categories.some((c) => portal.categories.includes(c))
        );
        return (
          <section
            key={portal.name}
            className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2.5 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#eaecf0] dark:border-[#272c33] pb-1.5">
                <a
                  href={routeToUrl({ view: 'portal', name: portal.name })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'portal', name: portal.name })
                    )
                  }
                  className="wiki-link font-wiki-serif text-lg font-bold text-right"
                >
                  بوابة:{portal.name}
                </a>
                <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums shrink-0">
                  {portalArts.length} مقالة
                </span>
              </div>
              <p className="text-xs font-medium text-[#202122] dark:text-[#eaecf0]">
                {portal.subtitle}
              </p>
              <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] leading-relaxed">
                {portal.description.replace(/\[\[([^|\]]+\|)?([^\]]+)\]\]/g, '$2')}
              </p>

              {/* Distributed Articles in this Portal */}
              <div className="pt-2 border-t border-[#eaecf0] dark:border-[#272c33]">
                <div className="text-[11px] font-semibold text-[#54595d] dark:text-[#a2a9b1] mb-1.5">
                  المقالات الموزعة في البوابة:
                </div>
                <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs">
                  {portalArts.map((art, i) => (
                    <React.Fragment key={art.slug}>
                      <a
                        href={routeToUrl({ view: 'article', slug: art.slug })}
                        onClick={(e) =>
                          handleSpaLinkClick(e, () =>
                            onNavigate({ view: 'article', slug: art.slug })
                          )
                        }
                        className="wiki-link text-right"
                      >
                        {art.title}
                      </a>
                      {i < portalArts.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="text-[#a2a9b1] dark:text-[#54595d]"
                        >
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-[#54595d] dark:text-[#a2a9b1]">
                {portal.categories.map((cat) => (
                  <a
                    key={cat}
                    href={routeToUrl({ view: 'category', name: cat })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({ view: 'category', name: cat })
                      )
                    }
                    className="wiki-link"
                  >
                    تصنيف:{cat}
                  </a>
                ))}
              </div>
              <a
                href={routeToUrl({ view: 'portal', name: portal.name })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'portal', name: portal.name })
                  )
                }
                className="wiki-link font-semibold shrink-0"
              >
                دخول البوابة ←
              </a>
            </div>
          </section>
        );
      })}
    </div>
  </div>
);

/* ===================== SEARCH RESULTS PAGE ===================== */
export const SearchPageView: React.FC<{
  initialQuery: string;
  articles: WikiArticle[];
  onNavigate: (route: WikiRoute) => void;
}> = ({ initialQuery, articles, onNavigate }) => {
  const [input, setInput] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('الكل');

  useEffect(() => {
    setInput(initialQuery);
  }, [initialQuery]);

  const trimmed = input.trim().toLowerCase();
  const results = useMemo(() => {
    const matches: Array<{ art: WikiArticle; score: number }> = [];
    for (const art of articles) {
      const catOk =
        selectedCategory === 'الكل' ||
        art.categories.includes(selectedCategory);
      if (!catOk) continue;
      if (!trimmed) {
        matches.push({ art, score: 0 });
        continue;
      }
      const titleLower = art.title.toLowerCase();
      const kwList = (art.keywords || []).map((k) => k.toLowerCase());
      const blob = [
        art.title,
        art.shortDescription,
        ...(art.keywords || []),
        ...art.leadParagraphs,
        ...art.sections.flatMap((s) => [
          s.title,
          ...s.paragraphs,
          ...(s.bullets || []),
        ]),
        ...(art.infobox?.rows.flatMap((r) => [r.label, r.value]) || []),
        ...art.references.map((r) => r.text),
        ...art.categories,
        ...art.portals,
        WIKI_SITE_INFO.siteName,
        WIKI_SITE_INFO.fullName,
      ]
        .join(' ')
        .toLowerCase();
      if (!blob.includes(trimmed)) continue;

      let score = 10;
      if (titleLower === trimmed) score = 100;
      else if (titleLower.includes(trimmed)) score = 70;
      else if (kwList.some((k) => k === trimmed)) score = 60;
      else if (kwList.some((k) => k.includes(trimmed))) score = 45;
      else if (art.shortDescription.toLowerCase().includes(trimmed)) score = 30;
      matches.push({ art, score });
    }
    if (trimmed) {
      matches.sort((a, b) => b.score - a.score);
    }
    return matches.map((m) => m.art);
  }, [articles, trimmed, selectedCategory]);

  const exactExists =
    trimmed.length > 0 &&
    articles.some((a) => a.title.toLowerCase() === trimmed);

  return (
    <div className="space-y-5">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem] font-normal">
          نتائج البحث
        </h1>
        <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
          {WIKI_SITE_INFO.fullName} — {WIKI_SITE_INFO.tagline} ({articles.length.toLocaleString('en-US')} مقالة موثقة)
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onNavigate({ view: 'search', query: input.trim() });
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#72777d] absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="ابحث في العناوين والكلمات المفتاحية والنصوص والمصادر..."
            className="w-full h-9 pr-9 pl-3 text-sm bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label="تصفية حسب التصنيف"
          className="h-9 px-3 text-sm bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
        >
          <option value="الكل">جميع التصنيفات</option>
          {WIKI_CATEGORIES.filter((c) => !c.parentCategory).map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-9 px-5 text-sm font-semibold bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded-[2px] cursor-pointer"
        >
          بحث
        </button>
      </form>

      {/* Quick Core Keywords Strip */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#54595d] dark:text-[#a2a9b1]">
        <span className="font-semibold text-[#202122] dark:text-[#eaecf0]">
          كلمات مفتاحية شائعة:
        </span>
        {WIKI_SITE_INFO.coreKeywords.slice(0, 8).map((kw, idx) => (
          <React.Fragment key={kw}>
            <button
              type="button"
              onClick={() => {
                setInput(kw);
                onNavigate({ view: 'search', query: kw });
              }}
              className="wiki-link cursor-pointer"
            >
              {kw}
            </button>
            {idx < 7 && (
              <span aria-hidden="true" className="text-[#a2a9b1]">
                ·
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {input.trim() && !exactExists && (
        <div className="p-3 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-sm">
          يمكنك إنشاء المقالة{' '}
          <button
            type="button"
            onClick={() =>
              onNavigate({
                view: 'create_article',
                initialTitle: input.trim(),
              })
            }
            className="wiki-redlink font-semibold"
          >
            «{input.trim()}»
          </button>{' '}
          في ويكي فيلي مباشرة.
        </div>
      )}

      <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
        عرض {results.length.toLocaleString('en-US')} نتيجة
      </div>

      <ul className="divide-y divide-[#eaecf0] dark:divide-[#272c33]">
        {results.map((art) => (
          <li key={art.slug} className="py-3.5 space-y-1.5">
            <a
              href={routeToUrl({ view: 'article', slug: art.slug })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  onNavigate({ view: 'article', slug: art.slug })
                )
              }
              className="wiki-link text-base font-semibold block text-right"
            >
              {art.title}
            </a>
            <p className="text-sm text-[#202122] dark:text-[#eaecf0] line-clamp-2">
              {art.shortDescription} —{' '}
              {art.leadParagraphs[0]
                .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
                .replace(/'''|''|\[\[|\]\]|\[\d+\]/g, '')
                .slice(0, 180)}
              ...
            </p>
            {art.keywords && art.keywords.length > 0 && (
              <div className="text-[11.5px] text-[#54595d] dark:text-[#a2a9b1] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="font-medium text-[#202122] dark:text-[#d6dade]">
                  كلمات مفتاحية:
                </span>
                {art.keywords.slice(0, 6).map((kw, kIdx) => (
                  <React.Fragment key={kw}>
                    <button
                      type="button"
                      onClick={() => {
                        setInput(kw);
                        onNavigate({ view: 'search', query: kw });
                      }}
                      className="wiki-link cursor-pointer"
                    >
                      {kw}
                    </button>
                    {kIdx < Math.min(art.keywords!.length, 6) - 1 && (
                      <span aria-hidden="true" className="text-[#a2a9b1]">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            )}
            <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] flex flex-wrap gap-x-2 tabular-nums">
              <span>
                {(art.revisions[0]?.sizeBytes || 0).toLocaleString('en-US')}{' '}
                بايت
              </span>
              <span aria-hidden="true">·</span>
              <span>{art.references.length} مصادر</span>
              <span aria-hidden="true">·</span>
              <span>آخر تعديل: {art.lastModified}</span>
              <span aria-hidden="true">·</span>
              <span>{art.categories.slice(0, 2).join(' / ')}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ===================== RECENT CHANGES ===================== */
export const RecentChangesView: React.FC<{
  changes: RecentChangeEntry[];
  onNavigate: (route: WikiRoute) => void;
}> = ({ changes, onNavigate }) => {
  const [hideMinor, setHideMinor] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);

  const filtered = changes.filter((c) => {
    if (hideMinor && c.minor) return false;
    if (onlyNew && !c.isNew) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem] font-normal">
          أحدث التغييرات
        </h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
          تابع أحدث التعديلات والصفحات الجديدة والنقاشات في الموسوعة
        </div>
      </header>

      <div className="p-3 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] flex flex-wrap items-center gap-5 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={hideMinor}
            onChange={(e) => setHideMinor(e.target.checked)}
            className="accent-[#3366cc]"
          />
          <span>إخفاء التعديلات الطفيفة (ط)</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyNew}
            onChange={(e) => setOnlyNew(e.target.checked)}
            className="accent-[#3366cc]"
          />
          <span>إظهار الصفحات الجديدة فقط (ج)</span>
        </label>
      </div>

      <ul className="divide-y divide-[#eaecf0] dark:divide-[#272c33] border-t border-b border-[#eaecf0] dark:border-[#272c33] text-[13px]">
        {filtered.map((rc) => (
          <li
            key={rc.id}
            className="py-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1"
          >
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  view: 'article',
                  slug: rc.articleSlug,
                  tab: 'history',
                })
              }
              className="wiki-link text-xs"
            >
              (تاريخ)
            </button>
            {rc.isNew && (
              <strong
                title="صفحة جديدة"
                className="text-xs text-[#14866d] dark:text-[#2ab896]"
              >
                ج
              </strong>
            )}
            {rc.minor && (
              <strong
                title="تعديل طفيف"
                className="text-xs text-[#54595d] dark:text-[#a2a9b1]"
              >
                ط
              </strong>
            )}
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  view: 'article',
                  slug: rc.articleSlug,
                  tab: rc.namespace === 'نقاش' ? 'talk' : 'read',
                })
              }
              className="wiki-link font-semibold"
            >
              {rc.namespace === 'نقاش'
                ? `نقاش:${rc.articleTitle}`
                : rc.articleTitle}
            </button>
            <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
              {rc.timestamp}
            </span>
            <span
              dir="ltr"
              className={`text-xs font-semibold tabular-nums ${
                rc.deltaBytes >= 0
                  ? 'text-[#14866d] dark:text-[#2ab896]'
                  : 'text-[#d33] dark:text-[#ff6b6b]'
              }`}
            >
              ({rc.deltaBytes >= 0 ? `+${rc.deltaBytes}` : rc.deltaBytes})
            </span>
            <span aria-hidden="true" className="text-[#a2a9b1]">
              ·
            </span>
            <button
              type="button"
              onClick={() =>
                onNavigate({ view: 'contributions', username: rc.author })
              }
              className="wiki-link"
            >
              {rc.author}
            </button>
            <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] italic">
              ({rc.summary})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

/* ===================== WATCHLIST PAGE ===================== */
export const WatchlistView: React.FC<{
  currentUser: WikiUserAccount | null;
  articles: WikiArticle[];
  onToggleWatch: (slug: string) => void;
  onNavigate: (route: WikiRoute) => void;
}> = ({ currentUser, articles, onToggleWatch, onNavigate }) => {
  if (!currentUser) {
    return (
      <div className="space-y-4">
        <h1 className="font-wiki-serif text-[1.9rem] pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
          قائمة المراقبة
        </h1>
        <p className="text-sm text-[#54595d] dark:text-[#a2a9b1]">
          يجب{' '}
          <button
            type="button"
            onClick={() =>
              onNavigate({ view: 'login', returnTo: { view: 'watchlist' } })
            }
            className="wiki-link font-semibold"
          >
            تسجيل الدخول
          </button>{' '}
          أو{' '}
          <button
            type="button"
            onClick={() =>
              onNavigate({ view: 'register', returnTo: { view: 'watchlist' } })
            }
            className="wiki-link font-semibold"
          >
            إنشاء حساب
          </button>{' '}
          لعرض قائمة المراقبة الخاصة بك.
        </p>
      </div>
    );
  }

  const watchedArticles = articles.filter((a) =>
    currentUser.watchlist.includes(a.slug)
  );

  return (
    <div className="space-y-4">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem]">قائمة المراقبة</h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1 tabular-nums">
          لديك {watchedArticles.length} صفحة في قائمة المراقبة
        </div>
      </header>

      {watchedArticles.length === 0 ? (
        <div className="p-5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] text-sm text-[#54595d] dark:text-[#a2a9b1]">
          قائمة المراقبة فارغة حالياً. اضغط على أيقونة النجمة أعلى أي مقالة لإضافتها هنا.
        </div>
      ) : (
        <ul className="divide-y divide-[#eaecf0] dark:divide-[#272c33] border-t border-b border-[#eaecf0] dark:border-[#272c33] text-sm">
          {watchedArticles.map((art) => (
            <li
              key={art.slug}
              className="py-3 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ view: 'article', slug: art.slug })
                  }
                  className="wiki-link font-semibold"
                >
                  {art.title}
                </button>
                <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
                  آخر تعديل: {art.lastModified} ·{' '}
                  {art.revisions[0]?.summary || ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleWatch(art.slug)}
                className="flex items-center gap-1 text-xs text-[#54595d] hover:text-[#d33] cursor-pointer"
              >
                <Star className="w-3.5 h-3.5 fill-[#3366cc] text-[#3366cc]" />
                <span>إزالة المراقبة</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ===================== USER CONTRIBUTIONS ===================== */
export const ContributionsView: React.FC<{
  username: string;
  changes: RecentChangeEntry[];
  onNavigate: (route: WikiRoute) => void;
}> = ({ username, changes, onNavigate }) => {
  const userChanges = changes.filter((c) => c.author === username);

  return (
    <div className="space-y-4">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem]">
          مساهمات المستخدم: {username}
        </h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1 tabular-nums">
          إجمالي التعديلات المسجلة: {userChanges.length}
        </div>
      </header>

      {userChanges.length === 0 ? (
        <div className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] text-sm text-[#54595d] dark:text-[#a2a9b1]">
          لا توجد تعديلات مسجلة بعد لهذا المستخدم. يمكنك تعديل أي مقالة أو إنشاء مقالة جديدة لتظهر هنا مباشرة.
        </div>
      ) : (
        <ul className="divide-y divide-[#eaecf0] dark:divide-[#272c33] text-[13px]">
          {userChanges.map((rc) => (
            <li
              key={rc.id}
              className="py-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1"
            >
              <span className="tabular-nums text-[#54595d] dark:text-[#a2a9b1]">
                {rc.timestamp}
              </span>
              <button
                type="button"
                onClick={() =>
                  onNavigate({
                    view: 'article',
                    slug: rc.articleSlug,
                    tab: rc.namespace === 'نقاش' ? 'talk' : 'read',
                  })
                }
                className="wiki-link font-semibold"
              >
                {rc.namespace === 'نقاش'
                  ? `نقاش:${rc.articleTitle}`
                  : rc.articleTitle}
              </button>
              <span
                dir="ltr"
                className={`text-xs font-semibold tabular-nums ${
                  rc.deltaBytes >= 0 ? 'text-[#14866d]' : 'text-[#d33]'
                }`}
              >
                ({rc.deltaBytes >= 0 ? `+${rc.deltaBytes}` : rc.deltaBytes})
              </span>
              <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] italic">
                ({rc.summary})
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ===================== CREATE NEW ARTICLE ===================== */
export const CreateArticleView: React.FC<{
  initialTitle?: string;
  articles: WikiArticle[];
  articleLookup: Map<string, WikiArticle>;
  onCreate: (data: {
    title: string;
    shortDescription: string;
    categories: string[];
    infoboxSubtitle: string;
    wikitext: string;
  }) => string | null;
  onNavigate: (route: WikiRoute) => void;
}> = ({ initialTitle = '', articles, articleLookup, onCreate, onNavigate }) => {
  const [title, setTitle] = useState(initialTitle);
  const [shortDesc, setShortDesc] = useState('');
  const [infoboxSub, setInfoboxSub] = useState('');
  const [selectedCats, setSelectedCats] = useState<string[]>([
    'التاريخ والجذور',
  ]);
  const [body, setBody] = useState(
    `'''${initialTitle || 'عنوان المقالة'}''' هو موضوع موسوعي يتصل بـ[[الكرد الفيليون|الكرد الفيليين]] ...\n\n== الخلفية التاريخية ==\n\nاكتب تفاصيل موثقة حول الموضوع هنا، ويمكنك الربط بمقالات أخرى مثل [[خانقين]] أو [[جبال زاغروس]].\n\n== الأهمية والتأثير ==\n\n* نقطة رئيسية أولى\n* نقطة رئيسية ثانية`
  );
  const [error, setError] = useState<string | null>(null);

  const toggleCat = (catName: string) => {
    setSelectedCats((prev) =>
      prev.includes(catName)
        ? prev.filter((c) => c !== catName)
        : [...prev, catName]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('يرجى إدخال عنوان المقالة.');
      return;
    }
    if (!body.trim()) {
      setError('يرجى كتابة نص المقالة قبل النشر.');
      return;
    }
    const err = onCreate({
      title: title.trim(),
      shortDescription: shortDesc.trim() || `مقالة موسوعية حول ${title.trim()}`,
      categories:
        selectedCats.length > 0 ? selectedCats : ['التاريخ والجذور'],
      infoboxSubtitle: infoboxSub.trim(),
      wikitext: body.trim(),
    });
    if (err) setError(err);
  };

  return (
    <div className="space-y-5">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem]">إنشاء مقالة جديدة</h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
          أضف مقالة جديدة إلى الموسوعة الحرة بصيغة ويكيبيديا الرسمية
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-3xl">
        {error && (
          <div className="px-3.5 py-2 text-xs bg-[#fee7e6] dark:bg-[#3d1a1a] border border-[#d33] text-[#900] dark:text-[#ff9c9c] rounded-[2px]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">
              عنوان المقالة
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: قلعة الوالي في إيلام"
              className="w-full h-9 px-3 text-sm bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              وصف موجز (يظهر في البحث)
            </label>
            <input
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="مثال: معلم تاريخي ومعماري لولاة بشتكوه الفيليين"
              className="w-full h-9 px-3 text-sm bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">
            عنوان فرعي لصندوق المعلومات (اختياري)
          </label>
          <input
            type="text"
            value={infoboxSub}
            onChange={(e) => setInfoboxSub(e.target.value)}
            placeholder="مثال: الشيخ الرئيس · طبيب وفيلسوف"
            className="w-full h-9 px-3 text-sm bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
          />
        </div>

        <div>
          <div className="text-xs font-semibold mb-1.5">
            التصنيفات الرسمية (اختر تصنيفاً أو أكثر):
          </div>
          <div className="flex flex-wrap gap-2">
            {WIKI_CATEGORIES.filter((c) => !c.parentCategory).map((c) => {
              const active = selectedCats.includes(c.name);
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => toggleCat(c.name)}
                  className={`px-2.5 py-1 text-xs rounded-[2px] border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#eaf3ff] dark:bg-[#1b2838] border-[#3366cc] text-[#2a4b8d] dark:text-[#8fb8ff] font-semibold'
                      : 'bg-[#f8f9fa] dark:bg-[#181e24] border-[#c8ccd1] dark:border-[#3a3d42] text-[#202122] dark:text-[#eaecf0]'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <VisualArticleTemplateEditor
          articleTitle={title}
          shortDescription={shortDesc}
          infoboxSubtitle={infoboxSub}
          selectedCategories={selectedCats}
          articles={articles}
          articleLookup={articleLookup}
          value={body}
          onChange={setBody}
          onSelectPresetCategories={(cats) => setSelectedCats(cats)}
        />

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded-[2px] cursor-pointer"
          >
            نشر المقالة
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'main' })}
            className="text-sm text-[#54595d] hover:underline cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </form>
    </div>
  );
};

/* ===================== PREFERENCES & HELP ===================== */
export const PreferencesView: React.FC<{
  currentUser: WikiUserAccount | null;
  appearance: AppearanceSettings;
  onChangeAppearance: (next: AppearanceSettings) => void;
  onNavigate: (route: WikiRoute) => void;
  cookieConsent?: CookieConsentPreferences | null;
  onOpenCookieSettings?: () => void;
}> = ({
  currentUser,
  appearance,
  onChangeAppearance,
  onNavigate,
  cookieConsent,
  onOpenCookieSettings,
}) => (
  <div className="space-y-5 max-w-2xl">
    <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
      <h1 className="font-wiki-serif text-[1.9rem]">التفضيلات</h1>
    </header>

    {currentUser ? (
      <section className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2 text-sm">
        <h2 className="font-bold pb-1.5 border-b border-[#eaecf0] dark:border-[#272c33]">
          معلومات الحساب
        </h2>
        <div className="grid grid-cols-2 gap-y-2 text-xs pt-1">
          <span className="text-[#54595d] dark:text-[#a2a9b1]">اسم المستخدم:</span>
          <span className="font-semibold">{currentUser.username}</span>
          <span className="text-[#54595d] dark:text-[#a2a9b1]">تاريخ الانضمام:</span>
          <span className="tabular-nums">{currentUser.joinedAt}</span>
          <span className="text-[#54595d] dark:text-[#a2a9b1]">قائمة المراقبة:</span>
          <span className="tabular-nums">{currentUser.watchlist.length} مقالة</span>
        </div>
      </section>
    ) : (
      <p className="text-sm text-[#54595d] dark:text-[#a2a9b1]">
        يمكنك تخصيص المظهر مباشرة أدناه، أو{' '}
        <button
          type="button"
          onClick={() => onNavigate({ view: 'login' })}
          className="wiki-link font-semibold"
        >
          تسجيل الدخول
        </button>{' '}
        لحفظ التفضيلات بحسابك.
      </p>
    )}

    <section className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-4 text-sm">
      <h2 className="font-bold pb-1.5 border-b border-[#eaecf0] dark:border-[#272c33]">
        مظهر الواجهة (Vector 2022)
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block font-semibold mb-1.5">حجم النص</label>
          <select
            value={appearance.textSize}
            onChange={(e) =>
              onChangeAppearance({
                ...appearance,
                textSize: e.target.value as AppearanceSettings['textSize'],
              })
            }
            className="w-full h-9 px-2 bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
          >
            <option value="small">صغير</option>
            <option value="standard">قياسي</option>
            <option value="large">كبير</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1.5">عرض المحتوى</label>
          <select
            value={appearance.width}
            onChange={(e) =>
              onChangeAppearance({
                ...appearance,
                width: e.target.value as AppearanceSettings['width'],
              })
            }
            className="w-full h-9 px-2 bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
          >
            <option value="standard">قياسي</option>
            <option value="wide">عريض</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold mb-1.5">نظام الألوان</label>
          <select
            value={appearance.colorMode}
            onChange={(e) =>
              onChangeAppearance({
                ...appearance,
                colorMode: e.target.value as AppearanceSettings['colorMode'],
              })
            }
            className="w-full h-9 px-2 bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px]"
          >
            <option value="auto">تلقائي</option>
            <option value="light">فاتح</option>
            <option value="dark">داكن</option>
          </select>
        </div>
      </div>
    </section>

    <section className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-3 text-sm">
      <h2 className="font-bold pb-1.5 border-b border-[#eaecf0] dark:border-[#272c33]">
        ملفات تعريف الارتباط (Cookies) والخصوصية
      </h2>
      <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] leading-relaxed">
        يعتمد موقع ويكي فيلي على ملفات تعريف الارتباط لحفظ جلسة الدخول، وتفضيلات
        المظهر، وسجل آخر المقالات التي قرأتها.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="text-[#54595d] dark:text-[#a2a9b1]">
          الحالة الحالية:{' '}
          <strong className="text-[#202122] dark:text-[#eaecf0]">
            {!cookieConsent
              ? 'بانتظار اختيارك'
              : cookieConsent.preferences && cookieConsent.history
              ? 'جميع ملفات تعريف الارتباط مفعّلة'
              : cookieConsent.preferences || cookieConsent.history
              ? 'إعدادات مخصصة'
              : 'الملفات الأساسية فقط'}
          </strong>
        </div>
        {onOpenCookieSettings && (
          <button
            type="button"
            onClick={onOpenCookieSettings}
            className="px-3 py-1.5 text-xs font-semibold bg-[#3366cc] hover:bg-[#2a54a8] text-white rounded-[2px] cursor-pointer"
          >
            إدارة ملفات تعريف الارتباط
          </button>
        )}
      </div>
    </section>
  </div>
);

export const HelpPageView: React.FC<{
  onNavigate: (route: WikiRoute) => void;
}> = ({ onNavigate }) => (
  <div className="space-y-5 max-w-3xl">
    <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
      <h1 className="font-wiki-serif text-[1.9rem]">
        مساعدة:محتويات — دليل التصفح والتحرير
      </h1>
    </header>

    <div className="space-y-4 text-sm leading-relaxed">
      <section className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2">
        <h2 className="font-wiki-serif text-lg font-bold">
          1. التصفح والبحث والتصنيفات
        </h2>
        <p>
          استخدم شريط البحث العلوي للوصول الفوري إلى أي مقالة مع الاقتراحات الحية، أو تصفح{' '}
          <button
            type="button"
            onClick={() => onNavigate({ view: 'portals_index' })}
            className="wiki-link"
          >
            البوابات الرسمية الثمانية
          </button>{' '}
          و{' '}
          <button
            type="button"
            onClick={() => onNavigate({ view: 'categories_index' })}
            className="wiki-link"
          >
            شجرة التصنيفات
          </button>
          .
        </p>
      </section>

      <section className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2">
        <h2 className="font-wiki-serif text-lg font-bold">
          2. تحرير المقالات وصيغة ويكي
        </h2>
        <p>
          انقر على تبويب <strong>عدّل</strong> أو <strong>عدّل المصدر</strong> أعلى أي مقالة. يدعم المحرر صيغة ويكيبيديا الرسمية:
        </p>
        <ul className="list-disc pr-6 space-y-1 text-xs font-wiki-mono">
          <li>[[عنوان المقالة]] → وصلة داخلية لمقالة أخرى</li>
          <li>&apos;&apos;&apos;نص عريض&apos;&apos;&apos; و &apos;&apos;نص مائل&apos;&apos;</li>
          <li>== عنوان قسم رئيسي == و === عنوان فرعي ===</li>
          <li>* عنصر في قائمة نقطية</li>
        </ul>
      </section>

      <section className="p-4 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2">
        <h2 className="font-wiki-serif text-lg font-bold">
          3. التسجيل وقائمة المراقبة وتاريخ الصفحة
        </h2>
        <p>
          قم بـ{' '}
          <button
            type="button"
            onClick={() => onNavigate({ view: 'register' })}
            className="wiki-link"
          >
            إنشاء حساب جديد
          </button>{' '}
          لإضافة المقالات إلى قائمة المراقبة ومقارنة الفروق بين المراجعات في تبويب <strong>تاريخ</strong> والمشاركة في صفحات <strong>النقاش</strong>.
        </p>
      </section>
    </div>
  </div>
);
