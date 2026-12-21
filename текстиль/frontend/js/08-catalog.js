/* ===== Категории ===== */
function renderCategories(){
  const list = $('#categoryList'); if(!list) return;
  const all = state.products.length;
  const items = [{ id:'all', name:'Все категории', count: all },
    ...state.categories.map(c => ({ id:c.id, name:c.name, count: state.products.filter(p=>p.category_id===c.id).length }))];
  list.innerHTML = items.map(cat =>
    `<li><button class="cat-item ${cat.id===state.currentCategory?'active':''}" onclick="selectCategory('${cat.id}')"><span>${esc(cat.name)}</span><span class="cnt">${cat.count}</span></button></li>`
  ).join('');
  $('#totalCatCounter').textContent = all + ' товаров';
  $('#catalogBtnCount').textContent = all;
}

function selectCategory(id){
  state.currentCategory = id;
  renderCategories(); applyFilters();
  if (document.body.classList.contains('view-catalog')) {
    const url = id === 'all' ? '/katalog' : '/katalog?cat=' + encodeURIComponent(id);
    history.replaceState(null, '', url);
  }
  if(window.innerWidth<780) $('#catalog').scrollIntoView({behavior:'smooth'});
}

function resetCatalog(e){
  if(e) e.preventDefault();
  state.currentCategory='all';
  $('#searchInput').value='';
  $('#inStockOnly').checked=false;
  $('#hideRequestOnly').checked=false;
  renderCategories(); applyFilters();
  window.scrollTo({top:0,behavior:'smooth'});
}

function scrollToCatalog(){
  if (document.body.classList.contains('view-home')) {
    document.getElementById('catalog')?.scrollIntoView({behavior:'smooth'});
  } else if (document.body.classList.contains('view-catalog')) {
    window.scrollTo({top: 0, behavior: 'smooth'});
  } else {
    navigate('/katalog');
  }
}

/* ===== Фильтры и поиск ===== */
function applyFilters(){
  const query = ($('#searchInput')?.value || '').trim().toLowerCase();
  const inStock = $('#inStockOnly')?.checked, noReq = $('#hideRequestOnly')?.checked;
  const sort = $('#sortSelect')?.value || 'default';

  let list = state.products.filter(p => {
    if(state.currentCategory !== 'all' && p.category_id !== state.currentCategory) return false;
    if(inStock && !p.in_stock) return false;
    if(noReq && !hasPrice(p)) return false;
    if(query && !(p.title + ' ' + catName(p.category_id) + ' ' + (p.specs||[]).join(' ')).toLowerCase().includes(query)) return false;
    return true;
  });

  if(sort === 'price-asc')       list.sort((a,b)=>(hasPrice(a)?Number(a.price):Infinity)   - (hasPrice(b)?Number(b.price):Infinity));
  else if(sort === 'price-desc') list.sort((a,b)=>(hasPrice(b)?Number(b.price):-Infinity) - (hasPrice(a)?Number(a.price):-Infinity));
  else if(sort === 'name')       list.sort((a,b)=>a.title.localeCompare(b.title,'ru'));

  const cat = state.categories.find(c=>c.id===state.currentCategory);
  $('#catalogTitle').textContent = state.currentCategory === 'all' ? 'Каталог товаров' : (cat?cat.name:'Каталог');
  $('#activeCrumb').textContent = state.currentCategory === 'all' ? '› Все категории' : '› ' + (cat?cat.name:'');

  const grid = $('#productsGrid');
  if(!list.length){
    grid.innerHTML = `<div style="grid-column:1/-1;background:#fff;border:1px solid var(--border);border-radius:12px;padding:34px;text-align:center;color:var(--text-muted);">Ничего не найдено<br><button class="btn-card-primary" style="padding:8px 16px;margin-top:12px;" onclick="resetCatalog(event)">Сбросить фильтры</button></div>`;
    return;
  }
  grid.innerHTML = list.map(renderProductCard).join('');
}

