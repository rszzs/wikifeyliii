import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  FilePlus2,
  History,
  LogOut,
  Menu,
  Search,
  Settings,
  SlidersHorizontal,
  Star,
  User,
} from 'lucide-react';
import { WikiArticle, WikiRoute, WikiUserAccount } from '../types/wiki';
import { handleSpaLinkClick, routeToUrl } from '../utils/seoManager';

interface WikiHeaderProps {
  articles: WikiArticle[];
  currentUser: WikiUserAccount | null;
  mainMenuOpen?: boolean;
  onNavigate: (route: WikiRoute) => void;
  onToggleMainMenu: () => void;
  onToggleAppearanceDrawer: () => void;
  onLogout: () => void;
}

export const WikipediaGlobeLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <svg
    viewBox="0 0 64 64"
    className={className}
    fill="none"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="wikiGlobeGrad" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#e2e5e9" />
        <stop offset="100%" stopColor="#a2a9b1" />
      </radialGradient>
    </defs>
    <circle
      cx="32"
      cy="32"
      r="27"
      fill="url(#wikiGlobeGrad)"
      stroke="#54595d"
      strokeWidth="1.4"
    />
    {/* Puzzle latitude / longitude arcs */}
    <ellipse
      cx="32"
      cy="32"
      rx="13"
      ry="27"
      stroke="#72777d"
      strokeWidth="0.9"
      strokeDasharray="6 3"
    />
    <ellipse
      cx="32"
      cy="32"
      rx="27"
      ry="11"
      stroke="#72777d"
      strokeWidth="0.9"
    />
    <path
      d="M11 20 C22 25, 42 25, 53 20"
      stroke="#72777d"
      strokeWidth="0.8"
    />
    <path
      d="M11 44 C22 39, 42 39, 53 44"
      stroke="#72777d"
      strokeWidth="0.8"
    />
    {/* Open top puzzle notch */}
    <path
      d="M24 6.5 Q32 13 40 6.5"
      fill="#ffffff"
      className="dark:fill-[#101418]"
      stroke="#54595d"
      strokeWidth="1"
    />
    {/* Classic multilingual glyphs on puzzle pieces */}
    <text
      x="32"
      y="37"
      textAnchor="middle"
      fontSize="14"
      fontFamily="Amiri, Georgia, serif"
      fontWeight="700"
      fill="#202122"
    >
      ف
    </text>
    <text
      x="18"
      y="30"
      textAnchor="middle"
      fontSize="10"
      fontFamily="Amiri, Georgia, serif"
      fontWeight="700"
      fill="#36393d"
    >
      و
    </text>
    <text
      x="46"
      y="30"
      textAnchor="middle"
      fontSize="10"
      fontFamily="Georgia, serif"
      fill="#36393d"
    >
      F
    </text>
    <text
      x="20"
      y="46"
      textAnchor="middle"
      fontSize="9"
      fontFamily="sans-serif"
      fill="#484b50"
    >
      Д
    </text>
    <text
      x="45"
      y="46"
      textAnchor="middle"
      fontSize="9"
      fontFamily="sans-serif"
      fill="#484b50"
    >
      文
    </text>
  </svg>
);

