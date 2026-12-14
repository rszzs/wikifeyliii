import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  AppearanceSettings,
  WikiArticle,
  WikiRoute,
} from '../types/wiki';
import { WIKI_PORTALS } from '../data/wikiData';
import { SideMenuCalendarWidget } from './WikiCalendarWidget';
import { RecentArticleCookieEntry } from '../utils/cookieManager';

interface MainNavLinksProps {
  onNavigate: (route: WikiRoute) => void;
  onRandomArticle: () => void;
  onClose?: () => void;
}

export const MainNavContent: React.FC<MainNavLinksProps> = ({
  onNavigate,
  onRandomArticle,
  onClose,
}) => {
  const go = (route: WikiRoute) => {
    onNavigate(route);
    onClose?.();
  };

  return (
    <nav aria-label="التنقل الرئيسي" className="text-[13px] space-y-5">
      <div>
        <div className="pb-1.5 mb-2 border-b border-[#eaecf0] dark:border-[#272c33] text-xs font-semibold text-[#54595d] dark:text-[#a2a9b1]">
          التصفح
        </div>
        <ul className="space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'main' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              الصفحة الرئيسية
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'portals_index' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              بوابات الموسوعة
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'categories_index' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              تصفح التصنيفات
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => {
                onRandomArticle();
                onClose?.();
              }}
              className="wiki-link block w-full text-right py-0.5"
            >
              مقالة عشوائية
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'recent_changes' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              أحدث التغييرات
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'search', query: '' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              بحث متقدم
            </button>
          </li>
        </ul>
      </div>

      <div>
        <div className="pb-1.5 mb-2 border-b border-[#eaecf0] dark:border-[#272c33] text-xs font-semibold text-[#54595d] dark:text-[#a2a9b1]">
          المساهمة والمجتمع
        </div>
        <ul className="space-y-1.5">
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'create_article' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              إنشاء مقالة جديدة
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() =>
                go({ view: 'article', slug: 'ويكي_فيلي', tab: 'talk' })
              }
              className="wiki-link block w-full text-right py-0.5"
            >
              الميدان ونقاش المجتمع
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'help' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              مساعدة ودليل التحرير
            </button>
          </li>
          <li>
            <button
              type="button"
              onClick={() => go({ view: 'article', slug: 'ويكي_فيلي' })}
              className="wiki-link block w-full text-right py-0.5"
            >
              عن ويكي فيلي
            </button>
          </li>
        </ul>
      </div>

      <div>
        <div className="pb-1.5 mb-2 border-b border-[#eaecf0] dark:border-[#272c33] text-xs font-semibold text-[#54595d] dark:text-[#a2a9b1]">
          أبواب وبوابات ويكي فيلي
        </div>
        <ul className="space-y-1.5">
          {WIKI_PORTALS.map((portal) => (
            <li key={portal.name}>
              <button
                type="button"
                onClick={() => go({ view: 'portal', name: portal.name })}
                className="wiki-link block w-full text-right py-0.5"
              >
                {portal.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

interface MainMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: WikiRoute) => void;
  onRandomArticle: () => void;
  recentArticles?: RecentArticleCookieEntry[];
}

export const MainMenuDrawer: React.FC<MainMenuDrawerProps> = ({
  open,
  onClose,
  onNavigate,
  onRandomArticle,
  recentArticles = [],
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <div
      id="wiki-main-side-drawer"
      aria-hidden={!open}
      className={`wiki-no-print fixed inset-0 z-50 flex transition-opacity duration-200 ${
        open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className="fixed inset-0 bg-black/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-[#101418] border-l border-[#a2a9b1] dark:border-[#3a3d42] shadow-lg overflow-y-auto p-4 transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#eaecf0] dark:border-[#272c33]">
          <span className="text-sm font-bold text-[#202122] dark:text-[#eaecf0]">
            القائمة الرئيسية
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#eaecf0] dark:hover:bg-[#20272e] text-[#54595d] dark:text-[#a2a9b1] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <SideMenuCalendarWidget />
        <MainNavContent
          onNavigate={onNavigate}
          onRandomArticle={onRandomArticle}
          onClose={onClose}
        />
        {recentArticles.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#eaecf0] dark:border-[#272c33] text-[13px]">
            <div className="pb-1.5 mb-2 border-b border-[#eaecf0] dark:border-[#272c33] text-xs font-semibold text-[#54595d] dark:text-[#a2a9b1]">
              آخر المقالات المقروءة
            </div>
            <ul className="space-y-1.5">
              {recentArticles.map((item) => (
                <li key={item.slug}>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate({ view: 'article', slug: item.slug });
                      onClose();
                    }}
                    className="wiki-link block w-full text-right py-0.5 truncate"
                  >
                    {item.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
};

interface ArticleTocSidebarProps {
  article: WikiArticle;
  activeSectionId: string;
  onJumpToSection: (id: string) => void;
  tocHidden: boolean;
  onToggleHide: () => void;
}

export const ArticleTocSidebar: React.FC<ArticleTocSidebarProps> = ({
  article,
  activeSectionId,
  onJumpToSection,
  tocHidden,
  onToggleHide,
}) => {
  if (tocHidden) {
    return (
      <div className="sticky top-20 text-xs">
        <button
          type="button"
          onClick={onToggleHide}
          className="px-2.5 py-1.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] text-[#202122] dark:text-[#eaecf0] hover:bg-[#eaecf0] dark:hover:bg-[#20272e] cursor-pointer"
        >
          إظهار المحتويات
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="جدول المحتويات"
      className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pl-2 text-[13px]"
    >
      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-[#eaecf0] dark:border-[#272c33]">
        <h2 className="font-bold text-[#202122] dark:text-[#eaecf0] text-[13px]">
          المحتويات
        </h2>
        <button
          type="button"
          onClick={onToggleHide}
          className="text-[11px] px-1.5 py-0.5 rounded-[2px] bg-[#eaecf0] dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] hover:bg-[#d5d9df] dark:hover:bg-[#2d353e] cursor-pointer"
        >
          أخف
        </button>
      </div>

      <ul className="space-y-1.5">
        <li>
          <button
            type="button"
            onClick={() => onJumpToSection('top')}
            className={`block w-full text-right py-0.5 transition-colors cursor-pointer ${
              activeSectionId === 'top'
                ? 'font-bold text-[#202122] dark:text-[#ffffff]'
                : 'wiki-link'
            }`}
          >
            المقدمة
          </button>
        </li>

        {article.sections
          .filter((sec) => sec.id !== 'sources_and_archiving')
          .map((sec) => (
          <li key={sec.id} className={sec.level === 3 ? 'pr-4' : ''}>
            <button
              type="button"
              onClick={() => onJumpToSection(sec.id)}
              className={`block w-full text-right py-0.5 transition-colors cursor-pointer ${
                activeSectionId === sec.id
                  ? 'font-bold text-[#202122] dark:text-[#ffffff]'
                  : 'wiki-link'
              }`}
            >
              {sec.title}
            </button>
          </li>
        ))}

        {article.seeAlso.length > 0 && (
          <li>
            <button
              type="button"
              onClick={() => onJumpToSection('sec_see_also')}
              className={`block w-full text-right py-0.5 transition-colors cursor-pointer ${
                activeSectionId === 'sec_see_also'
                  ? 'font-bold text-[#202122] dark:text-[#ffffff]'
                  : 'wiki-link'
              }`}
            >
              انظر أيضاً
            </button>
          </li>
        )}

        {article.references.length > 0 && (
          <li>
            <button
              type="button"
              onClick={() => onJumpToSection('sec_references')}
              className={`block w-full text-right py-0.5 transition-colors cursor-pointer ${
                activeSectionId === 'sec_references'
                  ? 'font-bold text-[#202122] dark:text-[#ffffff]'
                  : 'wiki-link'
              }`}
            >
              المراجع
            </button>
          </li>
        )}
      </ul>
    </aside>
  );
};

interface AppearancePanelProps {
  appearance: AppearanceSettings;
  onChange: (next: AppearanceSettings) => void;
  onHide?: () => void;
}

export const AppearancePanelContent: React.FC<AppearancePanelProps> = ({
  appearance,
  onChange,
  onHide,
}) => {
  return (
    <div className="text-[13px] space-y-5">
      <div className="flex items-center justify-between pb-2 border-b border-[#eaecf0] dark:border-[#272c33]">
        <h2 className="font-bold text-[#202122] dark:text-[#eaecf0] text-[13px]">
          المظهر
        </h2>
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="text-[11px] px-1.5 py-0.5 rounded-[2px] bg-[#eaecf0] dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] hover:bg-[#d5d9df] dark:hover:bg-[#2d353e] cursor-pointer"
          >
            أخف
          </button>
        )}
      </div>

      {/* Text Size */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs text-[#54595d] dark:text-[#a2a9b1] pb-1 border-b border-[#eaecf0] dark:border-[#272c33] w-full mb-1.5">
          النص
        </legend>
        {(
          [
            { value: 'small', label: 'صغير' },
            { value: 'standard', label: 'قياسي' },
            { value: 'large', label: 'كبير' },
          ] as const
        ).map((opt) => (
          <label
            key={opt.value}
            className="flex items-center gap-2 py-0.5 cursor-pointer text-[#202122] dark:text-[#eaecf0]"
          >
            <input
              type="radio"
              name="wiki-text-size"
              checked={appearance.textSize === opt.value}
              onChange={() => onChange({ ...appearance, textSize: opt.value })}
              className="accent-[#3366cc] cursor-pointer"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Width */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs text-[#54595d] dark:text-[#a2a9b1] pb-1 border-b border-[#eaecf0] dark:border-[#272c33] w-full mb-1.5">
          العرض
        </legend>
        {(
          [
            { value: 'standard', label: 'قياسي' },
            { value: 'wide', label: 'عريض' },
          ] as const
        ).map((opt) => (
          <label
            key={opt.value}
            className="flex items-center gap-2 py-0.5 cursor-pointer text-[#202122] dark:text-[#eaecf0]"
          >
            <input
              type="radio"
              name="wiki-width"
              checked={appearance.width === opt.value}
              onChange={() => onChange({ ...appearance, width: opt.value })}
              className="accent-[#3366cc] cursor-pointer"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Color Theme */}
      <fieldset className="space-y-1.5">
        <legend className="text-xs text-[#54595d] dark:text-[#a2a9b1] pb-1 border-b border-[#eaecf0] dark:border-[#272c33] w-full mb-1.5">
          اللون
        </legend>
        {(
          [
            { value: 'auto', label: 'تلقائي' },
            { value: 'light', label: 'فاتح' },
            { value: 'dark', label: 'داكن' },
          ] as const
        ).map((opt) => (
          <label
            key={opt.value}
            className="flex items-center gap-2 py-0.5 cursor-pointer text-[#202122] dark:text-[#eaecf0]"
          >
            <input
              type="radio"
              name="wiki-color-mode"
              checked={appearance.colorMode === opt.value}
              onChange={() => onChange({ ...appearance, colorMode: opt.value })}
              className="accent-[#3366cc] cursor-pointer"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
};