function handleSearchInput(){
  clearTimeout(window._searchTimer);
  window._searchTimer = setTimeout(() => {
    const q = ($('#searchInput')?.value || '').trim();
    if (!document.body.classList.contains('view-catalog') && !document.body.classList.contains('view-home')) {
      navigate('/katalog' + (q ? '?q=' + encodeURIComponent(q) : ''));
    } else {
      applyFilters();
    }
  }, 250);
}

/* ===== Карточка товара ===== */
function renderProductCard(p){
  const priceHtml = hasPrice(p)
    ? `<div class="price-value">${formatPrice(p.price)} ₽ <small>/ ${esc(p.unit||'')}</small></div>`
    : `<div class="price-on-request">Цена по запросу</div>`;

  const actionBtn = TECH().ordersEnabled === false
    ? `<a class="btn-card-request" style="text-decoration:none;text-align:center;" href="${esc(telHref(G().phone))}">📞 Заказать по телефону</a>`
    : (hasPrice(p)
        ? `<button class="btn-card-primary" onclick="addToCart('${p.id}')">В заявку</button>`
        : `<button class="btn-card-request" onclick="addToCart('${p.id}')">Запросить цену</button>`);

  const img = p.image
    ? `<img src="${esc(p.image)}" alt="${esc(p.title)}">`
    : (ART_SVG[p.art] || ART_SVG.whiteFold);

  return `<article class="product-card">
    <div class="product-thumb" onclick="openProductModal('${p.id}')">
      <span class="badge-stock">${esc(p.badge || (p.in_stock ? 'В наличии' : 'Под заказ'))}</span>
      ${!hasPrice(p)?'<span class="badge-request">Уточнить цену</span>':''}
      ${img}
    </div>
    <div class="product-body">
      <div class="product-cat-label">${esc(catName(p.category_id))}</div>
      <div class="product-title" style="display:flex;justify-content:space-between;gap:6px;align-items:flex-start;">
        <span onclick="openProductModal('${p.id}')" style="cursor:pointer;">${esc(p.title)}</span>
        <button type="button" title="Копировать ссылку" onclick="event.stopPropagation();copyProductLink('${esc(p.slug)}')" style="background:none;border:none;color:var(--text-muted);font-size:14px;padding:0;flex-shrink:0;">🔗</button>
      </div>
      <div class="product-specs">${(p.specs||[]).map(s=>`<span class="spec-chip">${esc(s)}</span>`).join('')}</div>
      <div class="product-footer">
        <div class="price-row">${priceHtml}<span style="font-size:11.5px;color:var(--text-muted);">с НДС</span></div>
        <div class="card-actions">
          ${actionBtn}
          <button class="btn-card-more" onclick="openProductModal('${p.id}')">Подробнее</button>
        </div>
      </div>
    </div>
  </article>`;
}

function setView(v){
  state.currentView = v;
  $('#productsGrid').classList.toggle('list-view', v==='list');
  $('#gridBtn').classList.toggle('active', v==='grid');
  $('#listBtn').classList.toggle('active', v==='list');
}

