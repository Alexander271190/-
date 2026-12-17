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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  ];
  for (const sql of ddls) await db.query(sql);
  console.log('[db] schema ok');
}
module.exports = { initSchema };
