const db = require('../db');

const MAP = {
  а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',
  к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',
  х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'
};

function transliterate(str) {
  return String(str || '').toLowerCase().split('').map(ch => MAP[ch] ?? ch).join('');
}

function slugify(str) {
  return transliterate(str).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 140);
}

async function uniqueSlug(table, base, excludeId = null) {
  const root = slugify(base) || 'item';
  let candidate = root, i = 1;
  while (true) {
    const rows = excludeId
      ? await db.query(`SELECT 1 FROM ${table} WHERE slug=? AND id<>?`, [candidate, excludeId])
      : await db.query(`SELECT 1 FROM ${table} WHERE slug=?`, [candidate]);
    if (!rows.length) return candidate;
    candidate = root + '-' + (++i);
  }
}

module.exports = { transliterate, slugify, uniqueSlug };
