import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { WikiRoute } from '../types/wiki';

const CAPTCHA_WORDS = [
  'ويكي فيلي',
  'زاغروس',
  'خانقين',
  'بشتكوه',
  'الفيليين',
  'مندلي',
  'نوروز',
];

interface AuthPagesProps {
  mode: 'login' | 'register';
  isRemoteBackend?: boolean;
  totalArticles: number;
  totalRevisions: number;
  onLogin: (
    username: string,
    password: string
  ) => Promise<string | null> | string | null;
  onRegister: (
    username: string,
    password: string,
    email?: string
  ) => Promise<string | null> | string | null;
  onQuickDemoLogin: () => void;
  onNavigate: (route: WikiRoute) => void;
}

export const AuthPages: React.FC<AuthPagesProps> = ({
  mode,
  isRemoteBackend = false,
  totalArticles,
  totalRevisions,
  onLogin,
  onRegister,
  onQuickDemoLogin,
  onNavigate,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [captchaIdx, setCaptchaIdx] = useState(0);
  const [captchaInput, setCaptchaInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const currentCaptcha = useMemo(
    () => CAPTCHA_WORDS[captchaIdx % CAPTCHA_WORDS.length],
    [captchaIdx]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser || trimmedUser.length < 3) {
      setError('يجب أن يتكون اسم المستخدم من 3 أحرف على الأقل.');
      return;
    }

    if (password.length < 6) {
      setError('يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.');
      return;
    }

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('كلمتا المرور غير متطابقتين.');
        return;
      }
      if (captchaInput.trim() !== currentCaptcha) {
        setError('كلمة التحقق الأمني غير صحيحة. يرجى إعادة المحاولة.');
        setCaptchaIdx((i) => i + 1);
        setCaptchaInput('');
        return;
      }
      setSubmitting(true);
      try {
        const err = await onRegister(
          trimmedUser,
          password,
          email.trim() || undefined
        );
        if (err) setError(err);
      } finally {
        setSubmitting(false);
      }
    } else {
      setSubmitting(true);
      try {
        const err = await onLogin(trimmedUser, password);
        if (err) setError(err);
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="space-y-5">
      <header className="pb-1.5 border-b border-[#a2a9b1] dark:border-[#3a3d42]">
        <h1 className="font-wiki-serif text-[1.9rem] font-normal text-[#202122] dark:text-[#eaecf0]">
          {mode === 'register' ? 'إنشاء حساب' : 'دخول'}
        </h1>
        <div className="text-xs text-[#54595d] dark:text-[#a2a9b1] mt-1">
          من ويكي فيلي، الموسوعة الحرة للكرد الفيليين
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 space-y-4 max-w-md"
        >
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs bg-[#fee7e6] dark:bg-[#3d1a1a] border border-[#d33] text-[#900] dark:text-[#ff9c9c] rounded-[2px]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="wiki-auth-user"
              className="block text-sm font-medium text-[#202122] dark:text-[#eaecf0] mb-1"
            >
              اسم المستخدم
            </label>
            <input
              id="wiki-auth-user"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="أدخل اسم المستخدم"
              className="w-full h-9 px-3 text-sm bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc]"
            />
            {mode === 'register' && (
              <p className="text-[11.5px] text-[#54595d] dark:text-[#a2a9b1] mt-1">
                سيكون اسم مستخدمك علنياً في تاريخ تعديلات المقالات وصفحات النقاش.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="wiki-auth-pass"
              className="block text-sm font-medium text-[#202122] dark:text-[#eaecf0] mb-1"
            >
              كلمة المرور
            </label>
            <input
              id="wiki-auth-pass"
              type="password"
              required
              autoComplete={
                mode === 'register' ? 'new-password' : 'current-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة المرور"
              className="w-full h-9 px-3 text-sm bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc]"
            />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label
                  htmlFor="wiki-auth-confirm"
                  className="block text-sm font-medium text-[#202122] dark:text-[#eaecf0] mb-1"
                >
                  تأكيد كلمة المرور
                </label>
                <input
                  id="wiki-auth-confirm"
                  type="password"
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="أعد إدخال كلمة المرور"
                  className="w-full h-9 px-3 text-sm bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc]"
                />
              </div>

              <div>
                <label
                  htmlFor="wiki-auth-email"
                  className="block text-sm font-medium text-[#202122] dark:text-[#eaecf0] mb-1"
                >
                  عنوان البريد الإلكتروني (اختياري)
                </label>
                <input
                  id="wiki-auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  dir="ltr"
                  className="w-full h-9 px-3 text-sm text-right bg-white dark:bg-[#181e24] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc]"
                />
                <p className="text-[11.5px] text-[#54595d] dark:text-[#a2a9b1] mt-1">
                  يُستخدم لاستعادة الحساب عند نسيان كلمة المرور، ولن يظهر للعامة.
                </p>
              </div>

              {/* MediaWiki FancyCaptcha Verification */}
              <div className="p-3.5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#c8ccd1] dark:border-[#3a3d42] rounded-[2px] space-y-2.5">
                <div className="text-xs font-semibold text-[#202122] dark:text-[#eaecf0]">
                  التحقق الأمني (CAPTCHA)
                </div>
                <div className="flex items-center justify-between gap-3 bg-white dark:bg-[#101418] border border-[#a2a9b1] dark:border-[#54595d] px-4 py-2.5 rounded-[2px]">
                  <span
                    aria-label="كلمة التحقق"
                    className="font-wiki-serif text-2xl tracking-[0.14em] italic font-bold text-[#202122] dark:text-[#eaecf0] select-none"
                  >
                    {currentCaptcha}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCaptchaIdx((i) => i + 1)}
                    className="flex items-center gap-1 text-xs wiki-link cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>تحديث</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  placeholder="أدخل الكلمة الظاهرة أعلاه"
                  className="w-full h-9 px-3 text-sm bg-white dark:bg-[#101418] text-[#202122] dark:text-[#eaecf0] border border-[#a2a9b1] dark:border-[#54595d] rounded-[2px] focus:outline-none focus:border-[#3366cc]"
                />
              </div>
            </>
          )}

          {mode === 'login' && (
            <label className="flex items-center gap-2 text-xs text-[#202122] dark:text-[#eaecf0] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[#3366cc]"
              />
              <span>تذكر دخولي (لمدة تصل إلى 365 يوماً)</span>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2 px-4 text-sm font-semibold bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white rounded-[2px] transition-colors cursor-pointer"
          >
            {submitting
              ? 'جارٍ المعالجة...'
              : mode === 'register'
              ? 'أنشئ حسابك'
              : 'دخول'}
          </button>

          <div className="pt-2 border-t border-[#eaecf0] dark:border-[#272c33] space-y-2.5 text-xs text-center">
            {mode === 'login' ? (
              <div className="space-y-2">
                <p className="text-[#54595d] dark:text-[#a2a9b1]">
                  ليس لديك حساب في ويكي فيلي بعد؟
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'register' })}
                  className="w-full py-2 px-4 font-semibold bg-[#f8f9fa] dark:bg-[#20272e] text-[#3366cc] dark:text-[#6b9eff] border border-[#a2a9b1] dark:border-[#54595d] hover:bg-[#eaecf0] dark:hover:bg-[#2c343d] rounded-[2px] cursor-pointer"
                >
                  انضم إلى ويكي فيلي (إنشاء حساب)
                </button>
              </div>
            ) : (
              <p className="text-[#54595d] dark:text-[#a2a9b1]">
                لديك حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'login' })}
                  className="wiki-link font-semibold"
                >
                  سجل الدخول
                </button>
              </p>
            )}

            {!isRemoteBackend && (
              <button
                type="button"
                onClick={onQuickDemoLogin}
                className="wiki-link block mx-auto pt-1"
              >
                الدخول السريع بحساب محرر تجريبي (محرر_فيلي)
              </button>
            )}
          </div>
        </form>

        {/* Official Wikipedia-Style Benefits & Community Stats Column */}
        <aside className="lg:col-span-6 p-5 bg-[#f8f9fa] dark:bg-[#181e24] border border-[#eaecf0] dark:border-[#272c33] rounded-[2px] space-y-5">
          <div>
            <h2 className="font-wiki-serif text-xl font-bold text-[#202122] dark:text-[#eaecf0]">
              ويكي فيلي يصنعها أشخاص مثلك.
            </h2>
            <p className="text-sm text-[#54595d] dark:text-[#a2a9b1] mt-1.5 leading-relaxed">
              يتيح لك إنشاء حساب مجاني توثيق المقالات الفيلية، وإنشاء صفحات جديدة، ومتابعة التعديلات عبر قائمة المراقبة، وتخصيص واجهة القراءة باسم مستخدمك.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[#eaecf0] dark:border-[#272c33] text-center">
            <div>
              <div className="text-lg font-bold text-[#202122] dark:text-[#eaecf0] tabular-nums">
                {(94280 + totalRevisions).toLocaleString('en-US')}
              </div>
              <div className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
                تعديل
              </div>
            </div>
            <div>
              <div className="text-lg font-bold text-[#202122] dark:text-[#eaecf0] tabular-nums">
                {(4812 + totalArticles).toLocaleString('en-US')}
              </div>
              <div className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
                مقالة
              </div>
            </div>
            <div>
              <div className="text-lg font-bold text-[#202122] dark:text-[#eaecf0] tabular-nums">
                640
              </div>
              <div className="text-xs text-[#54595d] dark:text-[#a2a9b1]">
                مساهم نشط
              </div>
            </div>
          </div>

          <ul className="text-xs text-[#54595d] dark:text-[#a2a9b1] list-disc pr-5 space-y-1.5 pt-2 border-t border-[#eaecf0] dark:border-[#272c33]">
            <li>إنشاء مقالات جديدة وربطها بالتصنيفات الرسمية للموسوعة.</li>
            <li>حفظ المقالات المفضلة في «قائمة المراقبة» لمتابعة أحدث تغييراتها.</li>
            <li>المشاركة الموقّعة في صفحات النقاش والميدان.</li>
            <li>تخصيص حجم النص وعرض الصفحة والوضع الفاتح والداكن.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
};
