import {
  RecentChangeEntry,
  WikiArticle,
  WikiUserAccount,
} from '../types/wiki';

const API_BASE = '/api/wiki.php';

// Security: keep bearer token strictly in JS memory (never in localStorage/sessionStorage)
let inMemoryAuthToken: string | null = null;

export interface RemoteUser {
  id: number;
  username: string;
  email?: string | null;
  role?: string;
  signature: string;
  joinedAt: string;
  watchlist: string[];
}

export interface BootstrapResult {
  mode: 'mysql' | 'local';
  articles?: WikiArticle[];
  recentChanges?: RecentChangeEntry[];
  currentUser?: RemoteUser | null;
}

function buildHeaders(withJson = false): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (withJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

export function remoteUserToWikiAccount(u: RemoteUser): WikiUserAccount {
  return {
    username: u.username,
    passwordHash: '',
    email: u.email || undefined,
    joinedAt: u.joinedAt,
    signature: u.signature,
    watchlist: u.watchlist || [],
  };
}

export async function fetchBootstrap(): Promise<BootstrapResult> {
  try {
    const res = await fetch(`${API_BASE}?action=bootstrap`, {
      method: 'GET',
      headers: buildHeaders(false),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { mode: 'local' };
    }
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.configured) {
      return { mode: 'local' };
    }
    return {
      mode: 'mysql',
      articles: Array.isArray(data.articles) ? data.articles : [],
      recentChanges: Array.isArray(data.recentChanges) ? data.recentChanges : [],
      currentUser: data.currentUser || null,
    };
  } catch {
    return { mode: 'local' };
  }
}

export async function apiLogin(
  username: string,
  password: string
): Promise<{ ok: true; user: RemoteUser } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=login`, {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.user || !data?.token) {
      return {
        ok: false,
        error: data?.error || 'تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.',
      };
    }
    inMemoryAuthToken = String(data.token);
    return { ok: true, user: data.user as RemoteUser };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم حالياً.' };
  }
}

export async function apiRegister(
  username: string,
  password: string,
  email?: string
): Promise<{ ok: true; user: RemoteUser } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=register`, {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify({ username, password, email: email || '' }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !data?.user || !data?.token) {
      return {
        ok: false,
        error: data?.error || 'تعذر إنشاء الحساب. يرجى المحاولة مرة أخرى.',
      };
    }
    inMemoryAuthToken = String(data.token);
    return { ok: true, user: data.user as RemoteUser };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم حالياً.' };
  }
}

export async function apiLogout(): Promise<void> {
  try {
    await fetch(`${API_BASE}?action=logout`, {
      method: 'POST',
      headers: buildHeaders(false),
    });
  } catch {
    // ignore network errors on logout
  } finally {
    inMemoryAuthToken = null;
  }
}

export async function apiSaveArticle(
  article: WikiArticle,
  recentChange?: RecentChangeEntry
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=save_article`, {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify({ article, recentChange }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.error || 'تعذر حفظ المقالة في قاعدة البيانات.',
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بخادم قاعدة البيانات.' };
  }
}

export async function apiToggleWatch(
  slug: string
): Promise<{ ok: true; watchlist: string[] } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}?action=toggle_watch`, {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify({ slug }),
    });
    const data = await res.json();
    if (!res.ok || !data?.ok || !Array.isArray(data.watchlist)) {
      return {
        ok: false,
        error: data?.error || 'تعذر تحديث قائمة المراقبة.',
      };
    }
    return { ok: true, watchlist: data.watchlist };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم.' };
  }
}
