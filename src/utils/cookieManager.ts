import { AppearanceSettings } from '../types/wiki';

export const COOKIE_NAMES = {
  CONSENT: 'wf_cookie_consent',
  SESSION: 'wf_session_user',
  APPEARANCE: 'wf_appearance',
  UI_STATE: 'wf_ui_state',
  RECENT_ARTICLES: 'wf_recent_articles',
} as const;

export interface CookieConsentPreferences {
  essential: true;
  preferences: boolean;
  history: boolean;
  updatedAt: string;
}

export interface UiCookieState {
  appearancePinned: boolean;
  tocHidden: boolean;
}

export interface RecentArticleCookieEntry {
  slug: string;
  title: string;
}

function isEmbeddedHttps(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      window.self !== window.top
    );
  } catch {
    return typeof window !== 'undefined' && window.location.protocol === 'https:';
  }
}

function buildCookieAttributes(maxAgeSeconds: number): string {
  const isHttps =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  const sameSite = isEmbeddedHttps() ? 'None' : 'Lax';
  const securePart = isHttps || sameSite === 'None' ? '; Secure' : '';
  return `Path=/; Max-Age=${maxAgeSeconds}; SameSite=${sameSite}${securePart}`;
}

export function setCookie(
  name: string,
  value: string,
  maxAgeDays = 365
): void {
  if (typeof document === 'undefined') return;
  const maxAgeSeconds = Math.max(0, Math.floor(maxAgeDays * 86400));
  const encoded = encodeURIComponent(value);
  document.cookie = `${name}=${encoded}; ${buildCookieAttributes(maxAgeSeconds)}`;
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (part.startsWith(prefix)) {
      const rawValue = part.slice(prefix.length);
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

export function deleteCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; ${buildCookieAttributes(0)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function getJsonCookie<T>(name: string): T | null {
  const raw = getCookie(name);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setJsonCookie(
  name: string,
  value: unknown,
  maxAgeDays = 365
): void {
  try {
    setCookie(name, JSON.stringify(value), maxAgeDays);
  } catch {
    // ignore serialization errors
  }
}

export function getCookieConsent(): CookieConsentPreferences | null {
  const parsed = getJsonCookie<Partial<CookieConsentPreferences>>(
    COOKIE_NAMES.CONSENT
  );
  if (!parsed || typeof parsed.preferences !== 'boolean') {
    return null;
  }
  return {
    essential: true,
    preferences: Boolean(parsed.preferences),
    history: Boolean(parsed.history),
    updatedAt: parsed.updatedAt || new Date().toISOString(),
  };
}

export function saveCookieConsent(
  prefs: Pick<CookieConsentPreferences, 'preferences' | 'history'>
): CookieConsentPreferences {
  const next: CookieConsentPreferences = {
    essential: true,
    preferences: prefs.preferences,
    history: prefs.history,
    updatedAt: new Date().toISOString(),
  };
  setJsonCookie(COOKIE_NAMES.CONSENT, next, 365);

  if (!next.preferences) {
    deleteCookie(COOKIE_NAMES.APPEARANCE);
    deleteCookie(COOKIE_NAMES.UI_STATE);
  }
  if (!next.history) {
    deleteCookie(COOKIE_NAMES.RECENT_ARTICLES);
  }

  return next;
}

export function clearNonEssentialCookies(): void {
  deleteCookie(COOKIE_NAMES.APPEARANCE);
  deleteCookie(COOKIE_NAMES.UI_STATE);
  deleteCookie(COOKIE_NAMES.RECENT_ARTICLES);
}

export function getSessionUserCookie(): string | null {
  const val = getCookie(COOKIE_NAMES.SESSION);
  return val && val.trim().length > 0 ? val : null;
}

export function setSessionUserCookie(username: string | null): void {
  if (!username) {
    deleteCookie(COOKIE_NAMES.SESSION);
    return;
  }
  setCookie(COOKIE_NAMES.SESSION, username, 30);
}

export function getAppearanceCookie(): AppearanceSettings | null {
  const parsed = getJsonCookie<Partial<AppearanceSettings>>(
    COOKIE_NAMES.APPEARANCE
  );
  if (!parsed) return null;
  const textSize =
    parsed.textSize === 'small' ||
    parsed.textSize === 'standard' ||
    parsed.textSize === 'large'
      ? parsed.textSize
      : 'standard';
  const width =
    parsed.width === 'standard' || parsed.width === 'wide'
      ? parsed.width
      : 'standard';
  const colorMode =
    parsed.colorMode === 'light' ||
    parsed.colorMode === 'dark' ||
    parsed.colorMode === 'auto'
      ? parsed.colorMode
      : 'light';
  return { textSize, width, colorMode };
}

export function setAppearanceCookie(
  settings: AppearanceSettings,
  allowed: boolean
): void {
  if (!allowed) return;
  setJsonCookie(COOKIE_NAMES.APPEARANCE, settings, 365);
}

export function getUiStateCookie(): UiCookieState | null {
  const parsed = getJsonCookie<Partial<UiCookieState>>(COOKIE_NAMES.UI_STATE);
  if (!parsed) return null;
  return {
    appearancePinned:
      typeof parsed.appearancePinned === 'boolean'
        ? parsed.appearancePinned
        : true,
    tocHidden:
      typeof parsed.tocHidden === 'boolean' ? parsed.tocHidden : false,
  };
}

export function setUiStateCookie(state: UiCookieState, allowed: boolean): void {
  if (!allowed) return;
  setJsonCookie(COOKIE_NAMES.UI_STATE, state, 365);
}

export function getRecentArticlesCookie(): RecentArticleCookieEntry[] {
  const parsed = getJsonCookie<RecentArticleCookieEntry[]>(
    COOKIE_NAMES.RECENT_ARTICLES
  );
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item) =>
      item &&
      typeof item.slug === 'string' &&
      typeof item.title === 'string' &&
      item.slug.length > 0
  );
}

export function recordRecentArticleCookie(
  entry: RecentArticleCookieEntry,
  allowed: boolean
): RecentArticleCookieEntry[] {
  if (!allowed) return [];
  const current = getRecentArticlesCookie().filter(
    (item) => item.slug !== entry.slug
  );
  const next = [entry, ...current].slice(0, 8);
  setJsonCookie(COOKIE_NAMES.RECENT_ARTICLES, next, 90);
  return next;
}

export function listActiveWikiCookies(): Array<{
  name: string;
  label: string;
  category: 'أساسي' | 'التفضيلات' | 'السجل';
  active: boolean;
}> {
  return [
    {
      name: COOKIE_NAMES.CONSENT,
      label: 'حفظ اختيارات ملفات تعريف الارتباط',
      category: 'أساسي',
      active: getCookie(COOKIE_NAMES.CONSENT) !== null,
    },
    {
      name: COOKIE_NAMES.SESSION,
      label: 'حفظ جلسة تسجيل الدخول للمحرر',
      category: 'أساسي',
      active: getCookie(COOKIE_NAMES.SESSION) !== null,
    },
    {
      name: COOKIE_NAMES.APPEARANCE,
      label: 'تفضيلات المظهر (الوضع الداكن، حجم النص، العرض)',
      category: 'التفضيلات',
      active: getCookie(COOKIE_NAMES.APPEARANCE) !== null,
    },
    {
      name: COOKIE_NAMES.UI_STATE,
      label: 'إعدادات الأشرطة الجانبية وجدول المحتويات',
      category: 'التفضيلات',
      active: getCookie(COOKIE_NAMES.UI_STATE) !== null,
    },
    {
      name: COOKIE_NAMES.RECENT_ARTICLES,
      label: 'آخر المقالات المقروءة للعودة السريعة',
      category: 'السجل',
      active: getCookie(COOKIE_NAMES.RECENT_ARTICLES) !== null,
    },
  ];
}
