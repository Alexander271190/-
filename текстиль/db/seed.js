const bcrypt = require('bcryptjs');
const db = require('./index');

const SETTINGS = {
  general: {
    brandName: 'ООО «ТехТекстиль»',
    domain: 'текстиль124.рф • Опт и розница',
    legalName: 'ООО «ТехТекстиль»',
    address: 'г. Красноярск, ул. Затонская 18, стр. 1, пом. 1',
    fullAddress: '660010, г. Красноярск, ул. Затонская 18, стр. 1, пом. 1',
    hours: 'Пн–Пт 9:00–18:00',
    vatNote: 'ООО «ТехТекстиль» • Работаем с НДС 20%',
    email: 'stupen1@mail.ru',
    phone: '+7 (391) 213-18-26',
    phone2: '+7 (906) 911-95-65',
    priceListLabel: 'Скачать прайс-лист (CSV)',
    requisites: { ogrn: '1152468006701', inn: '2464117387', kpp: '246401001' },
    footerBottomLeft: '© 2000–2026 Интернет-магазин ТехТекстиль124.рф • ООО «ТехТекстиль»',
    footerBottomRight: 'Оптовые поставки текстиля и хозтоваров по Красноярскому краю и РФ'
  },
  content: {
    rateNotice: 'в связи с курсовой волатильностью цены на рулоны и опт уточняйте по телефону',
    rateNoticeRight: 'Отгрузка от 1 рулона • Безнал / НДС / Отсрочка',
    heroTag: '🏭 Текстиль из Иваново и хозтовары со склада в Красноярске',
    heroTitle: 'Оптовые поставки текстиля, спецодежды и хозтоваров для предприятий',
    heroSubtitle: 'Работаем с юридическими лицами по договору и безналичному расчёту с НДС 20%, а также отпускаем от 1 рулона для небольших организаций и частных клиентов.',
    heroFeatures: [
      '✓ Отгрузка от 1 рулона / мешка',
      '✓ Полный пакет документов (УПД, счёт, сертификаты)',
      '✓ Доставка по Красноярску и ТК по РФ'
    ],
    heroBtn1: 'Перейти в каталог',
    heroBtn2: 'Скачать прайс-лист',
    rfqTitle: 'Быстрый запрос прайса или счёта',
    rfqSubtitle: 'Отправим актуальные цены и наличие в течение 15 минут в рабочее время',
    rfqOptions: [
      'Нужен прайс-лист на весь ассортимент',
      'Брезент, марля, вафельное полотно',
      'Перчатки, рукавицы, ветошь, хозтовары',
      'КП для тендера / госзакупки'
    ],
    b2bItems: [
      { icon: '₽', title: 'Работаем с НДС и без НДС', desc: 'Безналичный расчёт, счёт на оплату за 15 минут.' },
      { icon: '📦', title: 'Склад в Красноярске', desc: 'Отгрузка со склада по адресу ул. Затонская, 18 в день оплаты.' },
      { icon: '🏭', title: 'Текстиль из Иваново', desc: 'Бязь, вафельное полотно, марля, брезент и мешковина напрямую от производителей.' },
      { icon: '📄', title: 'Гибкие условия опта', desc: 'Скидки от объёма, работа по договору оферты.' }
    ]
  },
  delivery: {
    deliveryOptions: [
      'Самовывоз со склада: г. Красноярск, ул. Затонская 18',
      'Доставка по Красноярску',
      'Отправка ТК по РФ (Деловые Линии / СДЭК / КИТ)'
    ]
  },
  colors: { primary: '#388e3c', accent: '#f59e0b' },
  visibility: { topbar: true, rateNotice: true, subnav: true, slider: true, hero: true, rfq: true, b2b: true, sidebarCard: true, footer: true },
  slider: { autoplay: true, interval: 4500, height: 320, effect: 'fade', showArrows: true, showDots: true },
  cardSettings: { columns: 3, thumbHeight: 175, bgColor: '#ffffff', borderColor: '#dfe6e2', priceColor: '#1b4332', radius: 14, showSpecs: true, showBadge: true, hoverLift: true },
  permissions: { adminCanEditProducts: true, adminCanAddProducts: true, adminCanDeleteProducts: true, adminCanReorderProducts: true, adminCanUploadImages: true, adminCanEditCategories: true, adminCanEditSlider: true, adminCanEditContent: true, adminCanEditDelivery: true },
  tech: { siteTitle: 'ООО «ТехТекстиль» — Текстиль и хозтовары оптом и в розницу | Красноярск', metaDescription: 'Текстиль и хозтовары оптом и в розницу в Красноярске.', customCss: '', analyticsCode: '', maintenanceMode: false, maintenanceText: 'Сайт на техническом обслуживании.', showRecommended: true, recommendedTitle: 'Рекомендуем', recommendedCount: 4 }
};

