import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  INITIAL_ARTICLES,
  INITIAL_RECENT_CHANGES,
} from './data/wikiData';
import {
  AppearanceSettings,
  ArticleTab,
  RecentChangeEntry,
  WikiArticle,
  WikiRoute,
  WikiUserAccount,
} from './types/wiki';
import {
  estimateBytes,
  normalizeWikiSlug,
  wikitextToLeadAndSections,
} from './utils/wikiParser';
import {
  handleSpaLinkClick,
  routeToUrl,
  updatePageSeo,
  urlToRoute,
} from './utils/seoManager';
import {
  apiLogin,
  apiLogout,
  apiRegister,
  apiSaveArticle,
  apiToggleWatch,
  fetchBootstrap,
  remoteUserToWikiAccount,
} from './utils/wikiApi';
import { WikiHeader } from './components/WikiHeader';
import {
  AppearancePanelContent,
  ArticleTocSidebar,
  MainMenuDrawer,
} from './components/WikiSidebars';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import {
  CookieConsentPreferences,
  RecentArticleCookieEntry,
  clearNonEssentialCookies,
  getAppearanceCookie,
  getCookieConsent,
  getRecentArticlesCookie,
  getSessionUserCookie,
  getUiStateCookie,
  recordRecentArticleCookie,
  saveCookieConsent,
  setAppearanceCookie,
  setSessionUserCookie,
  setUiStateCookie,
} from './utils/cookieManager';
import { MainPageView } from './components/MainPageView';
import { ArticleView } from './components/ArticleView';
import { AuthPages } from './components/AuthPages';
import {
  CategoriesIndexView,
  CategoryPageView,
  ContributionsView,
  CreateArticleView,
  HelpPageView,
  PortalPageView,
  PortalsIndexView,
  PreferencesView,
  RecentChangesView,
  SearchPageView,
  WatchlistView,
} from './components/SpecialPages';

const STORAGE_KEYS = {
  ARTICLES: 'wikifeyli_v14_articles',
  CHANGES: 'wikifeyli_v12_changes',
  ACCOUNTS: 'wikifeyli_v11_accounts',
  SESSION: 'wikifeyli_v11_session',
  APPEARANCE: 'wikifeyli_v11_appearance',
};

