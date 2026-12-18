const db = require('./index');

async function initSchema() {
  const ddls = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      login VARCHAR(64) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(128) NOT NULL,
      role ENUM('admin','superadmin') NOT NULL DEFAULT 'admin',
      active TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS categories (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      enabled TINYINT(1) NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS products (
      id VARCHAR(64) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      category_id VARCHAR(64),
      price DECIMAL(12,2) NULL,
      unit VARCHAR(64) DEFAULT 'шт',
      roll VARCHAR(128),
      density VARCHAR(128),
      width VARCHAR(128),
      badge VARCHAR(128),
      specs JSON,
      description TEXT,
      image LONGTEXT,
      art VARCHAR(64) DEFAULT 'whiteFold',
      in_stock TINYINT(1) DEFAULT 1,
      recommended TINYINT(1) DEFAULT 0,
      sort_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_products_cat (category_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS slides (
      id VARCHAR(64) PRIMARY KEY,
      title VARCHAR(255),
      caption VARCHAR(500),
      link VARCHAR(500),
      image LONGTEXT,
      art VARCHAR(64) DEFAULT 'cottonField',
      active TINYINT(1) DEFAULT 1,
      sort_order INT DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS settings (
      setting_key VARCHAR(64) PRIMARY KEY,
      setting_value LONGTEXT
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_num VARCHAR(32) NOT NULL,
      company VARCHAR(255),
      contact VARCHAR(255) NOT NULL,
      delivery VARCHAR(255),
      items LONGTEXT,
      total DECIMAL(12,2) DEFAULT 0,
      status VARCHAR(32) DEFAULT 'new',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS audit_log (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT,
      user_name VARCHAR(128),
      action VARCHAR(255),
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_audit_time (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS roles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      slug VARCHAR(64) NOT NULL UNIQUE,
      name VARCHAR(128) NOT NULL,
      is_system TINYINT(1) DEFAULT 0,
      sort_order INT DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS permissions (
      perm_key VARCHAR(64) PRIMARY KEY,
      label VARCHAR(255) NOT NULL,
      group_name VARCHAR(64) NOT NULL,
      sort_order INT DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS role_permissions (
      role_id INT NOT NULL,
      permission_key VARCHAR(64) NOT NULL,
      allowed TINYINT(1) NOT NULL DEFAULT 0,
      PRIMARY KEY (role_id, permission_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS media (
      id VARCHAR(64) PRIMARY KEY,
      filename VARCHAR(255) NOT NULL,
      url VARCHAR(512) NOT NULL,
      original_name VARCHAR(255),
      mime VARCHAR(64),
      size INT DEFAULT 0,
      width INT DEFAULT 0,
      height INT DEFAULT 0,
      alt VARCHAR(255),
      uploaded_by INT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS pages (
      id VARCHAR(64) PRIMARY KEY,
      slug VARCHAR(128) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      content LONGTEXT,
      seo_title VARCHAR(255),
      seo_description VARCHAR(500),
      active TINYINT(1) DEFAULT 1,
      sort_order INT DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS notifications (
      id INT AUTO_INCREMENT PRIMARY KEY,
      channel VARCHAR(32) NOT NULL,
      order_id INT,
      payload JSON,
      status VARCHAR(32),
      error TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  ];

  for (const sql of ddls) await db.query(sql);
  console.log('[db] schema ok');
}

async function columnExists(table, column) {
  const r = await db.query(
    `SELECT 1 FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?`,
    [table, column]
  );
  return r.length > 0;
}

async function addColumn(table, column, ddl) {
  if (await columnExists(table, column)) return;
  await db.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
  console.log(`[migrate] ${table}.${column} added`);
}

async function migrate() {
  // users
  await addColumn('users', 'email', 'VARCHAR(255) NULL');
  await addColumn('users', 'last_login', 'TIMESTAMP NULL');
  await addColumn('users', 'last_ip', 'VARCHAR(64) NULL');
  await addColumn('users', 'token_version', 'INT NOT NULL DEFAULT 0');
  await addColumn('users', 'role_id', 'INT NULL');
  // products
  await addColumn('products', 'slug', 'VARCHAR(160) NULL');
  await addColumn('products', 'sku', 'VARCHAR(64) NULL');
  await addColumn('products', 'status', "ENUM('draft','published') NOT NULL DEFAULT 'published'");
  await addColumn('products', 'seo_title', 'VARCHAR(255) NULL');
  await addColumn('products', 'seo_description', 'VARCHAR(500) NULL');
  await addColumn('products', 'gallery', 'JSON NULL');
  await addColumn('products', 'image_alt', 'VARCHAR(255) NULL');
  // orders
  await addColumn('orders', 'phone', 'VARCHAR(64) NULL');
  await addColumn('orders', 'email', 'VARCHAR(255) NULL');
  await addColumn('orders', 'admin_comment', 'TEXT NULL');
  await addColumn('orders', 'manager_id', 'INT NULL');
  await addColumn('orders', 'updated_at', 'TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
  // slides
  await addColumn('slides', 'badge', 'VARCHAR(128) NULL');
  await addColumn('slides', 'cta1_text', 'VARCHAR(128) NULL');
  await addColumn('slides', 'cta1_link', 'VARCHAR(500) NULL');
  await addColumn('slides', 'cta2_text', 'VARCHAR(128) NULL');
  await addColumn('slides', 'cta2_action', 'VARCHAR(32) NULL');
  await addColumn('slides', 'image_alt', 'VARCHAR(255) NULL');
  await addColumn('slides', 'start_at', 'TIMESTAMP NULL');
  await addColumn('slides', 'end_at', 'TIMESTAMP NULL');
  // categories
  await addColumn('categories', 'slug', 'VARCHAR(128) NULL');
  await addColumn('categories', 'seo_title', 'VARCHAR(255) NULL');
  await addColumn('categories', 'seo_description', 'VARCHAR(500) NULL');
  await addColumn('categories', 'description', 'TEXT NULL');
  await addColumn('categories', 'parent_id', 'VARCHAR(64) NULL');
  await addColumn('categories', 'icon', 'VARCHAR(32) NULL');
  // audit_log
  await addColumn('audit_log', 'ip', 'VARCHAR(64) NULL');

    // уникальные индексы (проверить существование)
  try { await db.query('CREATE UNIQUE INDEX idx_products_slug ON products (slug)'); } catch {}
  try { await db.query('CREATE UNIQUE INDEX idx_categories_slug ON categories (slug)'); } catch {}

  // Одноразовая авто-миграция: сброс «старых» slug'ов (p1-abc) в NULL,
  // чтобы seed.js на этом же старте перегенерировал их из title.
  // Защищено флагом в settings — срабатывает один раз.
    const migDone = await db.query("SELECT 1 FROM settings WHERE setting_key='_migration_slug_v2'");
  if (!migDone.length) {
    const res = await db.query(
      "UPDATE products SET slug=NULL WHERE slug IS NULL OR slug REGEXP '^p[0-9]+-'"
    );
    await db.query(
      "INSERT IGNORE INTO settings (setting_key,setting_value) VALUES ('_migration_slug_v2','1')"
    );
    console.log(`[migrate] slug auto-migration: ${res.affectedRows} products scheduled for re-slug`);
  }

  // Одноразовая миграция: slug для категорий (seed их не задаёт)
  const catMigDone = await db.query("SELECT 1 FROM settings WHERE setting_key='_migration_cat_slug_v1'");
  if (!catMigDone.length) {
    const { uniqueSlug } = require('../utils/slug');
    const noSlug = await db.query('SELECT id, name FROM categories WHERE slug IS NULL');
    for (const c of noSlug) {
      const slug = await uniqueSlug('categories', c.name || c.id, c.id);
      await db.query('UPDATE categories SET slug=? WHERE id=?', [slug, c.id]);
    }
    await db.query(
      "INSERT IGNORE INTO settings (setting_key,setting_value) VALUES ('_migration_cat_slug_v1','1')"
    );
    console.log(`[migrate] category slugs populated: ${noSlug.length}`);
  }
}

module.exports = { initSchema, migrate };