const CATEGORIES = [
  { id: 'brezent', name: 'Брезент' }, { id: 'byaz', name: 'Бязь' }, { id: 'vaflya', name: 'Вафельное полотно' },
  { id: 'venik', name: 'Веник' }, { id: 'vetosh', name: 'Ветошь Х/Б' }, { id: 'madapolam', name: 'Мадаполам' },
  { id: 'marlya', name: 'Марля' }, { id: 'meshkovina', name: 'Мешковина' }, { id: 'netkanoe', name: 'Нетканое полотно' },
  { id: 'netkol', name: 'Неткол' }, { id: 'perch-res', name: 'Перчатки резиновые' }, { id: 'perch-trik', name: 'Перчатки трикотажные' },
  { id: 'rukavicy', name: 'Рукавицы' }, { id: 'salfetki', name: 'Технические салфетки обтирочные' },
  { id: 'hoztovary', name: 'Хозтовары' }, { id: 'himiya', name: 'Химия бытовая' }
];

const PRODUCTS = [
  { id: 'p1', category_id: 'brezent', title: 'Брезент сквп плотность 450г/м2', price: null, unit: 'рулон', roll: '50 м', density: '450 г/м²', width: '150 см', badge: 'Рулон', specs: ['450 г/м²','ПВХ / СКВП','Опт и розница'], description: 'Брезентовая ткань повышенной плотности 450 г/м².', art: 'greenRoll', in_stock: 1, recommended: 0 },
  { id: 'p2', category_id: 'byaz', title: 'Бязь отбеленная, плотность 100 гр.м2', price: 11650, unit: 'рулон', roll: '100 м', density: '100 г/м²', width: '150 см', badge: 'В наличии', specs: ['100 г/м²','Отбеленная','Рулон'], description: 'Бязь отбеленная хлопчатобумажная.', art: 'whiteFold', in_stock: 1, recommended: 0 },
  { id: 'p3', category_id: 'vaflya', title: 'Вафельное полотно отбеленное шир. 40 см., плотность 110 гр/м2', price: null, unit: 'рулон 60 п.м', roll: '60 м', density: '110 гр./м2', width: '40 см', badge: 'Рулон 60 м', specs: ['110 г/м²','Ширина 40 см','60 м в рулоне'], description: 'Вафельное полотно отбеленное, произведено в Иваново.', art: 'waffleRoll', in_stock: 1, recommended: 1 },
  { id: 'p4', category_id: 'netkanoe', title: 'Нетканое полотно ХПП плотность 160г/м2±10г', price: 2408, unit: 'рулон', roll: '50 м', density: '160 г/м²', width: '150 см', badge: 'В наличии', specs: ['160 г/м²','ХПП'], description: 'Холстопрошивное нетканое полотно.', art: 'greyRoll', in_stock: 1, recommended: 1 },
  { id: 'p5', category_id: 'marlya', title: 'Марля медицинская плотность 26г/м2', price: 16700, unit: 'рулон', roll: '1000 м', density: '26 г/м²', width: '90 см', badge: 'В наличии', specs: ['26 г/м²','Отбеленная'], description: 'Марля медицинская отбеленная.', art: 'gauzeRoll', in_stock: 1, recommended: 1 },
  { id: 'p6', category_id: 'vetosh', title: 'Ветошь х/б трикотаж цветной', price: 850, unit: 'мешок 10 кг', roll: 'мешок', density: 'Сортированная', width: '—', badge: 'Мешок', specs: ['Трикотаж','10 кг'], description: 'Обтирочная ветошь из цветного трикотажа.', art: 'ragPile', in_stock: 1, recommended: 1 },
  { id: 'p7', category_id: 'hoztovary', title: 'Салфетка х/б ХПП для мытья полов 1,20х0,70м', price: 1974, unit: 'уп. 10 шт.', roll: 'упаковка', density: 'Плотная', width: '120 × 70 см', badge: 'В наличии', specs: ['1,20×0,70 м','ХПП'], description: 'Хозяйственная салфетка из ХПП.', art: 'ragPile', in_stock: 1, recommended: 0 },
  { id: 'p8', category_id: 'venik', title: 'Веник сорго за 50 шт.', price: 5760, unit: 'упак. 50 шт.', roll: '50 шт.', density: 'Натуральное сорго', width: '—', badge: '50 шт.', specs: ['Сорго','50 шт.'], description: 'Хозяйственный веник из сорго.', art: 'broom', in_stock: 1, recommended: 0 },
  { id: 'p9', category_id: 'perch-trik', title: 'Перчатки трикотажные х/б с ПВХ-точкой (уп. 100 пар)', price: 2900, unit: 'упак. 100 пар', roll: 'упак. 100 пар', density: '5 нитей', width: 'Размер 10', badge: 'В наличии', specs: ['Х/Б','ПВХ','100 пар'], description: 'Рабочие трикотажные перчатки.', art: 'gloves', in_stock: 1, recommended: 0 },
  { id: 'p10', category_id: 'meshkovina', title: 'Мешковина джутовая плотность 340 г/м2', price: 4200, unit: 'рулон', roll: '50 м', density: '340 г/м²', width: '100 см', badge: 'Под заказ', specs: ['340 г/м²','Джут'], description: 'Мешковина из натурального джута.', art: 'greenRoll', in_stock: 0, recommended: 0 },
  { id: 'p11', category_id: 'rukavicy', title: 'Рукавицы брезентовые (12 пар)', price: 1680, unit: 'дюжина 12 пар', roll: '12 пар', density: '450 г/м²', width: 'Размер 10', badge: 'В наличии', specs: ['Брезент','12 пар'], description: 'Брезентовые рукавицы повышенной прочности.', art: 'gloves', in_stock: 1, recommended: 0 },
  { id: 'p12', category_id: 'perch-res', title: 'Перчатки резиновые латексные (50 пар)', price: 3750, unit: 'упак. 50 пар', roll: '50 пар', density: 'Латекс', width: 'M/L', badge: 'В наличии', specs: ['Латекс','50 пар'], description: 'Хозяйственные латексные перчатки.', art: 'gloves', in_stock: 1, recommended: 0 }
];

