import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, Trash2, X } from 'lucide-react';
import {
  CookieConsentPreferences,
  listActiveWikiCookies,
} from '../utils/cookieManager';

interface CookieConsentBannerProps {
  consent: CookieConsentPreferences | null;
  settingsOpen: boolean;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onAcceptAll: () => void;
  onAcceptEssentialOnly: () => void;
  onSaveCustom: (prefs: { preferences: boolean; history: boolean }) => void;
  onClearNonEssential: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  consent,
  settingsOpen,
  onOpenSettings,
  onCloseSettings,
  onAcceptAll,
  onAcceptEssentialOnly,
  onSaveCustom,
  onClearNonEssential,
}) => {
  const [prefEnabled, setPrefEnabled] = useState(
    consent ? consent.preferences : true
  );
  const [historyEnabled, setHistoryEnabled] = useState(
    consent ? consent.history : true
  );
  const [activeCookies, setActiveCookies] = useState(() =>
    listActiveWikiCookies()
  );

  useEffect(() => {
    if (settingsOpen) {
      setPrefEnabled(consent ? consent.preferences : true);
      setHistoryEnabled(consent ? consent.history : true);
      setActiveCookies(listActiveWikiCookies());
    }
  }, [settingsOpen, consent]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseSettings();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [settingsOpen, onCloseSettings]);

  const showBanner = consent === null && !settingsOpen;

  return (
    <>
      {/* First-Visit Cookie Consent Bar */}
      {showBanner && (
        <div
          role="dialog"
          aria-label="إشعار ملفات تعريف الارتباط"
          className="wiki-no-print fixed bottom-0 inset-x-0 z-50 bg-white dark:bg-[#181e24] border-t-2 border-[#3366cc] shadow-[0_-4px_18px_rgba(0,0,0,0.12)] px-4 sm:px-6 py-3.5"
        >
          <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs sm:text-[13px] text-[#202122] dark:text-[#eaecf0] leading-relaxed">
              <Cookie className="w-5 h-5 text-[#3366cc] dark:text-[#6b9eff] shrink-0 mt-0.5" />
              <p>
                يستخدم موقع <strong>ويكي فيلي</strong> ملفات تعريف الارتباط
                (Cookies) لحفظ جلسة الدخول، وتفضيلات المظهر (الوضع الداكن وحجم
                النص وعرض الصفحة)، وآخر المقالات التي قرأتها لتحسين تجربة
                التصفح. يمكنك قبول الكل أو تخصيص اختياراتك في أي وقت.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onAcceptAll}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#3366cc] hover:bg-[#2a54a8] text-white rounded-[2px] transition-colors cursor-pointer"
              >
                قبول الكل
              </button>
              <button
                type="button"
                onClick={onAcceptEssentialOnly}
                className="px-3 py-1.5 text-xs font-medium bg-[#f8f9fa] dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] hover:bg-[#eaecf0] dark:hover:bg-[#2c343d] rounded-[2px] transition-colors cursor-pointer"
              >
                الأساسية فقط
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-3 py-1.5 text-xs font-medium text-[#3366cc] dark:text-[#6b9eff] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                تخصيص
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cookie Preferences Modal */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إعدادات ملفات تعريف الارتباط"
          className="wiki-no-print fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseSettings}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-[#14191f] border border-[#a2a9b1] dark:border-[#3a3d42] rounded-[2px] shadow-xl">
            <header className="px-5 py-3.5 bg-[#f8f9fa] dark:bg-[#1b222a] border-b border-[#c8ccd1] dark:border-[#3a3d42] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#3366cc] dark:text-[#6b9eff]" />
                <h2 className="font-wiki-serif text-base font-bold text-[#202122] dark:text-[#eaecf0]">
                  إعدادات ملفات تعريف الارتباط (Cookies)
                </h2>
              </div>
              <button
                type="button"
                onClick={onCloseSettings}
                aria-label="إغلاق"
                className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#eaecf0] dark:hover:bg-[#20272e] text-[#54595d] dark:text-[#a2a9b1] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="p-5 space-y-4 text-xs sm:text-[13px] text-[#202122] dark:text-[#eaecf0]">
              <p className="text-[#54595d] dark:text-[#a2a9b1] leading-relaxed">
                يمكنك التحكم في أنواع ملفات تعريف الارتباط التي يخزنها موقع ويكي
                فيلي في متصفحك. تُحفظ جميع الملفات محلياً على جهازك لخدمة التصفح
                دون أي تتبع إعلاني خارجي.
              </p>

              {/* Category 1: Essential */}
              <div className="p-3 border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] bg-[#f8f9fa] dark:bg-[#181e24] flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    1. ملفات تعريف الارتباط الأساسية
                  </div>
                  <p className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
                    ضرورية لحفظ اختيارات الموافقة وجلسة تسجيل دخول المحررين ولا
                    يمكن تعطيلها.
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-[#14866d] dark:text-[#5ad1b6] whitespace-nowrap shrink-0 mt-0.5">
                  مفعّلة دائماً
                </span>
              </div>

              {/* Category 2: Preferences */}
              <label className="p-3 border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] flex items-start justify-between gap-3 cursor-pointer hover:bg-[#f8f9fa] dark:hover:bg-[#181e24]">
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    2. ملفات التفضيلات والمظهر
                  </div>
                  <p className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
                    تحفظ الوضع الفاتح/الداكن، حجم الخط، عرض الصفحة، وحالة الأشرطة
                    الجانبية عبر الزيارات.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefEnabled}
                  onChange={(e) => setPrefEnabled(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#3366cc] cursor-pointer shrink-0"
                />
              </label>

              {/* Category 3: Reading History */}
              <label className="p-3 border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] flex items-start justify-between gap-3 cursor-pointer hover:bg-[#f8f9fa] dark:hover:bg-[#181e24]">
                <div className="space-y-0.5">
                  <div className="font-semibold">
                    3. ملفات سجل المقالات المقروءة
                  </div>
                  <p className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
                    تحتفظ بقائمة آخر 8 مقالات زرتها في القائمة الجانبية لتسهيل
                    الرجوع إليها بسرعة.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={historyEnabled}
                  onChange={(e) => setHistoryEnabled(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#3366cc] cursor-pointer shrink-0"
                />
              </label>

              {/* Active Cookies Summary Table */}
              <div className="border-t border-[#eaecf0] dark:border-[#272c33] pt-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-[#54595d] dark:text-[#a2a9b1]">
                    ملفات تعريف الارتباط المخزنة حالياً في المتصفح:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClearNonEssential();
                      setPrefEnabled(false);
                      setHistoryEnabled(false);
                      setActiveCookies(listActiveWikiCookies());
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[#d33] dark:text-[#ff6b6b] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    مسح غير الأساسية
                  </button>
                </div>
                <div className="divide-y divide-[#eaecf0] dark:divide-[#272c33] border border-[#eaecf0] dark:border-[#272c33] rounded-[2px] text-[11.5px]">
                  {activeCookies.map((c) => (
                    <div
                      key={c.name}
                      className="px-2.5 py-1.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <code className="font-mono text-[11px] text-[#3366cc] dark:text-[#6b9eff]">
                          {c.name}
                        </code>
                        <div className="text-[11px] text-[#54595d] dark:text-[#a2a9b1] truncate">
                          {c.label}
                        </div>
                      </div>
                      <span
                        className={`text-[10.5px] font-semibold shrink-0 ${
                          c.active
                            ? 'text-[#14866d] dark:text-[#5ad1b6]'
                            : 'text-[#72777d] dark:text-[#8c9299]'
                        }`}
                      >
                        {c.active ? 'نشط' : 'غير مخزن'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <footer className="px-5 py-3 bg-[#f8f9fa] dark:bg-[#1b222a] border-t border-[#c8ccd1] dark:border-[#3a3d42] flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onAcceptEssentialOnly}
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-[#20272e] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] hover:bg-[#eaecf0] dark:hover:bg-[#2c343d] rounded-[2px] cursor-pointer"
              >
                الأساسية فقط
              </button>
              <button
                type="button"
                onClick={() =>
                  onSaveCustom({
                    preferences: prefEnabled,
                    history: historyEnabled,
                  })
                }
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#3366cc] hover:bg-[#2a54a8] text-white rounded-[2px] cursor-pointer"
              >
                حفظ الإعدادات
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
};
