async function renderProductPage(slug){
  showProductView();
  const box = $('#productPageView');
  box.innerHTML = '<div class="container" style="padding:30px 0;">Загрузка…</div>';
  try {
    const data = await api.request('/products/public/' + encodeURIComponent(slug));
    const p = data.product;
    const cat = (state.categories || []).find(c => c.id === p.category_id) || {};
    const catHref = cat.slug
      ? '/katalog/' + esc(cat.slug)
      : '/katalog' + (cat.id ? '?cat=' + esc(cat.id) : '');
    const gallery = [p.image, ...(p.gallery || [])].filter(Boolean);
    const mainImg = gallery[0]
      ? `<img src="${esc(gallery[0])}" alt="${esc(p.image_alt || p.title)}" id="productMainImg">`
      : (ART_SVG[p.art] || ART_SVG.whiteFold);
    const thumbs = gallery.length > 1
      ? `<div class="pp-thumbs">${gallery.map((src,i) => `<button class="pp-thumb ${i===0?'active':''}" onclick="switchProductImg('${esc(src)}',this)"><img src="${esc(src)}" alt=""></button>`).join('')}</div>`
      : '';

    box.innerHTML = `
      <div class="container">
        <div class="breadcrumbs">
          <a href="/" data-link>Главная</a> › <a href="${catHref}" data-link>${esc(catName(p.category_id))}</a> › <span>${esc(p.title)}</span>
        </div>
        <div class="pp-grid">
          <div class="pp-gallery">
            <div class="pp-main">${mainImg}</div>
            ${thumbs}
          </div>
          <div class="pp-info">
            <h1>${esc(p.title)}</h1>
            <div class="pp-stock ${p.in_stock ? 'in' : 'out'}">${p.in_stock ? '✓ В наличии на складе' : 'Под заказ'}</div>
            <div class="pp-price">
              ${hasPrice(p) ? `<strong>${formatPrice(p.price)} ₽</strong> <small>/ ${esc(p.unit||'')}</small>` : '<span class="price-on-request">Цена по запросу</span>'}
            </div>
            <div class="pp-actions">
              ${TECH().ordersEnabled === false
              ? `<a class="btn-card-request" style="padding:12px 24px;font-size:15px;text-decoration:none;" href="${esc(telHref(G().phone))}">📞 Заказать по телефону</a>`
             : `<button class="${hasPrice(p) ? 'btn-card-primary' : 'btn-card-request'}" style="padding:12px 24px;font-size:15px;" onclick="addToCart('${esc(p.id)}')">${hasPrice(p) ? 'Добавить в заявку' : 'Запросить стоимость'}</button>`}
             <button class="btn-card-more" style="padding:12px 18px;" onclick="copyProductLink('${esc(p.slug)}')">🔗 Копировать ссылку</button>
              <a class="btn-card-more" href="${catHref}" data-link style="padding:12px 18px;">Другие товары категории</a>
            </div>

            <table class="specs-table">
              <tr><td>В рулоне / фасовка</td><td><strong>${esc(p.roll || '—')}</strong></td></tr>
              <tr><td>Плотность</td><td><strong>${esc(p.density || '—')}</strong></td></tr>
              <tr><td>Ширина / размер</td><td><strong>${esc(p.width || '—')}</strong></td></tr>
              <tr><td>Артикул</td><td><strong>${esc(p.sku || p.id)}</strong></td></tr>
            </table>
          </div>
        </div>
        <div class="pp-description">
          <h2>Описание</h2>
          <div class="pp-description-content">${p.description || '<p>Описание не заполнено</p>'}</div>
        </div>
        ${data.related?.length ? `
          <div class="pp-related">
            <h2>Похожие товары</h2>
            <div class="products-grid">${data.related.map(renderProductCard).join('')}</div>
          </div>` : ''}
      </div>`;
    document.title = p.seo_title || `${p.title} — купить оптом | ТехТекстиль`;
    const md = document.querySelector('meta[name="description"]');
    if (md) md.content = p.seo_description || (p.description || '').replace(/<[^>]+>/g, '').slice(0, 160);
    window.scrollTo({ top: 0 });
  } catch (e) {
    document.title = 'Товар не найден | ТехТекстиль';
    box.innerHTML = `<div class="container" style="padding:40px 0;text-align:center;"><h2>Товар не найден</h2><p><a href="/" data-link>На главную</a></p></div>`;
  }
}

function switchProductImg(src, btn){
  $('#productMainImg').src = src;
  $$('.pp-thumb').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}
