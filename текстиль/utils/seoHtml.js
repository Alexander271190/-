function escAttr(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

function injectMeta(html, { title, description, ogImage, canonical, jsonLd }) {
  const esc = escAttr;
  let out = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title || 'ТехТекстиль')}</title>`);
  const metas = `
    <meta name="description" content="${esc(description || '')}">
    <meta property="og:title" content="${esc(title || '')}">
    <meta property="og:description" content="${esc(description || '')}">
    ${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
    ${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}
    ${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
  `;
  out = out.replace(/<\/head>/, metas + '</head>');
  return out;
}

module.exports = { injectMeta, escAttr };
