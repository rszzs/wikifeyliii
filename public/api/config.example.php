<?php
declare(strict_types=1);

/**
 * Hostinger MySQL Configuration Template for Wiki Feyli (ويكي فيلي).
 *
 * Deployment steps on Hostinger hPanel:
 * 1. Create a MySQL database & user in hPanel -> Databases.
 * 2. Import `database.sql` via phpMyAdmin.
 * 3. Copy or rename this file to `api/config.php` on Hostinger and fill in
 *    your database credentials (or set DB_HOST/DB_NAME/DB_USER/DB_PASS env vars).
 * 4. Keep `api/config.php` private — direct web access is blocked by `.htaccess`.
 */

return [
    'db_host' => getenv('DB_HOST') ?: 'localhost',
    'db_port' => (int) (getenv('DB_PORT') ?: 3306),
    'db_name' => getenv('DB_NAME') ?: '',
    'db_user' => getenv('DB_USER') ?: '',
    'db_pass' => getenv('DB_PASS') ?: '',
    'site_url' => getenv('APP_URL') ?: '',
];
