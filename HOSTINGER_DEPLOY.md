# دليل نشر موسوعة ويكي فيلي على استضافة هوستينجر (PHP + MySQL)

تم تجهيز الموقع بالكامل للعمل على استضافة **Hostinger Shared Hosting (PHP 8.1+ / MySQL)** مع حفظ جميع المقالات والتعديلات والنقاشات والحسابات مركزياً في قاعدة البيانات بدلاً من `localStorage`، وتشغيل الروابط النظيفة `/wiki/...` ومعاينة واتساب وتليغرام تلقائياً.

## خطوات الرفع على هوستينجر

### 1. بناء ملفات الموقع الجاهزة للرفع
نفّذ أمر البناء:
```bash
npm run build
```
سيحتوي مجلد `dist/` على كافة الملفات المطلوبة للرفع (الواجهة، `.htaccess`، `render.php`، مجلد `api/`، `database.sql`، الأيقونات، وصور المعاينة `og/`).

### 2. إنشاء قاعدة البيانات في لوحة تحكم هوستينجر (hPanel)
1. افتح **hPanel ← Databases ← Management**.
2. أنشئ قاعدة بيانات جديدة ومستخدماً مع كلمة مرور قوية، واحفظ القيم الثلاث:
   - اسم قاعدة البيانات (`db_name`)
   - اسم المستخدم (`db_user`)
   - كلمة المرور (`db_pass`)
3. اضغط **Enter phpMyAdmin** ثم اختر **Import** وارفع ملف `dist/database.sql` لإنشاء الجداول الخمسة (`wiki_articles`, `wiki_recent_changes`, `wiki_users`, `wiki_sessions`, `wiki_watchlist`).

### 3. رفع الملفات إلى `public_html`
1. افتح **File Manager** في هوستينجر وانتقل إلى مجلد `public_html`.
2. ارفع جميع محتويات مجلد `dist/` داخل `public_html` (تأكد من إظهار الملفات المخفية لرفع ملف `.htaccess`).

### 4. إعداد ملف اتصال قاعدة البيانات `api/config.php`
1. داخل `public_html/api/`، انسخ ملف `config.example.php` وأعد تسميته إلى `config.php`.
2. عدّل القيم داخل `api/config.php` ببيانات قاعدة بيانات هوستينجر:
```php
<?php
return [
    'db_host' => 'localhost',
    'db_port' => 3306,
    'db_name' => 'u123456789_wikifeyli',
    'db_user' => 'u123456789_admin',
    'db_pass' => 'كلمة_المرور_القوية',
    'site_url' => 'https://yourdomain.com',
];
```
3. ملف `.htaccess` يمنع الوصول المباشر لملفات `config.php` و`database.sql` و`seo-index.json` تلقائياً.

### 5. التحقق بعد الرفع
- افتح موقعك عبر `https://yourdomain.com` وجرّب إنشاء أول حساب (سيحصل أول حساب مسجّل على صلاحية `admin` تلقائياً).
- جرّب إنشاء مقالة أو تعديل مقالة ثم افتحها من جهاز آخر للتأكد من حفظها في MySQL.
- أرسل أي رابط مثل `https://yourdomain.com/wiki/خانقين` في واتساب أو تليغرام لمشاهدة بطاقة المعاينة بالصورة والعنوان والأيقونة المصغرة.
- أضف `https://yourdomain.com/sitemap.xml` في **Google Search Console**.