/* ===== Модалка товара ===== */
function openProductModal(id){
  const p = state.products.find(x=>x.id===id); if(!p) return;
  const priceHtml = hasPrice(p)
    ? `<div class="price-value" style="font-size:24px;">${formatPrice(p.price)} ₽ <small>/ ${esc(p.unit||'')}</small></div>`
    : `<div class="price-on-request" style="font-size:19px;">Цена по запросу</div>`;
  const img = p.image
    ? `<img src="${esc(p.image)}" alt="">`
    : (ART_SVG[p.art] || ART_SVG.whiteFold);

  const buyRow = TECH().ordersEnabled === false
    ? `<a class="btn-card-request" style="padding:10px 20px;font-size:14px;text-decoration:none;" href="${esc(telHref(G().phone))}">📞 Заказать по телефону</a>`
    : `<div class="qty-control"><button onclick="modalQtyStep(-1)">−</button><input type="text" id="modalQtyInput" value="1" readonly><button onclick="modalQtyStep(1)">+</button></div><button class="${hasPrice(p)?'btn-card-primary':'btn-card-request'}" style="padding:10px 20px;font-size:14px;" onclick="addToCartFromModal('${p.id}')">${hasPrice(p)?'Добавить в заявку':'Запросить стоимость'}</button>`;

  $('#productModalContent').innerHTML = `
    <button class="modal-close" onclick="closeProductModal()">×</button>
    <div class="product-modal-grid">
      <div class="product-modal-img">${img}</div>
      <div class="product-modal-info">
        <div style="font-size:12px;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">${esc(catName(p.category_id))}</div>
        <h3>${esc(p.title)}</h3>
        <div style="color:var(--green-800);font-weight:600;font-size:13.5px;">✓ ${p.in_stock ? 'Есть в наличии' : 'Под заказ'}</div>
        <table class="specs-table">
          <tr><td>В рулоне</td><td><strong>${esc(p.roll||'—')}</strong></td></tr>
          <tr><td>Плотность</td><td><strong>${esc(p.density||'—')}</strong></td></tr>
          <tr><td>Ширина</td><td><strong>${esc(p.width||'—')}</strong></td></tr>
        </table>
        <div>${priceHtml}</div>
        <div class="modal-buy-row">${buyRow}</div>
        <div class="modal-desc">${p.description || ''}</div>
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12.5px;">
          <a href="/tovar/${esc(p.slug)}" target="_blank" style="color:var(--green-800);font-weight:600;">🔗 Открыть страницу товара</a>
          <button type="button" class="btn-card-more" style="padding:4px 10px;font-size:12px;" onclick="copyProductLink('${esc(p.slug)}')">Копировать ссылку</button>
        </div>
      </div>
    </div>`;
  $('#productModalOverlay').classList.add('open');
}

function modalQtyStep(d){
  const i=$('#modalQtyInput'); if(!i) return;
  i.value = Math.max(1, (parseInt(i.value,10)||1) + d);
}
function addToCartFromModal(id){
  const q=parseInt($('#modalQtyInput')?.value,10)||1;
  addToCart(id, q);
  closeProductModal();
}
function closeProductModal(){ $('#productModalOverlay').classList.remove('open'); }

window.copyProductLink = function(slug){
  if (!slug) { showToast('У товара нет ссылки'); return; }
  const url = location.origin + '/tovar/' + slug;
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(url)
      .then(() => showToast('Ссылка скопирована'))
      .catch(() => prompt('Скопируйте ссылку:', url));
  } else {
    prompt('Скопируйте ссылку:', url);
  }
};

/* ===== Корзина ===== */
function addToCart(id, qty=1){
  const p=state.products.find(x=>x.id===id); if(!p) return;
  const ex=state.cart.find(i=>i.id===id);
  if(ex) ex.qty+=qty; else state.cart.push({id, qty});
  updateCartUI();
  showToast(hasPrice(p) ? `«${p.title.slice(0,32)}...» добавлен` : `Запрос цены добавлен`);
}

function removeFromCart(id){
  state.cart = state.cart.filter(i=>i.id!==id);
  updateCartUI();
}