const SLIDES = [
  { id: 's1', title: 'Хлопок и натуральные ткани из Иваново', caption: 'Оптовые поставки для предприятий', link: '#catalog', art: 'cottonField', active: 1 },
  { id: 's2', title: 'Вафельное полотно и бязь', caption: 'Мягкость, прочность и соответствие стандартам', link: '#catalog', art: 'cottonClose', active: 1 },
  { id: 's3', title: 'Рулоны со склада в Красноярске', caption: 'Отгрузка от 1 рулона', link: '#catalog', art: 'fabricRolls', active: 1 },
  { id: 's4', title: 'Текстиль и хозтовары для бизнеса', caption: 'Работаем с НДС 20%', link: '#b2bStrip', art: 'warehouse', active: 1 }
];

async function seedInitialData() {
  const u = await db.query('SELECT COUNT(*) c FROM users');
  if (Number(u[0].c) === 0) {
    const sh = await bcrypt.hash('super123', 10);
    const ah = await bcrypt.hash('admin123', 10);
    await db.query('INSERT INTO users (login,password_hash,name,role,active) VALUES (?,?,?,?,1)', ['super', sh, 'Суперадмин', 'superadmin']);
    await db.query('INSERT INTO users (login,password_hash,name,role,active) VALUES (?,?,?,?,1)', ['admin', ah, 'Администратор', 'admin']);
    console.log('[seed] users: super/super123, admin/admin123');
  }
  const c = await db.query('SELECT COUNT(*) c FROM categories');
  if (Number(c[0].c) === 0) {
    for (let i = 0; i < CATEGORIES.length; i++) {
      await db.query('INSERT INTO categories (id,name,sort_order) VALUES (?,?,?)', [CATEGORIES[i].id, CATEGORIES[i].name, i + 1]);
    }
  }
  const p = await db.query('SELECT COUNT(*) c FROM products');
  if (Number(p[0].c) === 0) {
    for (let i = 0; i < PRODUCTS.length; i++) {
      const x = PRODUCTS[i];
      await db.query(
        'INSERT INTO products (id,title,category_id,price,unit,roll,density,width,badge,specs,description,art,in_stock,recommended,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
        [x.id, x.title, x.category_id, x.price, x.unit, x.roll, x.density, x.width, x.badge, JSON.stringify(x.specs), x.description, x.art, x.in_stock, x.recommended, i + 1]
      );
    }
  }
  const s = await db.query('SELECT COUNT(*) c FROM slides');
  if (Number(s[0].c) === 0) {
    for (let i = 0; i < SLIDES.length; i++) {
      const x = SLIDES[i];
      await db.query('INSERT INTO slides (id,title,caption,link,art,active,sort_order) VALUES (?,?,?,?,?,?,?)',
        [x.id, x.title, x.caption, x.link, x.art, x.active, i + 1]);
    }
  }
  for (const [k, v] of Object.entries(SETTINGS)) {
    await db.query('INSERT IGNORE INTO settings (setting_key,setting_value) VALUES (?,?)', [k, JSON.stringify(v)]);
  }
  console.log('[seed] done');
}
module.exports = { seedInitialData };