function formatArabicTimestamp(): string {
  const now = new Date();
  const months = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ];
  const day = String(now.getDate()).padStart(2, '0');
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}، ${hh}:${mm}`;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [storageMode, setStorageMode] = useState<'detecting' | 'mysql' | 'local'>('detecting');
  const [remoteUser, setRemoteUser] = useState<WikiUserAccount | null>(null);

  const [articles, setArticles] = useState<WikiArticle[]>(() =>
    loadJson<WikiArticle[]>(STORAGE_KEYS.ARTICLES, INITIAL_ARTICLES)
  );
  const [recentChanges, setRecentChanges] = useState<RecentChangeEntry[]>(() =>
    loadJson<RecentChangeEntry[]>(STORAGE_KEYS.CHANGES, INITIAL_RECENT_CHANGES)
  );
  const [accounts, setAccounts] = useState<WikiUserAccount[]>(() =>
    loadJson<WikiUserAccount[]>(STORAGE_KEYS.ACCOUNTS, [
      {
        username: 'محرر_فيلي',
        passwordHash: '',
        email: 'editor@wikifeyli.org',
        joinedAt: '12 مارس 2024',
        signature: 'محرر_فيلي',
        watchlist: ['الكرد_الفيليون', 'خانقين', 'ويكي_فيلي'],
      },
    ])
  );
  const [cookieConsent, setCookieConsent] =
    useState<CookieConsentPreferences | null>(() => getCookieConsent());
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);

  const [activeUsername, setActiveUsername] = useState<string | null>(
    () =>
      getSessionUserCookie() ?? loadJson<string | null>(STORAGE_KEYS.SESSION, null)
  );
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => {
    const fromCookie = getAppearanceCookie();
    if (fromCookie) return fromCookie;
    return loadJson<AppearanceSettings>(STORAGE_KEYS.APPEARANCE, {
      textSize: 'standard',
      width: 'standard',
      colorMode: 'light',
    });
  });

  const [route, setRoute] = useState<WikiRoute>(() =>
    urlToRoute(window.location.pathname, window.location.search)
  );
  const [mainMenuOpen, setMainMenuOpen] = useState(false);
  const [appearanceDrawerOpen, setAppearanceDrawerOpen] = useState(false);
  const [appearancePinned, setAppearancePinned] = useState<boolean>(
    () => getUiStateCookie()?.appearancePinned ?? true
  );
  const [tocHidden, setTocHidden] = useState<boolean>(
    () => getUiStateCookie()?.tocHidden ?? false
  );
  const [recentArticles, setRecentArticles] = useState<
    RecentArticleCookieEntry[]
  >(() => getRecentArticlesCookie());
  const [activeSectionId, setActiveSectionId] = useState('top');

  // Auto-detect Hostinger PHP/MySQL backend on mount and hydrate shared encyclopedia state
  useEffect(() => {
    let cancelled = false;
    fetchBootstrap().then((res) => {
      if (cancelled) return;
      if (res.mode === 'mysql') {
        setStorageMode('mysql');
        const dbArticles = res.articles || [];
        const dbBySlug = new Map<string, WikiArticle>();
        dbArticles.forEach((a) => dbBySlug.set(a.slug, a));

        const baseSlugs = new Set(INITIAL_ARTICLES.map((a) => a.slug));
        const brandNewFromDb = dbArticles.filter((a) => !baseSlugs.has(a.slug));
        const mergedBase = INITIAL_ARTICLES.map(
          (baseArt) => dbBySlug.get(baseArt.slug) || baseArt
        );
        setArticles([...brandNewFromDb, ...mergedBase]);

        if (res.recentChanges && res.recentChanges.length > 0) {
          const seen = new Set(res.recentChanges.map((r) => r.id));
          setRecentChanges([
            ...res.recentChanges,
            ...INITIAL_RECENT_CHANGES.filter((r) => !seen.has(r.id)),
          ]);
        } else {
          setRecentChanges(INITIAL_RECENT_CHANGES);
        }

        setRemoteUser(
          res.currentUser ? remoteUserToWikiAccount(res.currentUser) : null
        );
      } else {
        setStorageMode('local');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist locally ONLY when running in offline preview mode (MySQL handles all storage on Hostinger)
  useEffect(() => {
    if (storageMode !== 'local') return;
    try {
      localStorage.setItem(STORAGE_KEYS.ARTICLES, JSON.stringify(articles));
    } catch {
      // ignore storage quota errors
    }
  }, [articles, storageMode]);

  useEffect(() => {
    if (storageMode !== 'local') return;
    try {
      localStorage.setItem(STORAGE_KEYS.CHANGES, JSON.stringify(recentChanges));
    } catch {
      // ignore
    }
  }, [recentChanges, storageMode]);

  useEffect(() => {
    if (storageMode !== 'local') return;
    try {
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
    } catch {
      // ignore
    }
  }, [accounts, storageMode]);

  useEffect(() => {
    setSessionUserCookie(activeUsername);
    if (storageMode !== 'local') return;
    try {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(activeUsername));
    } catch {
      // ignore
    }
  }, [activeUsername, storageMode]);

  useEffect(() => {
    setAppearanceCookie(appearance, Boolean(cookieConsent?.preferences));
    try {
      localStorage.setItem(STORAGE_KEYS.APPEARANCE, JSON.stringify(appearance));
    } catch {
      // ignore
    }
  }, [appearance, cookieConsent]);

  useEffect(() => {
    setUiStateCookie(
      { appearancePinned, tocHidden },
      Boolean(cookieConsent?.preferences)
    );
  }, [appearancePinned, tocHidden, cookieConsent]);

  // Apply Dark Mode to documentElement cleanly
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        appearance.colorMode === 'dark' ||
        (appearance.colorMode === 'auto' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [appearance.colorMode]);

  const currentUser = useMemo(() => {
    if (storageMode === 'mysql') return remoteUser;
    return accounts.find((a) => a.username === activeUsername) || null;
  }, [storageMode, remoteUser, accounts, activeUsername]);

  const articleLookup = useMemo(() => {
    const map = new Map<string, WikiArticle>();
    articles.forEach((art) => {
      map.set(art.slug, art);
      map.set(normalizeWikiSlug(art.title), art);
    });
    return map;
  }, [articles]);

  const activeArticle =
    route.view === 'article' ? articleLookup.get(route.slug) || null : null;

  // Sync browser Back/Forward navigation with WikiRoute
  useEffect(() => {
    const handlePopState = () => {
      setRoute(urlToRoute(window.location.pathname, window.location.search));
      setActiveSectionId('top');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Dynamic SEO metadata, canonical URL, OpenGraph/Twitter tags, and Schema.org JSON-LD
  useEffect(() => {
    updatePageSeo({
      route,
      activeArticle,
      totalArticles: articles.length,
    });
  }, [route, activeArticle, articles.length]);

  // Persist recently read articles in browser cookie when history cookies are enabled
  useEffect(() => {
    if (!activeArticle || !cookieConsent?.history) return;
    const updated = recordRecentArticleCookie(
      { slug: activeArticle.slug, title: activeArticle.title },
      true
    );
    setRecentArticles(updated);
  }, [activeArticle?.slug, cookieConsent?.history]);

  // Scroll spy for Article TOC
  useEffect(() => {
    if (route.view !== 'article' || !activeArticle || (route.tab && route.tab !== 'read')) {
      return;
    }

    const sectionIds = [
      ...activeArticle.sections
        .filter((s) => s.id !== 'sources_and_archiving')
        .map((s) => s.id),
      'sec_see_also',
      'sec_references',
    ];

    const onScroll = () => {
      if (window.scrollY < 160) {
        setActiveSectionId('top');
        return;
      }
      let current = 'top';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140) {
            current = id;
          }
        }
      }
      setActiveSectionId(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [route, activeArticle]);

  const navigate = (nextRoute: WikiRoute) => {
    const nextUrl = routeToUrl(nextRoute);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.pushState(null, '', nextUrl);
    }
    setRoute(nextRoute);
    setActiveSectionId('top');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRandomArticle = () => {
    const pool = articles.filter(
      (a) => route.view !== 'article' || a.slug !== route.slug
    );
    const chosen =
      pool[Math.floor(Math.random() * pool.length)] || articles[0];
    if (chosen) {
      navigate({ view: 'article', slug: chosen.slug });
    }
  };

  const handleToggleWatch = (slug: string) => {
    if (!currentUser) {
      navigate({
        view: 'login',
        returnTo: { view: 'article', slug },
      });
      return;
    }

    if (storageMode === 'mysql') {
      void apiToggleWatch(slug).then((res) => {
        if (res.ok) {
          setRemoteUser((prev) =>
            prev ? { ...prev, watchlist: res.watchlist } : prev
          );
        }
      });
      return;
    }

    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.username !== currentUser.username) return acc;
        const exists = acc.watchlist.includes(slug);
        return {
          ...acc,
          watchlist: exists
            ? acc.watchlist.filter((s) => s !== slug)
            : [...acc.watchlist, slug],
        };
      })
    );
  };

  const handleLogin = async (
    username: string,
    password: string
  ): Promise<string | null> => {
    if (storageMode === 'mysql') {
      const res = await apiLogin(username, password);
      if (!res.ok) return res.error;
      setRemoteUser(remoteUserToWikiAccount(res.user));
      const returnTo =
        route.view === 'login' && route.returnTo
          ? route.returnTo
          : { view: 'main' as const };
      navigate(returnTo);
      return null;
    }

    const found = accounts.find(
      (a) => a.username.toLowerCase() === username.toLowerCase()
    );
    if (!found) {
      return 'اسم المستخدم غير مسجل. يمكنك إنشاء حساب جديد مجاناً.';
    }
    if (found.passwordHash && found.passwordHash !== password) {
      return 'كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مرة أخرى.';
    }
    setActiveUsername(found.username);
    const returnTo =
      route.view === 'login' && route.returnTo
        ? route.returnTo
        : { view: 'main' as const };
    navigate(returnTo);
    return null;
  };

  const handleRegister = async (
    username: string,
    password: string,
    email?: string
  ): Promise<string | null> => {
    if (storageMode === 'mysql') {
      const res = await apiRegister(username, password, email);
      if (!res.ok) return res.error;
      setRemoteUser(remoteUserToWikiAccount(res.user));
      const returnTo =
        route.view === 'register' && route.returnTo
          ? route.returnTo
          : { view: 'main' as const };
      navigate(returnTo);
      return null;
    }

    const exists = accounts.some(
      (a) => a.username.toLowerCase() === username.toLowerCase()
    );
    if (exists) {
      return 'اسم المستخدم مستخدم بالفعل. اختر اسماً آخر.';
    }
    const newAccount: WikiUserAccount = {
      username,
      passwordHash: password,
      email,
      joinedAt: formatArabicTimestamp().split('،')[0],
      signature: username,
      watchlist: ['الكرد_الفيليون'],
    };
    setAccounts((prev) => [...prev, newAccount]);
    setActiveUsername(username);
    const returnTo =
      route.view === 'register' && route.returnTo
        ? route.returnTo
        : { view: 'main' as const };
    navigate(returnTo);
    return null;
  };

  const handleQuickDemoLogin = () => {
    if (storageMode === 'mysql') return;
    setActiveUsername('محرر_فيلي');
    const returnTo =
      (route.view === 'login' || route.view === 'register') && route.returnTo
        ? route.returnTo
        : { view: 'main' as const };
    navigate(returnTo);
  };

  const handleSaveEdit = (
    slug: string,
    newWikitext: string,
    summary: string,
    minor: boolean,
    watch: boolean
  ) => {
    const timestamp = formatArabicTimestamp();
    const author = currentUser?.username || 'زائر_غير_مسجل';
    const parsed = wikitextToLeadAndSections(newWikitext);
    const newBytes = estimateBytes(newWikitext);

    const existing = articles.find((a) => a.slug === slug);
    if (!existing) return;

    const oldBytes = existing.revisions[0]?.sizeBytes || newBytes;
    const deltaBytes = newBytes - oldBytes;

    const newRev = {
      id: `rev_${slug}_${Date.now()}`,
      timestamp,
      author,
      summary,
      minor,
      sizeBytes: newBytes,
      deltaBytes,
      contentSnapshot: newWikitext,
    };

    const updatedArticle: WikiArticle = {
      ...existing,
      leadParagraphs: parsed.leadParagraphs,
      sections: parsed.sections,
      lastModified: timestamp,
      revisions: [newRev, ...existing.revisions],
    };

    const rcEntry: RecentChangeEntry = {
      id: `rc_${Date.now()}`,
      articleSlug: slug,
      articleTitle: existing.title,
      namespace: 'مقالة',
      timestamp,
      author,
      summary,
      minor,
      isNew: false,
      deltaBytes,
      sizeBytes: newBytes,
    };

    setArticles((prev) =>
      prev.map((art) => (art.slug === slug ? updatedArticle : art))
    );
    setRecentChanges((prev) => [rcEntry, ...prev]);

    if (storageMode === 'mysql') {
      void apiSaveArticle(updatedArticle, rcEntry);
    }

    if (watch && currentUser && !currentUser.watchlist.includes(slug)) {
      handleToggleWatch(slug);
    }
  };

  const handleAddTalkTopic = (slug: string, title: string, body: string) => {
    const timestamp = formatArabicTimestamp();
    const author = currentUser?.username || 'زائر_غير_مسجل';
    const existing = articles.find((a) => a.slug === slug);
    if (!existing) return;

    const updatedArticle: WikiArticle = {
      ...existing,
      talkTopics: [
        {
          id: `topic_${Date.now()}`,
          title,
          author,
          timestamp,
          body,
          replies: [],
        },
        ...existing.talkTopics,
      ],
    };

    const rcEntry: RecentChangeEntry = {
      id: `rc_talk_${Date.now()}`,
      articleSlug: slug,
      articleTitle: existing.title,
      namespace: 'نقاش',
      timestamp,
      author,
      summary: `/* ${title} */ موضوع نقاش جديد`,
      minor: false,
      isNew: false,
      deltaBytes: estimateBytes(body),
      sizeBytes: estimateBytes(body),
    };

    setArticles((prev) =>
      prev.map((art) => (art.slug === slug ? updatedArticle : art))
    );
    setRecentChanges((prev) => [rcEntry, ...prev]);

    if (storageMode === 'mysql') {
      void apiSaveArticle(updatedArticle, rcEntry);
    }
  };

  const handleReplyTalkTopic = (
    slug: string,
    topicId: string,
    body: string
  ) => {
    const timestamp = formatArabicTimestamp();
    const author = currentUser?.username || 'زائر_غير_مسجل';
    const existing = articles.find((a) => a.slug === slug);
    if (!existing) return;

    const updatedArticle: WikiArticle = {
      ...existing,
      talkTopics: existing.talkTopics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              replies: [
                ...t.replies,
                { id: `rep_${Date.now()}`, author, timestamp, body },
              ],
            }
          : t
      ),
    };

    setArticles((prev) =>
      prev.map((art) => (art.slug === slug ? updatedArticle : art))
    );

    if (storageMode === 'mysql') {
      void apiSaveArticle(updatedArticle);
    }
  };

  const handleCreateArticle = (data: {
    title: string;
    shortDescription: string;
    categories: string[];
    infoboxSubtitle: string;
    wikitext: string;
  }): string | null => {
    const slug = normalizeWikiSlug(data.title);
    if (articleLookup.has(slug)) {
      return 'توجد مقالة بهذا العنوان بالفعل. يمكنك البحث عنها وتعديلها مباشرة.';
    }

    const timestamp = formatArabicTimestamp();
    const author = currentUser?.username || 'زائر_غير_مسجل';
    const parsed = wikitextToLeadAndSections(data.wikitext);
    const bytes = estimateBytes(data.wikitext);

    const newArticle: WikiArticle = {
      slug,
      title: data.title,
      shortDescription: data.shortDescription,
      featuredStatus: 'standard',
      leadParagraphs: parsed.leadParagraphs,
      infobox: data.infoboxSubtitle
        ? {
            title: data.title,
            subtitle: data.infoboxSubtitle,
            rows: [
              { label: 'التصنيف الرئيسي', value: data.categories[0] || 'عام' },
              { label: 'تاريخ الإنشاء', value: timestamp.split('،')[0] },
            ],
          }
        : undefined,
      sections: parsed.sections,
      seeAlso: ['الكرد الفيليون', 'ويكي فيلي'],
      references: [],
      categories: data.categories,
      portals: data.categories.slice(0, 2),
      interwiki: [],
      lastModified: timestamp,
      revisions: [
        {
          id: `rev_${slug}_${Date.now()}`,
          timestamp,
          author,
          summary: 'إنشاء مقالة جديدة',
          minor: false,
          isNew: true,
          sizeBytes: bytes,
          deltaBytes: bytes,
          contentSnapshot: data.wikitext,
        },
      ],
      talkTopics: [],
    };

    const rcEntry: RecentChangeEntry = {
      id: `rc_new_${Date.now()}`,
      articleSlug: slug,
      articleTitle: data.title,
      namespace: 'مقالة',
      timestamp,
      author,
      summary: 'إنشاء مقالة جديدة',
      minor: false,
      isNew: true,
      deltaBytes: bytes,
      sizeBytes: bytes,
    };

    setArticles((prev) => [newArticle, ...prev]);
    setRecentChanges((prev) => [rcEntry, ...prev]);

    if (storageMode === 'mysql') {
      void apiSaveArticle(newArticle, rcEntry);
    }

    navigate({ view: 'article', slug });
    return null;
  };

  const textScaleClass =
    appearance.textSize === 'small'
      ? 'wiki-scale-small'
      : appearance.textSize === 'large'
      ? 'wiki-scale-large'
      : 'wiki-scale-standard';

  const containerMaxClass =
    appearance.width === 'wide' ? 'max-w-[1596px]' : 'max-w-[1400px]';

  const totalRevisions = useMemo(
    () => articles.reduce((sum, a) => sum + a.revisions.length, 0),
    [articles]
  );

  const isReadingArticle =
    route.view === 'article' &&
    activeArticle !== null &&
    (!route.tab || route.tab === 'read');

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#101418] text-[#202122] dark:text-[#eaecf0]">
      {/* Official Vector 2022 Top Header */}
      <WikiHeader
        articles={articles}
        currentUser={currentUser}
        mainMenuOpen={mainMenuOpen}
        onNavigate={navigate}
        onToggleMainMenu={() => setMainMenuOpen((o) => !o)}
        onToggleAppearanceDrawer={() => setAppearanceDrawerOpen((o) => !o)}
        onLogout={() => {
          if (storageMode === 'mysql') {
            void apiLogout();
            setRemoteUser(null);
          } else {
            setActiveUsername(null);
          }
          navigate({ view: 'main' });
        }}
      />

      {/* Collapsible Main Navigation Drawer */}
      <MainMenuDrawer
        open={mainMenuOpen}
        onClose={() => setMainMenuOpen(false)}
        onNavigate={navigate}
        onRandomArticle={handleRandomArticle}
        recentArticles={recentArticles}
      />

      {/* Mobile/Tablet Appearance Slide-over Drawer */}
      {appearanceDrawerOpen && (
        <div className="wiki-no-print fixed inset-0 z-50 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-black/35"
            onClick={() => setAppearanceDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-[#101418] border-r border-[#a2a9b1] dark:border-[#3a3d42] shadow-lg p-4 overflow-y-auto">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setAppearanceDrawerOpen(false)}
                aria-label="إغلاق المظهر"
                className="p-1.5 rounded hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <AppearancePanelContent
              appearance={appearance}
              onChange={setAppearance}
            />
          </aside>
        </div>
      )}

      {/* Official Vector 2022 Three-Column RTL Shell */}
      <div
        className={`flex-1 w-full ${containerMaxClass} mx-auto px-3 sm:px-6 py-5 flex gap-6 lg:gap-8 items-start`}
      >
        {/* Start Rail (Right in RTL): Sticky TOC on Articles only; Main Navigation opens via Header Side Menu Button */}
        {isReadingArticle && activeArticle && (
          <aside className="wiki-no-print hidden lg:block w-[200px] xl:w-[215px] shrink-0">
            <ArticleTocSidebar
              article={activeArticle}
              activeSectionId={activeSectionId}
              tocHidden={tocHidden}
              onToggleHide={() => setTocHidden((h) => !h)}
              onJumpToSection={(id) => {
                setActiveSectionId(id);
                if (id === 'top') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  document
                    .getElementById(id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
            />
          </aside>
        )}

        {/* Center Column: Primary Encyclopedia Content */}
        <main className={`wiki-print-full flex-1 min-w-0 ${textScaleClass}`}>
          {route.view === 'main' && (
            <MainPageView
              articles={articles}
              articleLookup={articleLookup}
              onNavigate={navigate}
              onCreateRedLink={(title) =>
                navigate({ view: 'create_article', initialTitle: title })
              }
            />
          )}

          {route.view === 'article' && activeArticle && (
            <ArticleView
              article={activeArticle}
              activeTab={route.tab || 'read'}
              editSectionId={route.editSectionId}
              articleLookup={articleLookup}
              currentUser={currentUser}
              isWatched={Boolean(
                currentUser?.watchlist.includes(activeArticle.slug)
              )}
              onToggleWatch={handleToggleWatch}
              onChangeTab={(tab: ArticleTab, editSectionId?: string) =>
                navigate({
                  view: 'article',
                  slug: activeArticle.slug,
                  tab,
                  editSectionId,
                })
              }
              onNavigate={navigate}
              onCreateRedLink={(title) =>
                navigate({ view: 'create_article', initialTitle: title })
              }
              onSaveEdit={handleSaveEdit}
              onAddTalkTopic={handleAddTalkTopic}
              onReplyTalkTopic={handleReplyTalkTopic}
            />
          )}

          {route.view === 'article' && !activeArticle && (
            <div className="space-y-4">
              <h1 className="font-wiki-serif text-2xl pb-2 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
                الصفحة غير موجودة
              </h1>
              <p className="text-sm text-[#54595d] dark:text-[#a2a9b1]">
                لا توجد مقالة بعنوان «{route.slug.replace(/_/g, ' ')}» في ويكي فيلي بعد.
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate({
                    view: 'create_article',
                    initialTitle: route.slug.replace(/_/g, ' '),
                  })
                }
                className="px-4 py-2 text-sm font-semibold bg-[#3366cc] text-white rounded-[2px] cursor-pointer"
              >
                أنشئ هذه المقالة الآن
              </button>
            </div>
          )}

          {route.view === 'category' && (
            <CategoryPageView
              categoryName={route.name}
              articles={articles}
              onNavigate={navigate}
            />
          )}

          {route.view === 'categories_index' && (
            <CategoriesIndexView articles={articles} onNavigate={navigate} />
          )}

          {route.view === 'portal' && (
            <PortalPageView
              portalName={route.name}
              articles={articles}
              articleLookup={articleLookup}
              onNavigate={navigate}
              onCreateRedLink={(title) =>
                navigate({ view: 'create_article', initialTitle: title })
              }
            />
          )}

          {route.view === 'portals_index' && (
            <PortalsIndexView articles={articles} onNavigate={navigate} />
          )}

          {route.view === 'search' && (
            <SearchPageView
              initialQuery={route.query}
              articles={articles}
              onNavigate={navigate}
            />
          )}

          {(route.view === 'login' || route.view === 'register') && (
            <AuthPages
              mode={route.view}
              isRemoteBackend={storageMode === 'mysql'}
              totalArticles={articles.length}
              totalRevisions={totalRevisions}
              onLogin={handleLogin}
              onRegister={handleRegister}
              onQuickDemoLogin={handleQuickDemoLogin}
              onNavigate={navigate}
            />
          )}

          {route.view === 'recent_changes' && (
            <RecentChangesView changes={recentChanges} onNavigate={navigate} />
          )}

          {route.view === 'watchlist' && (
            <WatchlistView
              currentUser={currentUser}
              articles={articles}
              onToggleWatch={handleToggleWatch}
              onNavigate={navigate}
            />
          )}

          {route.view === 'contributions' && (
            <ContributionsView
              username={
                route.username || currentUser?.username || 'محرر_فيلي'
              }
              changes={recentChanges}
              onNavigate={navigate}
            />
          )}

          {route.view === 'create_article' && (
            <CreateArticleView
              initialTitle={route.initialTitle}
              articles={articles}
              articleLookup={articleLookup}
              onCreate={handleCreateArticle}
              onNavigate={navigate}
            />
          )}

          {route.view === 'preferences' && (
            <PreferencesView
              currentUser={currentUser}
              appearance={appearance}
              onChangeAppearance={setAppearance}
              onNavigate={navigate}
              cookieConsent={cookieConsent}
              onOpenCookieSettings={() => setCookieSettingsOpen(true)}
            />
          )}

          {route.view === 'help' && <HelpPageView onNavigate={navigate} />}
        </main>

        {/* End Rail (Left in RTL): Official Vector 2022 Appearance Panel */}
        <aside className="wiki-no-print hidden xl:block w-[190px] shrink-0">
          <div className="sticky top-20">
            {appearancePinned ? (
              <AppearancePanelContent
                appearance={appearance}
                onChange={setAppearance}
                onHide={() => setAppearancePinned(false)}
              />
            ) : (
              <button
                type="button"
                onClick={() => setAppearancePinned(true)}
                className="px-2.5 py-1.5 text-xs bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer"
              >
                إظهار المظهر
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Official Wikipedia Footer */}
      <footer className="wiki-no-print mt-10 border-t border-[#a2a9b1] dark:border-[#3a3d42] bg-[#f8f9fa] dark:bg-[#14191f] text-xs text-[#54595d] dark:text-[#a2a9b1]">
        <div
          className={`${containerMaxClass} mx-auto px-4 sm:px-6 py-6 space-y-3`}
        >
          <p className="leading-relaxed">
            النصوص منشورة في{' '}
            <a
              href={routeToUrl({ view: 'article', slug: 'ويكي_فيلي' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  navigate({ view: 'article', slug: 'ويكي_فيلي' })
                )
              }
              className="wiki-link font-semibold"
            >
              ويكي فيلي — الموسوعة الحرة للكرد الفيليين
            </a>{' '}
            برخصة المشاع الإبداعي النسبة-الترخيص بالمثل 4.0.
          </p>

          <nav
            aria-label="روابط تذييل ويكي فيلي"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
          >
            <a
              href={routeToUrl({ view: 'main' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () => navigate({ view: 'main' }))
              }
              className="wiki-link"
            >
              الصفحة الرئيسية
            </a>
            <a
              href={routeToUrl({ view: 'article', slug: 'ويكي_فيلي' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  navigate({ view: 'article', slug: 'ويكي_فيلي' })
                )
              }
              className="wiki-link"
            >
              حول ويكي فيلي
            </a>
            <a
              href={routeToUrl({ view: 'categories_index' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  navigate({ view: 'categories_index' })
                )
              }
              className="wiki-link"
            >
              التصنيفات الرسمية
            </a>
            <a
              href={routeToUrl({ view: 'portals_index' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  navigate({ view: 'portals_index' })
                )
              }
              className="wiki-link"
            >
              البوابات
            </a>
            <a
              href={routeToUrl({ view: 'recent_changes' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () =>
                  navigate({ view: 'recent_changes' })
                )
              }
              className="wiki-link"
            >
              أحدث التغييرات
            </a>
            <a
              href={routeToUrl({ view: 'help' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () => navigate({ view: 'help' }))
              }
              className="wiki-link"
            >
              مساعدة
            </a>
            <a
              href={routeToUrl({ view: 'preferences' })}
              onClick={(e) =>
                handleSpaLinkClick(e, () => navigate({ view: 'preferences' }))
              }
              className="wiki-link"
            >
              تفضيلات المظهر
            </a>
            <a
              href="/sitemap.xml"
              className="wiki-link"
            >
              خريطة الموقع
            </a>
            <button
              type="button"
              onClick={() => setCookieSettingsOpen(true)}
              className="wiki-link cursor-pointer"
            >
              ملفات تعريف الارتباط
            </button>
          </nav>
        </div>
      </footer>

      <CookieConsentBanner
        consent={cookieConsent}
        settingsOpen={cookieSettingsOpen}
        onOpenSettings={() => setCookieSettingsOpen(true)}
        onCloseSettings={() => setCookieSettingsOpen(false)}
        onAcceptAll={() => {
          const next = saveCookieConsent({ preferences: true, history: true });
          setCookieConsent(next);
          setAppearanceCookie(appearance, true);
          setUiStateCookie({ appearancePinned, tocHidden }, true);
          if (activeArticle) {
            setRecentArticles(
              recordRecentArticleCookie(
                { slug: activeArticle.slug, title: activeArticle.title },
                true
              )
            );
          }
          setCookieSettingsOpen(false);
        }}
        onAcceptEssentialOnly={() => {
          const next = saveCookieConsent({ preferences: false, history: false });
          setCookieConsent(next);
          setRecentArticles([]);
          setCookieSettingsOpen(false);
        }}
        onSaveCustom={(prefs) => {
          const next = saveCookieConsent(prefs);
          setCookieConsent(next);
          if (next.preferences) {
            setAppearanceCookie(appearance, true);
            setUiStateCookie({ appearancePinned, tocHidden }, true);
          }
          if (!next.history) {
            setRecentArticles([]);
          } else if (activeArticle) {
            setRecentArticles(
              recordRecentArticleCookie(
                { slug: activeArticle.slug, title: activeArticle.title },
                true
              )
            );
          }
          setCookieSettingsOpen(false);
        }}
        onClearNonEssential={() => {
          clearNonEssentialCookies();
          const next = saveCookieConsent({ preferences: false, history: false });
          setCookieConsent(next);
          setRecentArticles([]);
        }}
      />
    </div>
  );
}
