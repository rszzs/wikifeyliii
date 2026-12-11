import React, { useMemo, useState } from 'react';
import {
  MAIN_PAGE_DID_YOU_KNOW,
  MAIN_PAGE_IN_THE_NEWS,
  MAIN_PAGE_ON_THIS_DAY,
  MAIN_PAGE_PICTURE_OF_THE_DAY,
  WIKIMEDIA_SISTER_PROJECTS,
  WIKI_CATEGORIES,
  WIKI_PORTALS,
} from '../data/wikiData';
import { WikiArticle, WikiRoute } from '../types/wiki';
import { InlineWikiText } from '../utils/wikiParser';
import { handleSpaLinkClick, routeToUrl } from '../utils/seoManager';
import { MainPageDateBar } from './WikiCalendarWidget';

interface MainPageViewProps {
  articles: WikiArticle[];
  articleLookup: Map<string, WikiArticle>;
  onNavigate: (route: WikiRoute) => void;
  onCreateRedLink: (title: string) => void;
}

export const MainPageView: React.FC<MainPageViewProps> = ({
  articles,
  articleLookup,
  onNavigate,
  onCreateRedLink,
}) => {
  const [selectedPortalFilter, setSelectedPortalFilter] =
    useState<string>('الكل');

  const featuredArticle =
    articleLookup.get('الكرد_الفيليون') || articles[0];
  const goodArticle = articleLookup.get('خانقين') || articles[1] || articles[0];

  const baseArticleCount = 4812 + articles.length;

  const portalArticlesMap = useMemo(() => {
    const map = new Map<string, WikiArticle[]>();
    for (const portal of WIKI_PORTALS) {
      const list = articles.filter(
        (a) =>
          a.portals.includes(portal.name) ||
          a.categories.some((c) => portal.categories.includes(c))
      );
      map.set(portal.name, list);
    }
    return map;
  }, [articles]);

  return (
    <div className="space-y-4">
      {/* Official Main Page Namespace Tabs Strip */}
      <div className="flex items-center justify-between border-b border-[#a2a9b1] dark:border-[#3a3d42] text-[13px] pt-1">
        <div className="flex items-center gap-4">
          <span className="pb-2 font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0] -mb-[1px] whitespace-nowrap">
            الصفحة الرئيسية
          </span>
          <a
            href={routeToUrl({
              view: 'article',
              slug: 'ويكي_فيلي',
              tab: 'talk',
            })}
            rel="nofollow"
            onClick={(e) =>
              handleSpaLinkClick(e, () =>
                onNavigate({
                  view: 'article',
                  slug: 'ويكي_فيلي',
                  tab: 'talk',
                })
              )
            }
            className="pb-2 wiki-link whitespace-nowrap"
          >
            نقاش
          </a>
        </div>

        <div className="flex items-center gap-4">
          <span className="pb-2 font-semibold text-[#202122] dark:text-[#eaecf0] border-b-2 border-[#202122] dark:border-[#eaecf0] -mb-[1px] whitespace-nowrap">
            اقرأ
          </span>
          <a
            href={routeToUrl({ view: 'create_article' })}
            rel="nofollow"
            onClick={(e) =>
              handleSpaLinkClick(e, () =>
                onNavigate({ view: 'create_article' })
              )
            }
            className="pb-2 wiki-link whitespace-nowrap hidden sm:inline"
          >
            إنشاء مقالة
          </a>
          <a
            href={routeToUrl({ view: 'recent_changes' })}
            onClick={(e) =>
              handleSpaLinkClick(e, () =>
                onNavigate({ view: 'recent_changes' })
              )
            }
            className="pb-2 wiki-link whitespace-nowrap"
          >
            أحدث التغييرات
          </a>
        </div>
      </div>

      {/* Official Wikipedia-Style Welcome Banner for WikiFeylien */}
      <section className="bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] px-4 sm:px-6 py-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="font-wiki-serif text-2xl sm:text-[1.75rem] font-bold text-[#202122] dark:text-[#eaecf0] leading-snug">
              مرحباً بكم في{' '}
              <a
                href={routeToUrl({ view: 'article', slug: 'ويكي_فيلي' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'article', slug: 'ويكي_فيلي' })
                  )
                }
                className="wiki-link font-wiki-serif"
              >
                ويكي فيلي
              </a>
            </h1>
            <p className="text-sm text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
              الموسوعة الحرة الخاصة بالكرد الفيليين — لتوثيق التاريخ واللغة والجغرافيا والأعلام والتراث.
            </p>
          </div>

          <div className="text-xs sm:text-sm text-[#54595d] dark:text-[#a2a9b1] md:text-left space-y-1">
            <div>
              يوجد الآن{' '}
              <a
                href={routeToUrl({ view: 'categories_index' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'categories_index' })
                  )
                }
                className="wiki-link font-semibold tabular-nums"
              >
                {baseArticleCount.toLocaleString('en-US')}
              </a>{' '}
              مقالة ومدخل في ويكي فيلي
            </div>
            <div className="flex flex-wrap md:justify-end items-center gap-x-2 gap-y-1 text-xs">
              <a
                href={routeToUrl({ view: 'portals_index' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'portals_index' })
                  )
                }
                className="wiki-link"
              >
                البوابات
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={routeToUrl({ view: 'categories_index' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'categories_index' })
                  )
                }
                className="wiki-link"
              >
                التصنيفات
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={routeToUrl({ view: 'create_article' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'create_article' })
                  )
                }
                className="wiki-link"
              >
                إنشاء مقالة
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={routeToUrl({ view: 'help' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () => onNavigate({ view: 'help' }))
                }
                className="wiki-link"
              >
                مساعدة
              </a>
            </div>
          </div>
        </div>

        {/* Official Top Portal Directory Strip */}
        <nav
          aria-label="بوابات المواضيع الرئيسية"
          className="mt-3 pt-3 border-t border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs sm:text-[13px]"
        >
          <span className="font-semibold text-[#54595d] dark:text-[#a2a9b1]">
            تصفح المواضيع:
          </span>
          {WIKI_PORTALS.map((portal, idx) => (
            <React.Fragment key={portal.name}>
              <a
                href={routeToUrl({ view: 'portal', name: portal.name })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'portal', name: portal.name })
                  )
                }
                className="wiki-link whitespace-nowrap"
              >
                {portal.name}
              </a>
              {idx < WIKI_PORTALS.length - 1 && (
                <span
                  aria-hidden="true"
                  className="text-[#a2a9b1] dark:text-[#54595d]"
                >
                  ·
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>
      </section>

      {/* Hijri, Gregorian & Lunar/Nowruzi Calendar directly beneath the Welcome Banner */}
      <MainPageDateBar onNavigate={onNavigate} />

      {/* Official Two-Column Arabic Wikipedia Main Page Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Column 1 (Start / Right in RTL): Featured Article, Good Article, On This Day */}
        <div className="space-y-4">
          {/* Today's Featured Article */}
          <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
            <header className="px-4 py-2 bg-[#eaf3ff] dark:bg-[#1b2838] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between">
              <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                مقالة اليوم المختارة
              </h2>
              <a
                href={routeToUrl({ view: 'article', slug: featuredArticle.slug })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'article', slug: featuredArticle.slug })
                  )
                }
                className="wiki-link text-xs"
              >
                اقرأ المقالة كاملة
              </a>
            </header>

            <div className="p-4 text-[14.5px] leading-relaxed">
              {featuredArticle.infobox?.image && (
                <figure className="sm:float-left sm:mr-4 mb-3 sm:w-44">
                  <a
                    href={routeToUrl({ view: 'article', slug: featuredArticle.slug })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({ view: 'article', slug: featuredArticle.slug })
                      )
                    }
                    className="block w-full cursor-pointer border border-[#c8ccd1] dark:border-[#3a3d42] bg-[#f8f9fa] dark:bg-[#181e24] p-1"
                  >
                    <img
                      src={featuredArticle.infobox.image}
                      alt={featuredArticle.infobox.imageAlt || featuredArticle.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-32 object-cover"
                    />
                  </a>
                  <figcaption className="text-[11px] text-[#54595d] dark:text-[#a2a9b1] mt-1 leading-snug">
                    {featuredArticle.infobox.imageCaption}
                  </figcaption>
                </figure>
              )}

              <p className="mb-2.5 text-[#202122] dark:text-[#eaecf0]">
                <InlineWikiText
                  text={featuredArticle.leadParagraphs[0]}
                  articleLookup={articleLookup}
                  onNavigateArticle={(slug) =>
                    onNavigate({ view: 'article', slug })
                  }
                  onCreateRedLink={onCreateRedLink}
                />
              </p>
              {featuredArticle.leadParagraphs[1] && (
                <p className="text-[#202122] dark:text-[#eaecf0]">
                  <InlineWikiText
                    text={featuredArticle.leadParagraphs[1]}
                    articleLookup={articleLookup}
                    onNavigateArticle={(slug) =>
                      onNavigate({ view: 'article', slug })
                    }
                    onCreateRedLink={onCreateRedLink}
                  />
                </p>
              )}

              <div className="clear-both pt-3 mt-3 border-t border-[#eaecf0] dark:border-[#272c33] flex flex-wrap items-center justify-between gap-2 text-xs">
                <a
                  href={routeToUrl({ view: 'article', slug: featuredArticle.slug })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'article', slug: featuredArticle.slug })
                    )
                  }
                  className="wiki-link font-semibold"
                >
                  تابع القراءة ←
                </a>
                <div className="flex items-center gap-2 text-[#54595d] dark:text-[#a2a9b1]">
                  <span>مختارات أخرى:</span>
                  <a
                    href={routeToUrl({
                      view: 'article',
                      slug: 'العشائر_والقبائل_الكردية_الفيلية',
                    })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({
                          view: 'article',
                          slug: 'العشائر_والقبائل_الكردية_الفيلية',
                        })
                      )
                    }
                    className="wiki-link"
                  >
                    العشائر والقبائل الفيلية
                  </a>
                  <span>·</span>
                  <a
                    href={routeToUrl({
                      view: 'article',
                      slug: 'أعلام_وشخصيات_كردية_فيلية',
                    })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({
                          view: 'article',
                          slug: 'أعلام_وشخصيات_كردية_فيلية',
                        })
                      )
                    }
                    className="wiki-link"
                  >
                    الشخصيات والأعلام
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* Featured Good Article */}
          <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
            <header className="px-4 py-2 bg-[#eaf5f1] dark:bg-[#162724] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between">
              <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                مقالة جيدة
              </h2>
              <a
                href={routeToUrl({ view: 'article', slug: goodArticle.slug })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'article', slug: goodArticle.slug })
                  )
                }
                className="wiki-link text-xs"
              >
                اقرأ المقالة
              </a>
            </header>

            <div className="p-4 text-[14.5px] leading-relaxed">
              {goodArticle.infobox?.image && (
                <figure className="sm:float-left sm:mr-4 mb-3 sm:w-40">
                  <a
                    href={routeToUrl({ view: 'article', slug: goodArticle.slug })}
                    onClick={(e) =>
                      handleSpaLinkClick(e, () =>
                        onNavigate({ view: 'article', slug: goodArticle.slug })
                      )
                    }
                    className="block w-full cursor-pointer border border-[#c8ccd1] dark:border-[#3a3d42] bg-[#f8f9fa] dark:bg-[#181e24] p-1"
                  >
                    <img
                      src={goodArticle.infobox.image}
                      alt={goodArticle.infobox.imageAlt || goodArticle.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-28 object-cover"
                    />
                  </a>
                </figure>
              )}
              <p className="text-[#202122] dark:text-[#eaecf0]">
                <InlineWikiText
                  text={goodArticle.leadParagraphs[0]}
                  articleLookup={articleLookup}
                  onNavigateArticle={(slug) =>
                    onNavigate({ view: 'article', slug })
                  }
                  onCreateRedLink={onCreateRedLink}
                />
              </p>
              <div className="clear-both pt-2.5 mt-2.5 border-t border-[#eaecf0] dark:border-[#272c33] flex items-center justify-between text-xs">
                <a
                  href={routeToUrl({ view: 'article', slug: goodArticle.slug })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'article', slug: goodArticle.slug })
                    )
                  }
                  className="wiki-link font-semibold"
                >
                  تابع القراءة ←
                </a>
                <a
                  href={routeToUrl({ view: 'article', slug: 'الشعر_والأدب_الفيلي' })}
                  onClick={(e) =>
                    handleSpaLinkClick(e, () =>
                      onNavigate({ view: 'article', slug: 'الشعر_والأدب_الفيلي' })
                    )
                  }
                  className="wiki-link"
                >
                  الشعر والأدب الفيلي
                </a>
              </div>
            </div>
          </section>

          {/* On This Day */}
          <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
            <header className="px-4 py-2 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between">
              <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                محطات في الذاكرة الفيلية
              </h2>
              <span className="text-xs text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
                تسلسل تاريخي
              </span>
            </header>

            <div className="p-4 text-[14px] leading-relaxed">
              <ul className="list-disc pr-5 space-y-2 text-[#202122] dark:text-[#eaecf0]">
                {MAIN_PAGE_ON_THIS_DAY.map((item) => (
                  <li key={item.year}>
                    <strong className="tabular-nums font-semibold">
                      {item.year}
                    </strong>{' '}
                    –{' '}
                    <InlineWikiText
                      text={item.text}
                      articleLookup={articleLookup}
                      onNavigateArticle={(slug) =>
                        onNavigate({ view: 'article', slug })
                      }
                      onCreateRedLink={onCreateRedLink}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Column 2 (End / Left in RTL): In The News, Did You Know, Categories Directory */}
        <div className="space-y-4">
          {/* In The News */}
          <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
            <header className="px-4 py-2 bg-[#f3f4f8] dark:bg-[#1c212c] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between">
              <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                في الأخبار والأحداث الجارية
              </h2>
              <a
                href={routeToUrl({ view: 'recent_changes' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'recent_changes' })
                  )
                }
                className="wiki-link text-xs"
              >
                أحدث التحديثات
              </a>
            </header>

            <div className="p-4 text-[14px] leading-relaxed">
              <ul className="list-disc pr-5 space-y-2.5 text-[#202122] dark:text-[#eaecf0]">
                {MAIN_PAGE_IN_THE_NEWS.map((news, idx) => (
                  <li key={idx}>
                    <InlineWikiText
                      text={news}
                      articleLookup={articleLookup}
                      onNavigateArticle={(slug) =>
                        onNavigate({ view: 'article', slug })
                      }
                      onCreateRedLink={onCreateRedLink}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Did You Know */}
          <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
            <header className="px-4 py-2 bg-[#f5f3fa] dark:bg-[#211d2b] border-b border-[#c8ccd1] dark:border-[#3a3d42]">
              <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                هل تعلم...
              </h2>
            </header>

            <div className="p-4 text-[14px] leading-relaxed">
              <ul className="list-disc pr-5 space-y-2.5 text-[#202122] dark:text-[#eaecf0]">
                {MAIN_PAGE_DID_YOU_KNOW.map((fact, idx) => (
                  <li key={idx}>
                    <InlineWikiText
                      text={fact}
                      articleLookup={articleLookup}
                      onNavigateArticle={(slug) =>
                        onNavigate({ view: 'article', slug })
                      }
                      onCreateRedLink={onCreateRedLink}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Official Categories & Portals Arrangement Box */}
          <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
            <header className="px-4 py-2 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between">
              <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
                أبواب وتصنيفات ويكي فيلي
              </h2>
              <a
                href={routeToUrl({ view: 'categories_index' })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'categories_index' })
                  )
                }
                className="wiki-link text-xs"
              >
                شجرة التصنيفات الكاملة
              </a>
            </header>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5 text-[13.5px]">
              {WIKI_PORTALS.map((portal) => {
                const catObj = WIKI_CATEGORIES.find(
                  (c) => c.name === portal.name
                );
                const portalCount =
                  portalArticlesMap.get(portal.name)?.length || 0;
                return (
                  <div
                    key={portal.name}
                    className="pb-2.5 border-b border-[#eaecf0] dark:border-[#272c33] last:border-b-0"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <a
                        href={routeToUrl({ view: 'portal', name: portal.name })}
                        onClick={(e) =>
                          handleSpaLinkClick(e, () =>
                            onNavigate({ view: 'portal', name: portal.name })
                          )
                        }
                        className="wiki-link font-semibold text-sm text-right"
                      >
                        {portal.name}
                      </a>
                      <span className="text-[11px] text-[#54595d] dark:text-[#a2a9b1] tabular-nums shrink-0">
                        ({portalCount} مقالة)
                      </span>
                    </div>
                    <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1 flex flex-wrap gap-x-1.5 gap-y-0.5">
                      {(catObj?.subcategories || []).map((sub, i) => (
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
                          {i < (catObj?.subcategories.length || 0) - 1 && (
                            <span aria-hidden="true">·</span>
                          )}
                        </React.Fragment>
                      ))}
                      {(!catObj || catObj.subcategories.length === 0) && (
                        <span>{portal.subtitle}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Full-Width Official Picture of the Day */}
      <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
        <header className="px-4 py-2 bg-[#faf4ea] dark:bg-[#262119] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between">
          <h2 className="font-wiki-serif text-[1.15rem] font-bold text-[#202122] dark:text-[#eaecf0]">
            صورة اليوم المختارة
          </h2>
          <a
            href={routeToUrl({
              view: 'article',
              slug: MAIN_PAGE_PICTURE_OF_THE_DAY.targetSlug,
            })}
            onClick={(e) =>
              handleSpaLinkClick(e, () =>
                onNavigate({
                  view: 'article',
                  slug: MAIN_PAGE_PICTURE_OF_THE_DAY.targetSlug,
                })
              )
            }
            className="wiki-link text-xs"
          >
            المقالة المرتبطة
          </a>
        </header>

        <div className="p-4 flex flex-col md:flex-row gap-5 items-center">
          <a
            href={routeToUrl({
              view: 'article',
              slug: MAIN_PAGE_PICTURE_OF_THE_DAY.targetSlug,
            })}
            onClick={(e) =>
              handleSpaLinkClick(e, () =>
                onNavigate({
                  view: 'article',
                  slug: MAIN_PAGE_PICTURE_OF_THE_DAY.targetSlug,
                })
              )
            }
            className="block w-full md:w-[420px] shrink-0 border border-[#c8ccd1] dark:border-[#3a3d42] bg-[#f8f9fa] dark:bg-[#181e24] p-1.5 cursor-pointer"
          >
            <img
              src={MAIN_PAGE_PICTURE_OF_THE_DAY.image}
              alt={MAIN_PAGE_PICTURE_OF_THE_DAY.alt}
              referrerPolicy="no-referrer"
              className="w-full aspect-video object-cover"
            />
          </a>

          <div className="space-y-2 text-[14.5px] leading-relaxed">
            <h3 className="font-semibold text-[#202122] dark:text-[#eaecf0]">
              {MAIN_PAGE_PICTURE_OF_THE_DAY.title}
            </h3>
            <p className="text-[#202122] dark:text-[#eaecf0]">
              <InlineWikiText
                text={MAIN_PAGE_PICTURE_OF_THE_DAY.caption}
                articleLookup={articleLookup}
                onNavigateArticle={(slug) =>
                  onNavigate({ view: 'article', slug })
                }
                onCreateRedLink={onCreateRedLink}
              />
            </p>
            <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] pt-1">
              الأرشيف الجغرافي · أرشيف ويكي فيلي للوسائط ·{' '}
              <a
                href={routeToUrl({
                  view: 'category',
                  name: 'جغرافيا زاغروس وإيلام',
                })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({
                      view: 'category',
                      name: 'جغرافيا زاغروس وإيلام',
                    })
                  )
                }
                className="wiki-link"
              >
                تصنيف:جغرافيا زاغروس وإيلام
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Complete Portal-Distributed Index of Encyclopedia Articles */}
      <section className="bg-white dark:bg-[#14191f] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px]">
        <header className="px-4 py-2 bg-[#f8f9fa] dark:bg-[#1d232a] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-wiki-serif text-[1.1rem] font-bold text-[#202122] dark:text-[#eaecf0]">
            محتويات ومقالات ويكي فيلي موزعة على البوابات
          </h2>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#54595d] dark:text-[#a2a9b1] tabular-nums">
              {articles.length} مقالة كاملة في {WIKI_PORTALS.length} بوابات
            </span>
            <a
              href={routeToUrl({ view: 'portals_index' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  onNavigate({ view: 'portals_index' })
                )
              }
              className="wiki-link"
            >
              دليل البوابات الكامل
            </a>
          </div>
        </header>

        {/* Official Wikipedia-style Portal Filter Strip */}
        <div className="px-4 py-2.5 border-b border-[#eaecf0] dark:border-[#272c33] bg-[#fcfcfd] dark:bg-[#161c22] flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
          <button
            type="button"
            onClick={() => setSelectedPortalFilter('الكل')}
            className={`px-2 py-0.5 rounded-[2px] border cursor-pointer transition-colors ${
              selectedPortalFilter === 'الكل'
                ? 'bg-[#eaf3ff] dark:bg-[#1b2838] border-[#3366cc] text-[#202122] dark:text-[#eaecf0] font-semibold'
                : 'border-transparent wiki-link'
            }`}
          >
            جميع البوابات ({articles.length})
          </button>
          {WIKI_PORTALS.map((portal) => {
            const count = portalArticlesMap.get(portal.name)?.length || 0;
            const active = selectedPortalFilter === portal.name;
            return (
              <button
                key={portal.name}
                type="button"
                onClick={() => setSelectedPortalFilter(portal.name)}
                className={`px-2 py-0.5 rounded-[2px] border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#eaf3ff] dark:bg-[#1b2838] border-[#3366cc] text-[#202122] dark:text-[#eaecf0] font-semibold'
                    : 'border-transparent wiki-link'
                }`}
              >
                {portal.name}{' '}
                <span className="tabular-nums text-[11px] opacity-80">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Grouped Portal Articles Grid */}
        {selectedPortalFilter === 'الكل' ? (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
            {WIKI_PORTALS.map((portal) => {
              const list = portalArticlesMap.get(portal.name) || [];
              return (
                <div
                  key={portal.name}
                  className="border border-[#eaecf0] dark:border-[#272c33] bg-[#f8f9fa] dark:bg-[#181e24] rounded-[2px] p-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 pb-1.5 mb-2 border-b border-[#c8ccd1] dark:border-[#3a3d42]">
                      <a
                        href={routeToUrl({ view: 'portal', name: portal.name })}
                        onClick={(e) =>
                          handleSpaLinkClick(e, () =>
                            onNavigate({ view: 'portal', name: portal.name })
                          )
                        }
                        className="wiki-link font-wiki-serif font-bold text-sm text-right"
                      >
                        بوابة:{portal.name}
                      </a>
                      <span className="text-[11px] text-[#54595d] dark:text-[#a2a9b1] tabular-nums shrink-0">
                        {list.length} مقالة
                      </span>
                    </div>
                    <ul className="space-y-1 text-[12.5px]">
                      {list.map((art) => (
                        <li
                          key={`${portal.name}-${art.slug}`}
                          className="flex items-baseline gap-1.5"
                        >
                          <span
                            aria-hidden="true"
                            className="text-[#a2a9b1] text-[10px]"
                          >
                            ▪
                          </span>
                          <a
                            href={routeToUrl({
                              view: 'article',
                              slug: art.slug,
                            })}
                            onClick={(e) =>
                              handleSpaLinkClick(e, () =>
                                onNavigate({ view: 'article', slug: art.slug })
                              )
                            }
                            className="wiki-link text-right leading-snug"
                          >
                            {art.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
              <span className="font-semibold text-[#202122] dark:text-[#eaecf0]">
                مقالات بوابة:{selectedPortalFilter} (
                {portalArticlesMap.get(selectedPortalFilter)?.length || 0})
              </span>
              <a
                href={routeToUrl({ view: 'portal', name: selectedPortalFilter })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'portal', name: selectedPortalFilter })
                  )
                }
                className="wiki-link font-semibold"
              >
                افتح صفحة البوابة الكاملة ←
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-2.5 text-[13.5px]">
              {(portalArticlesMap.get(selectedPortalFilter) || []).map(
                (art) => (
                  <div key={art.slug} className="min-w-0">
                    <a
                      href={routeToUrl({ view: 'article', slug: art.slug })}
                      onClick={(e) =>
                        handleSpaLinkClick(e, () =>
                          onNavigate({ view: 'article', slug: art.slug })
                        )
                      }
                      className="wiki-link font-medium block text-right truncate max-w-full"
                    >
                      {art.title}
                    </a>
                    <p className="text-xs text-[#54595d] dark:text-[#a2a9b1] truncate">
                      {art.shortDescription}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </section>

      {/* Official Wikimedia Sister Projects Box */}
      <section className="bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] p-4">
        <h2 className="font-wiki-serif text-base font-bold text-[#202122] dark:text-[#eaecf0] pb-2 mb-3 border-b border-[#eaecf0] dark:border-[#272c33]">
          مشاريع شقيقة لموسوعة ويكي فيلي
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 text-xs">
          {WIKIMEDIA_SISTER_PROJECTS.map((proj) => (
            <div key={proj.name}>
              <a
                href={routeToUrl({ view: 'category', name: proj.categoryTarget })}
                onClick={(e) =>
                  handleSpaLinkClick(e, () =>
                    onNavigate({ view: 'category', name: proj.categoryTarget })
                  )
                }
                className="wiki-link font-semibold text-[13px]"
              >
                {proj.name}
              </a>
              <p className="text-[#54595d] dark:text-[#a2a9b1] mt-0.5">
                {proj.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
