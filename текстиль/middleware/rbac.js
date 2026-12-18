const db = require('../db');

let permsCache = { v: null, ts: 0 };
let rolePermsCache = {};   // role_id -> Set(keys)

const PERMISSIONS = [
  { key:'products.view',      label:'Просмотр товаров',           group:'products' },
  { key:'products.create',    label:'Создание товаров',           group:'products' },
  { key:'products.edit',      label:'Редактирование товаров',     group:'products' },
  { key:'products.delete',    label:'Удаление товаров',           group:'products' },
  { key:'products.reorder',   label:'Порядок товаров',            group:'products' },
  { key:'products.duplicate', label:'Дублирование товаров',       group:'products' },
  { key:'products.import',    label:'Импорт товаров',             group:'products' },
  { key:'products.export',    label:'Экспорт товаров',            group:'products' },
  { key:'categories.edit',    label:'Редактирование категорий',   group:'categories' },
  { key:'categories.delete',  label:'Удаление категорий',         group:'categories' },
  { key:'slider.edit',        label:'Редактирование слайдера',    group:'content' },
  { key:'content.edit',       label:'Редактирование текстов',     group:'content' },
  { key:'delivery.edit',      label:'Редактирование доставки',    group:'content' },
  { key:'pages.edit',         label:'Редактирование страниц',     group:'content' },
  { key:'media.upload',       label:'Загрузка изображений',       group:'media' },
  { key:'media.manage',       label:'Медиабиблиотека',            group:'media' },
  { key:'orders.view',        label:'Просмотр заявок',            group:'orders' },
  { key:'orders.edit',        label:'Обработка заявок',           group:'orders' },
  { key:'orders.export',      label:'Экспорт заявок',             group:'orders' },
  { key:'logs.view',          label:'Журнал действий',            group:'system' },
  { key:'users.manage',       label:'Пользователи и роли',        group:'system' },
  { key:'settings.general',   label:'Общие настройки',            group:'system' },
  { key:'settings.tech',      label:'Технические настройки',      group:'system' },
  { key:'settings.design',    label:'Дизайн и карточки',          group:'system' },
  { key:'settings.seo',       label:'SEO',                        group:'system' },
  { key:'backup.manage',      label:'Бэкапы и сброс',             group:'system' }
];

async function ensurePermissionsSeeded() {
  for (let i = 0; i < PERMISSIONS.length; i++) {
    const p = PERMISSIONS[i];
    await db.query(
      'INSERT INTO permissions (perm_key,label,group_name,sort_order) VALUES (?,?,?,?) ' +
      'ON DUPLICATE KEY UPDATE label=VALUES(label), group_name=VALUES(group_name)',
      [p.key, p.label, p.group, i]
    );
  }
}

async function getAllPermissions() {
  if (permsCache.v && Date.now() - permsCache.ts < 60000) return permsCache.v;
  const rows = await db.query('SELECT * FROM permissions ORDER BY sort_order ASC');
  permsCache = { v: rows, ts: Date.now() };
  return rows;
}

async function getRolePermissions(roleId) {
  if (rolePermsCache[roleId]) return rolePermsCache[roleId];
  const rows = await db.query(
    'SELECT permission_key FROM role_permissions WHERE role_id=? AND allowed=1',
    [roleId]
  );
  const set = new Set(rows.map(r => r.permission_key));
  rolePermsCache[roleId] = set;
  return set;
}

function invalidateRoleCache(roleId) {
  if (roleId) delete rolePermsCache[roleId];
  else rolePermsCache = {};
}

async function getPermissionsForUser(user) {
  if (!user) return new Set();
  const roles = await db.query('SELECT * FROM roles WHERE slug=?', [user.role]);
  if (!roles.length) return new Set();
  return getRolePermissions(roles[0].id);
}

module.exports = {
  PERMISSIONS, ensurePermissionsSeeded,
  getAllPermissions, getRolePermissions, invalidateRoleCache, getPermissionsForUser
};