function updateCartUI(){
  const qty = state.cart.reduce((s,i)=>s+i.qty, 0);
  $('#cartCount').textContent = qty;

  const body=$('#cartBody'), footer=$('#cartFooter');
  if(!state.cart.length){
    body.innerHTML = `<div style="text-align:center;padding:40px 10px;color:var(--text-muted);"><div style="font-size:36px;margin-bottom:8px;">📋</div><strong>Заявка пуста</strong><br>Добавьте товары из каталога.</div>`;
    footer.innerHTML='';
    return;
  }

  let sum=0, req=false;
  const deliv = (D().deliveryOptions||['Самовывоз']).map(o=>`<option>${esc(o)}</option>`).join('');

  body.innerHTML = state.cart.map(it=>{
    const p=state.products.find(x=>x.id===it.id); if(!p) return '';
    if(hasPrice(p)) sum+=Number(p.price)*it.qty; else req=true;
    return `<div class="cart-item">
      <div class="cart-item-info">
        <strong>${esc(p.title)}</strong>
        <div style="color:var(--text-muted);font-size:12px;">${it.qty} × ${esc(p.unit||'')}</div>
        <div style="margin-top:4px;font-weight:600;color:${hasPrice(p)?'var(--green-900)':'#9a5b00'};">${hasPrice(p)?formatPrice(Number(p.price)*it.qty)+' ₽':'Цена по запросу'}</div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart('${p.id}')">×</button>
    </div>`;
  }).join('') + `
    <div class="b2b-fields">
      <div style="font-size:12.5px;font-weight:600;color:var(--green-900);margin-top:4px;">Реквизиты для счёта / КП:</div>
      <input type="text" id="cartCompany" placeholder="Организация или ИНН">
      <input type="text" id="cartContact" placeholder="Контактное лицо и телефон *">
      <select id="cartDelivery">${deliv}</select>
    </div>`;

  footer.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;">
      <span style="font-size:13.5px;color:var(--text-muted);">Итого:</span>
      <strong style="font-size:18px;color:var(--green-900);">${formatPrice(sum)} ₽</strong>
    </div>
    ${req?'<div style="font-size:12px;color:#9a5b00;margin-bottom:10px;">* Позиции «по запросу» рассчитает менеджер.</div>':''}
    <button class="btn-card-primary" style="width:100%;padding:11px;font-size:14.5px;" onclick="submitOrder()">Отправить заявку</button>`;
}

function openCart(){
  if (TECH().ordersEnabled === false) {
    showToast('Оформление заявок отключено. Позвоните: ' + (G().phone||''));
    return;
  }
  $('#cartDrawer').classList.add('open');
  $('#drawerOverlay').classList.add('open');
}
function closeCart(){
  $('#cartDrawer').classList.remove('open');
  $('#drawerOverlay').classList.remove('open');
}

async function submitOrder(){
  const contact = $('#cartContact')?.value.trim();
  if(!contact){ showToast('Укажите контакт'); $('#cartContact')?.focus(); return; }

  const items = state.cart.map(it=>{
    const p=state.products.find(x=>x.id===it.id);
    return { id:it.id, title:p?.title, qty:it.qty, price:hasPrice(p)?Number(p.price):null };
  });

  try {
    const r = await api.request('/orders', 'POST', {
      company: $('#cartCompany')?.value.trim()||'',
      contact,
      delivery: $('#cartDelivery')?.value||'',
      items
    });
    $('#cartBody').innerHTML = `<div style="text-align:center;padding:32px 10px;">
      <div style="width:54px;height:54px;border-radius:50%;background:var(--green-100);color:var(--green-800);display:flex;align-items:center;justify-content:center;margin:0 auto 12px;font-size:26px;">✓</div>
      <h3 style="color:var(--green-900);margin-bottom:6px;">Заявка №${r.order_num}</h3>
      <p style="font-size:13.5px;color:var(--text-muted);">Менеджер свяжется с вами.</p>
    </div>`;
    $('#cartFooter').innerHTML = `<button class="btn-card-primary" style="width:100%;padding:10px;" onclick="state.cart=[];updateCartUI();closeCart();">Понятно</button>`;
    state.cart = [];
    $('#cartCount').textContent = '0';
  } catch (e) {
    showToast('Ошибка: ' + e.message);
  }
}

/* ===== Прочее ===== */
function submitQuickRfq(e){
  e.preventDefault();
  e.target.reset();
  showToast('Запрос отправлен!');
}

function downloadPriceList(e){
  if(e) e.preventDefault();
  const rows = [['Категория','Наименование','Фасовка','Плотность','Цена, ₽','Ед.']];
  state.products.forEach(p => rows.push([
    catName(p.category_id), p.title, p.roll||'', p.density||'',
    hasPrice(p)?p.price:'По запросу', p.unit||''
  ]));
  const csv = '\uFEFF' + rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(';')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8;'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'price-list-tehtextil.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Прайс выгружен');
}
