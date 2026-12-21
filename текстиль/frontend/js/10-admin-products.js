let adminProductQuery = '';
function renderProductsSection(){
  const canAdd = can('products.create');
  $('#adminContent').innerHTML = `
    <div class="admin-toolbar">
      <div><h2>Товары</h2><div class="sec-desc">Всего: ${state.products.length}. Порядок карточек — как в списке.</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input class="admin-search" id="adminProductSearch" placeholder="Поиск..." value="${esc(adminProductQuery)}" oninput="adminProductQuery=this.value;renderProductRows();">
        ${canAdd?'<button class="btn-admin-primary" onclick="openProductEditor()">+ Добавить товар</button>':''}
      </div>
    </div>
    <div class="admin-card" style="padding:0;overflow-x:auto;"><table class="admin-table">
      <thead><tr><th>Фото</th><th>Наименование</th><th>Категория</th><th>Цена</th><th>Наличие</th><th>Порядок</th><th>Действия</th></tr></thead>
      <tbody id="adminProductsBody"></tbody>
    </table></div>`;
  renderProductRows();
}
function renderProductRows(){
  const body = $('#adminProductsBody'); if(!body) return;
  const q = adminProductQuery.trim().toLowerCase();
  const canDel = can('products.delete'), canReord = can('products.reorder');
  const list = state.products.filter(p => !q || (p.title + ' ' + catName(p.category_id)).toLowerCase().includes(q));
  if(!list.length){ body.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">Не найдено</td></tr>`; return; }
  body.innerHTML = list.map((p, idx) => `<tr>
    <td><div class="admin-thumb">${p.image?`<img src="${esc(p.image)}">`:(ART_SVG[p.art]||ART_SVG.whiteFold)}</div></td>
    <td><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><button class="btn-admin-outline" style="padding:2px 7px;font-size:12px;" onclick="toggleRecommended('${p.id}')" title="Рекомендуем">${p.recommended?'★':'☆'}</button><strong>${esc(p.title)}</strong></div><div style="font-size:12px;color:var(--text-muted);">${esc(p.roll||'')} ${p.density?'• '+esc(p.density):''}</div></td>
    <td>${esc(catName(p.category_id))}</td>
    <td>${hasPrice(p)?formatPrice(p.price)+' ₽':'<span class="tag-badge tag-amber">По запросу</span>'}</td>
    <td>${p.in_stock?'<span class="tag-badge tag-green">В наличии</span>':'<span class="tag-badge tag-gray">Под заказ</span>'}</td>
    <td>${canReord?`<button class="btn-admin-outline" style="padding:3px 8px;" onclick="moveProduct('${p.id}',-1)" ${idx===0?'disabled':''}>↑</button> <button class="btn-admin-outline" style="padding:3px 8px;" onclick="moveProduct('${p.id}',1)" ${idx===state.products.length-1?'disabled':''}>↓</button>`:'—'}</td>
    <td style="white-space:nowrap;"><button class="btn-admin-outline" onclick="openProductEditor('${p.id}')">Изменить</button> ${canDel?`<button class="btn-admin-danger" onclick="deleteProduct('${p.id}')">Удалить</button>`:''}</td>
  </tr>`).join('');
}
async function moveProduct(id, dir){
  if(!can('products.reorder')) return showToast('Отключено');
  const idx = state.products.findIndex(p=>p.id===id); const nIdx = idx + dir;
  if(nIdx<0 || nIdx>=state.products.length) return;
  const ids = state.products.map(p=>p.id); const [m] = ids.splice(idx, 1); ids.splice(nIdx, 0, m);
  try { await api.request('/products/reorder','POST',{ ids }); await refreshAll(); showToast('Порядок изменён'); }
  catch(e){ showToast('Ошибка: '+e.message); }
}
async function toggleRecommended(id){
  try { await api.request('/products/'+id+'/recommended','PATCH'); await refreshAll(); showToast('Обновлено'); } catch(e){ showToast('Ошибка: '+e.message); }
}

function openProductEditor(id){
  const p = id ? state.products.find(x=>x.id===id) : null;
  const cats = state.categories.map(c => `<option value="${c.id}" ${p&&p.category_id===c.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const canUp = can('media.upload');
  const saveArg = p?`'${p.id}'`:'null';
  openAdminModal(`<button onclick="closeAdminModal()" style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);">×</button>
    <h3>${p?'Редактирование товара':'Новый товар'}</h3><div class="modal-sub">Пустая цена = на сайте кнопка «Запросить цену».</div>
    <form onsubmit="saveProduct(event, ${saveArg})">
      <div class="form-grid">
        <label class="form-field full">Наименование *<input type="text" id="pTitle" value="${esc(p?p.title:'')}" required></label>
        <label class="form-field">Категория *<select id="pCategory" required>${cats}</select></label>
        <label class="form-field">Цена с НДС, ₽ (пусто = по запросу)<input type="text" id="pPrice" inputmode="decimal" value="${p&&hasPrice(p)?p.price:''}"></label>
        <label class="form-field">Единица / фасовка<input type="text" id="pUnit" value="${esc(p?p.unit||'рулон':'рулон')}"></label>
        <label class="form-field">В рулоне<input type="text" id="pRoll" value="${esc(p?p.roll||'':'')}"></label>
        <label class="form-field">Плотность<input type="text" id="pDensity" value="${esc(p?p.density||'':'')}"></label>
        <label class="form-field">Ширина / размер<input type="text" id="pWidth" value="${esc(p?p.width||'':'')}"></label>
        <label class="form-field">Метка<input type="text" id="pBadge" value="${esc(p?p.badge||'В наличии':'В наличии')}"></label>
        <label class="form-field full">Характеристики (через запятую)<input type="text" id="pSpecs" value="${esc(p?(p.specs||[]).join(', '):'')}"></label>
        <label class="form-field full">Описание
          <div id="pDescEditor"></div>
        </label>
        <label class="form-field">Slug (URL)<input type="text" id="pSlug" value="${esc(p?p.slug||'':'')}" placeholder="пусто — сгенерируется"></label>
        <label class="form-field">Артикул (SKU)<input type="text" id="pSku" value="${esc(p?p.sku||'':'')}"></label>
        <label class="form-field">Статус<select id="pStatus">
          <option value="published" ${!p||p.status==='published'?'selected':''}>Опубликован</option>
          <option value="draft" ${p&&p.status==='draft'?'selected':''}>Черновик (скрыт)</option>
        </select></label>
        <label class="form-field full">SEO Title<input type="text" id="pSeoTitle" value="${esc(p?p.seo_title||'':'')}"></label>
        <label class="form-field full">SEO Description<input type="text" id="pSeoDesc" value="${esc(p?p.seo_description||'':'')}"></label>

        <div class="form-field full">Фото товара
          ${canUp?`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><input type="file" id="pImageFile" accept="image/*" onchange="handleProductImageUpload(event)"><button type="button" class="btn-admin-outline" onclick="clearProductImage()">Убрать фото</button></div><input type="text" id="pImage" value="${esc(p?p.image||'':'')}" placeholder="URL или загруженный файл" oninput="updateImagePreview()" style="margin-top:6px;"><div class="img-preview" id="pImagePreview">${p&&p.image?`<img src="${esc(p.image)}">`:'<span style="font-size:12px;color:var(--text-muted);">Нет фото</span>'}</div>`:`<input type="hidden" id="pImage" value="${esc(p?p.image||'':'')}"><div class="form-hint">Загрузка изображений отключена</div>`}
        </div>
        <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;"><input type="checkbox" id="pInStock" ${!p||p.in_stock?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Есть в наличии</label>
        <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;"><input type="checkbox" id="pRecommended" ${p&&p.recommended?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Показывать в «Рекомендуем»</label>
      </div>
      <div class="modal-actions">${p?`<button type="button" class="btn-admin-danger" onclick="deleteProduct('${p.id}')">Удалить товар</button>`:''}<button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button><button type="submit" class="btn-admin-primary">Сохранить</button></div>
    </form>`);

  // Инициализация Quill после отрисовки модалки
  requestAnimationFrame(() => {
    const el = document.getElementById('pDescEditor');
    if (!el || typeof Quill === 'undefined') return;

    const q = new Quill(el, {
      theme: 'snow',
      placeholder: 'Описание товара…',
      modules: {
        toolbar: [
          [{ header: [2, 3, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ color: [] }, { background: [] }],
          [{ size: ['small', false, 'large', 'huge'] }],
          [{ list: 'ordered' }, { list: 'bullet' }],
          [{ align: [] }],
          ['link', 'image'],
          ['blockquote', 'code-block'],
          ['clean']
        ]
      }
    });

    if (p && p.description) {
      q.clipboard.dangerouslyPasteHTML(p.description);
    }

    q.getModule('toolbar').addHandler('image', () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append('file', file);
        try {
          const r = await api.request('/upload', 'POST', fd, true);
          const range = q.getSelection(true) || { index: q.getLength() };
          q.insertEmbed(range.index, 'image', r.url);
          q.setSelection(range.index + 1);
        } catch (e) {
          showToast('Ошибка загрузки: ' + e.message);
        }
      };
      input.click();
    });

    el._quill = q;
  });
}

async function handleProductImageUpload(e){
  const file = e.target.files && e.target.files[0]; if(!file) return;
  try { const fd = new FormData(); fd.append('file', file); const r = await api.request('/upload','POST',fd,true); $('#pImage').value = r.url; updateImagePreview(); showToast('Фото загружено'); }
  catch(err){ showToast('Ошибка загрузки: '+err.message); }
}
function updateImagePreview(){ const v = ($('#pImage')?.value||'').trim(); const box = $('#pImagePreview'); if(box) box.innerHTML = v?`<img src="${esc(v)}">`:'<span style="font-size:12px;color:var(--text-muted);">Нет фото</span>'; }
function clearProductImage(){ $('#pImage').value = ''; const f=$('#pImageFile'); if(f) f.value=''; updateImagePreview(); }

async function saveProduct(e, id){
  e.preventDefault();
  const title = ($('#pTitle').value||'').trim(); if(!title) return;
  const priceRaw = ($('#pPrice').value||'').trim().replace(',','.');
  let price = null;
  if(priceRaw!==''){ const n = Number(priceRaw); if(isNaN(n)||n<0) return showToast('Некорректная цена'); price = Math.round(n*100)/100; }

  const description = document.getElementById('pDescEditor')?._quill?.root?.innerHTML || '';

  const data = {
    title, category_id: $('#pCategory').value, price,
    unit: $('#pUnit').value.trim()||'шт',
    roll: $('#pRoll').value.trim(),
    density: $('#pDensity').value.trim(),
    width: $('#pWidth').value.trim(),
    badge: $('#pBadge').value.trim()||(price!==null?'В наличии':'По запросу'),
    specs: $('#pSpecs').value.split(',').map(s=>s.trim()).filter(Boolean),
    description,
    image: $('#pImage').value.trim(),
    in_stock: $('#pInStock').checked,
    recommended: $('#pRecommended').checked,
    status: $('#pStatus').value,
    seo_title: $('#pSeoTitle').value.trim(),
    seo_description: $('#pSeoDesc').value.trim()
  };
  const slugVal = $('#pSlug').value.trim(); if (slugVal) data.slug = slugVal;
  const skuVal  = $('#pSku').value.trim();  if (skuVal)  data.sku  = skuVal;

  try {
    if(id) await api.request('/products/'+id, 'PUT', data);
    else    await api.request('/products', 'POST', data);
    closeAdminModal(); await refreshAll();
    showToast(id?'Товар сохранён':'Товар добавлен');
  } catch(err){ showToast('Ошибка: '+err.message); }
}

async function deleteProduct(id){
  const p = state.products.find(x=>x.id===id); if(!p) return;
  if(!confirm(`Удалить «${p.title}»?`)) return;
  try { await api.request('/products/'+id, 'DELETE'); closeAdminModal(); await refreshAll(); showToast('Товар удалён'); }
  catch(err){ showToast('Ошибка: '+err.message); }
}