export const WikiHeader: React.FC<WikiHeaderProps> = ({
  articles,
  currentUser,
  mainMenuOpen = false,
  onNavigate,
  onToggleMainMenu,
  onToggleAppearanceDrawer,
  onLogout,
}) => {
  const [query, setQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const suggestions = trimmed
    ? (() => {
        const q = trimmed.toLowerCase();
        const scored: Array<{ art: WikiArticle; score: number; matchedKw?: string }> = [];
        for (const a of articles) {
          const titleLower = a.title.toLowerCase();
          if (titleLower === q) {
            scored.push({ art: a, score: 100 });
          } else if (titleLower.startsWith(q)) {
            scored.push({ art: a, score: 80 });
          } else if (titleLower.includes(q)) {
            scored.push({ art: a, score: 60 });
          } else {
            const matchedKw = (a.keywords || []).find((k) =>
              k.toLowerCase().includes(q)
            );
            if (matchedKw) {
              scored.push({ art: a, score: 45, matchedKw });
            } else if (a.categories.some((c) => c.toLowerCase().includes(q))) {
              scored.push({ art: a, score: 35 });
            } else if (a.shortDescription.toLowerCase().includes(q)) {
              scored.push({ art: a, score: 25 });
            }
          }
        }
        return scored
          .sort((a, b) => b.score - a.score)
          .slice(0, 7);
      })()
    : [];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) {
      onNavigate({ view: 'search', query: '' });
      return;
    }
    if (highlightedIdx >= 0 && suggestions[highlightedIdx]) {
      onNavigate({ view: 'article', slug: suggestions[highlightedIdx].art.slug });
      setIsSearchOpen(false);
      setQuery('');
      return;
    }
    const exactMatch = articles.find(
      (a) => a.title.toLowerCase() === trimmed.toLowerCase()
    );
    if (exactMatch) {
      onNavigate({ view: 'article', slug: exactMatch.slug });
    } else {
      onNavigate({ view: 'search', query: trimmed });
    }
    setIsSearchOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isSearchOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === 'Escape') {
      setIsSearchOpen(false);
    }
  };

  return (
    <header className="wiki-no-print sticky top-0 z-40 bg-white dark:bg-[#101418] border-b border-[#eaecf0] dark:border-[#272c33]">
      <div className="max-w-[1596px] mx-auto px-3 sm:px-6 py-2.5 md:py-0 md:h-16 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-3 gap-y-2.5 md:gap-6">
        {/* Zone 1 (Start): Hamburger Menu + Official Wikipedia Wordmark */}
        <div className="order-1 flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMainMenu}
            aria-label="القائمة الرئيسية"
            aria-expanded={mainMenuOpen}
            aria-controls="wiki-main-side-drawer"
            title="القائمة الرئيسية"
            className={`w-10 h-10 flex items-center justify-center rounded transition-colors cursor-pointer ${
              mainMenuOpen
                ? 'bg-[#eaecf0] dark:bg-[#20272e] text-[#3366cc] dark:text-[#6b9eff]'
                : 'text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaecf0] dark:hover:bg-[#20272e]'
            }`}
          >
            <Menu className="w-5 h-5" />
          </button>

          <a
            href={routeToUrl({ view: 'main' })}
            onClick={(e) =>
              handleSpaLinkClick(e, () => onNavigate({ view: 'main' }))
            }
            className="flex items-center gap-2.5 text-right group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3366cc] rounded px-1 py-0.5 no-underline"
          >
            <WikipediaGlobeLogo className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" />
            <div className="flex flex-col leading-tight">
              <span className="font-wiki-serif text-[1.35rem] sm:text-[1.5rem] font-bold tracking-tight text-[#202122] dark:text-[#eaecf0] whitespace-nowrap h-[34px] w-[83.4375px] border-0 rounded-none pr-[0px] pl-[6px] pt-[-3px] pb-[-2px] mr-[-7px] ml-[-4px] mt-[-2px] mb-[2px]">
                ويكي فيلي
              </span>
              <span className="text-[11px] text-[#54595d] dark:text-[#a2a9b1] whitespace-nowrap -mt-0.5 w-[110.438px] font-normal no-underline leading-[10.75px]">
                موسوعة حرة للكرد الفيليين
              </span>
            </div>
          </a>
        </div>

        {/* Zone 2 (Middle on Desktop, Full-Width Second Row on Mobile): Official Vector 2022 Instant Search Box */}
        <div
          ref={searchContainerRef}
          className="order-3 md:order-2 relative w-full md:w-auto md:flex-1 md:max-w-[520px] min-w-0"
        >
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-stretch w-full shadow-[0_1px_2px_rgba(0,0,0,0.04)] rounded-[2px]"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#72777d] dark:text-[#a2a9b1] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsSearchOpen(true);
                  setHighlightedIdx(-1);
                }}
                onFocus={() => setIsSearchOpen(true)}
                onKeyDown={handleKeyDown}
                placeholder="ابحث في ويكي فيلي"
                aria-label="ابحث في ويكي فيلي"
                className="w-full h-10 md:h-9 pr-9 pl-3 text-sm bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] placeholder:text-[#72777d] dark:placeholder:text-[#8c9299] border border-[#a2a9b1] dark:border-[#54595d] rounded-r-[2px] focus:outline-none focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc] transition-colors"
              />
            </div>
            <button
              type="submit"
              className="h-10 md:h-9 px-4 sm:px-5 text-sm font-semibold bg-[#f8f9fa] dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] border border-r-0 border-[#a2a9b1] dark:border-[#54595d] rounded-l-[2px] hover:bg-[#eaecf0] dark:hover:bg-[#2c343d] active:bg-[#d8dce0] dark:active:bg-[#323b45] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              بحث
            </button>
          </form>

          {/* Instant Autocomplete Suggestions Dropdown */}
          {isSearchOpen && trimmed.length > 0 && (
            <div className="absolute right-0 left-0 top-full mt-0.5 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-md rounded-[2px] z-50 overflow-hidden">
              {suggestions.length > 0 ? (
                <ul role="listbox" className="divide-y divide-[#eaecf0] dark:divide-[#272c33]">
                  {suggestions.map(({ art, matchedKw }, idx) => (
                    <li key={art.slug}>
                      <a
                        href={routeToUrl({ view: 'article', slug: art.slug })}
                        onClick={(e) =>
                          handleSpaLinkClick(e, () => {
                            onNavigate({ view: 'article', slug: art.slug });
                            setIsSearchOpen(false);
                            setQuery('');
                          })
                        }
                        className={`w-full flex items-center gap-3 px-3 py-2 text-right transition-colors cursor-pointer no-underline ${
                          idx === highlightedIdx
                            ? 'bg-[#eaf3ff] dark:bg-[#223044]'
                            : 'hover:bg-[#f8f9fa] dark:hover:bg-[#20272e]'
                        }`}
                      >
                        {art.infobox?.image ? (
                          <img
                            src={art.infobox.image}
                            alt={art.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 object-cover rounded-[2px] border border-[#c8ccd1] dark:border-[#3a3d42] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-[2px] bg-[#f8f9fa] dark:bg-[#20272e] border border-[#eaecf0] dark:border-[#3a3d42] flex items-center justify-center shrink-0 text-[#72777d] font-wiki-serif text-base font-bold">
                            {art.title.slice(0, 1)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[#202122] dark:text-[#eaecf0] truncate">
                            {art.title}
                          </div>
                          <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] truncate">
                            {matchedKw ? (
                              <span>
                                كلمة مفتاحية: <strong className="font-medium text-[#3366cc] dark:text-[#6b9eff]">{matchedKw}</strong> · {art.shortDescription}
                              </span>
                            ) : (
                              art.shortDescription
                            )}
                          </div>
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-3.5 py-2.5 text-xs text-[#54595d] dark:text-[#a2a9b1]">
                  لا توجد عناوين مطابقة تماماً لـ «{trimmed}».
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  onNavigate({ view: 'search', query: trimmed });
                  setIsSearchOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#3366cc] dark:text-[#6b9eff] bg-[#f8f9fa] dark:bg-[#14191f] border-t border-[#eaecf0] dark:border-[#272c33] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer text-right"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>البحث عن صفحات تحتوي على «{trimmed}»</span>
              </button>
            </div>
          )}
        </div>

        {/* Zone 3 (End): Official Personal Tools (Register / Login OR User Controls) */}
        <div className="order-2 md:order-3 flex items-center gap-2 sm:gap-3 shrink-0">
          {!currentUser ? (
            <nav
              aria-label="أدوات الحساب"
              className="flex items-center gap-3 sm:gap-4 text-sm"
            >
              <button
                type="button"
                onClick={() => onNavigate({ view: 'register' })}
                className="wiki-link whitespace-nowrap shrink-0 hidden sm:inline"
              >
                إنشاء حساب
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'login' })}
                className="wiki-link whitespace-nowrap shrink-0 h-[15px] w-[20.725px] text-[10px] leading-[21px] text-left font-bold pr-[4px] pl-[2px] pt-[-7px] ml-[-10px] mr-[-3px] mb-[3px]"
              >
                دخول
              </button>
            </nav>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Notifications */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="الإشعارات"
                  title="الإشعارات"
                  className="w-9 h-9 flex items-center justify-center rounded text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                </button>
                {notifOpen && (
                  <div className="absolute left-0 top-full mt-1 w-72 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-md rounded-[2px] z-50 text-right">
                    <div className="px-3 py-2 text-xs font-semibold border-b border-[#eaecf0] dark:border-[#272c33] text-[#202122] dark:text-[#eaecf0]">
                      التنبيهات والإشعارات
                    </div>
                    <div className="p-3 text-xs text-[#54595d] dark:text-[#a2a9b1] space-y-2">
                      <p className="text-[#202122] dark:text-[#eaecf0]">
                        مرحباً بك يا <strong>{currentUser.username}</strong> في موسوعة ويكي فيلي!
                      </p>
                      <p>
                        يمكنك الآن تحرير المقالات، والمشاركة في صفحات النقاش، وإضافة المقالات إلى قائمة المراقبة.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Watchlist shortcut */}
              <button
                type="button"
                onClick={() => onNavigate({ view: 'watchlist' })}
                title={`قائمة المراقبة (${currentUser.watchlist.length})`}
                aria-label="قائمة المراقبة"
                className="w-9 h-9 flex items-center justify-center rounded text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer relative"
              >
                <Star className="w-4 h-4" />
              </button>

              {/* User Menu Dropdown */}
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm text-[#3366cc] dark:text-[#6b9eff] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span className="max-w-[110px] truncate font-medium">
                    {currentUser.username}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#54595d] dark:text-[#a2a9b1]" />
                </button>

                {userMenuOpen && (
                  <div className="absolute left-0 top-full mt-1 w-52 bg-white dark:bg-[#181e24] border border-[#a2a9b1] dark:border-[#54595d] shadow-md rounded-[2px] py-1 z-50 text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate({
                          view: 'contributions',
                          username: currentUser.username,
                        });
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                    >
                      <History className="w-4 h-4 text-[#54595d] dark:text-[#a2a9b1]" />
                      <span>مساهماتي</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate({ view: 'watchlist' });
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                    >
                      <Star className="w-4 h-4 text-[#54595d] dark:text-[#a2a9b1]" />
                      <span>قائمة المراقبة ({currentUser.watchlist.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate({ view: 'create_article' });
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                    >
                      <FilePlus2 className="w-4 h-4 text-[#54595d] dark:text-[#a2a9b1]" />
                      <span>إنشاء مقالة جديدة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onNavigate({ view: 'preferences' });
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-[#54595d] dark:text-[#a2a9b1]" />
                      <span>التفضيلات</span>
                    </button>
                    <div className="my-1 border-t border-[#eaecf0] dark:border-[#272c33]" />
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-right hover:bg-[#f8f9fa] dark:hover:bg-[#20272e] text-[#d33] dark:text-[#ff6b6b] cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mobile/Compact Appearance Toggle */}
          <button
            type="button"
            onClick={onToggleAppearanceDrawer}
            aria-label="إعدادات المظهر"
            title="المظهر"
            className="xl:hidden w-[34px] h-[33px] pb-[-2px] pr-[3px] pt-[-4px] pl-[3px] ml-[-4px] mr-[9px] flex items-center justify-center rounded text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 pr-[0px] ml-[-22px] mr-[1px] mt-[3px]" />
          </button>
        </div>
      </div>
    </header>
  );
};
