/* Категории */
function renderCategoriesSection(){
  $('#adminContent').innerHTML = `<div class="admin-toolbar"><div><h2>Категории</h2><div class="sec-desc">Название можно менять прямо в списке.</div></div></div>
    <div class="admin-card"><div id="adminCategoriesList"></div>
    <form onsubmit="addCategory(event)" style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;"><input type="text" id="newCatName" class="admin-search" placeholder="Новая категория" style="flex:1;min-width:220px;" required><button type="submit" class="btn-admin-primary">+ Добавить</button></form></div>`;
  renderCategoryRows();
}
function renderCategoryRows(){
  const box = $('#adminCategoriesList'); if(!box) return;
  box.innerHTML = state.categories.map(c => {
    const cnt = state.products.filter(p=>p.category_id===c.id).length;
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #eef2ef;flex-wrap:wrap;"><input type="text" value="${esc(c.name)}" onchange="renameCategory('${c.id}', this.value)" style="flex:1;min-width:180px;padding:7px 10px;border:1px solid var(--border);border-radius:6px;font-size:13.5px;"><span class="tag-badge tag-gray">${cnt} тов.</span><button class="btn-admin-danger" onclick="deleteCategory('${c.id}')">Удалить</button></div>`;
  }).join('');
}
async function renameCategory(id, name){ if(!name.trim()) return; try{ await api.request('/categories/'+id,'PUT',{name:name.trim()}); await refreshAll(false); renderCategoryRows(); showToast('Готово'); } catch(e){ showToast(e.message); } }
async function addCategory(e){
  e.preventDefault(); const name = ($('#newCatName').value||'').trim(); if(!name) return;
  try{ await api.request('/categories','POST',{name}); await refreshAll(false); renderCategoriesSection(); showToast('Категория добавлена'); }
  catch(err){ showToast(err.message); }
}
async function deleteCategory(id){
  const c = state.categories.find(x=>x.id===id); if(!c) return;
  if(!confirm(`Удалить категорию «${c.name}»?`)) return;
  try{ await api.request('/categories/'+id,'DELETE'); await refreshAll(false); renderCategoriesSection(); showToast('Удалено'); }
  catch(err){ showToast(err.message); }
}

/* Слайдер */
function renderSliderSection(){
  if(!can('adminCanEditSlider')){ $('#adminContent').innerHTML = `<h2>Слайдер</h2><div class="sec-desc">Раздел отключён.</div>`; return; }
  const cfg = SL(); const isSuper = state.user.role==='superadmin';
  $('#adminContent').innerHTML = `<div class="admin-toolbar"><div><h2>Слайдер на главной</h2><div class="sec-desc">Порядок можно менять стрелками.</div></div><button class="btn-admin-primary" onclick="openSlideEditor()">+ Добавить слайд</button></div>
    ${isSuper?`<form onsubmit="saveSliderSettings(event)" class="admin-card"><h3>Глобальные настройки слайдера</h3><div class="form-grid">
      <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="slAutoplay" ${cfg.autoplay!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Автопрокрутка</label>
      <label class="form-field">Интервал, мс<input type="number" id="slInterval" value="${Number(cfg.interval)||4500}" min="1500" step="500"></label>
      <label class="form-field">Высота, px<input type="number" id="slHeight" value="${Number(cfg.height)||320}" min="180" max="650" step="10"></label>
      <label class="form-field">Эффект<select id="slEffect"><option value="fade" ${cfg.effect!=='slide'?'selected':''}>Затухание</option><option value="slide" ${cfg.effect==='slide'?'selected':''}>Слайд</option></select></label>
      <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="slArrows" ${cfg.showArrows!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Стрелки</label>
      <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="slDots" ${cfg.showDots!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Точки</label>
    </div><div class="modal-actions" style="justify-content:flex-start;"><button type="submit" class="btn-admin-primary">Сохранить</button></div></form>`:''}
    <div class="admin-card" id="adminSlidesList"></div>`;
  renderSlideRows();
}
function renderSlideRows(){
  const box = $('#adminSlidesList'); if(!box) return;
  if(!state.slides.length){ box.innerHTML = '<div style="text-align:center;padding:26px;color:var(--text-muted);">Слайдов нет</div>'; return; }
  box.innerHTML = state.slides.map((s, idx) => {
    const bg = s.image ? `background-image:url('${esc(s.image)}')` : `background:${SLIDE_ARTS[s.art]||SLIDE_ARTS.cottonField}`;
    return `<div style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #eef2ef;flex-wrap:wrap;"><div class="admin-slide-thumb" style="${bg}"></div><div style="flex:1;min-width:180px;"><strong>${esc(s.title||'Без заголовка')}</strong><div style="font-size:12.5px;color:var(--text-muted);">${esc(s.caption||'')}</div><div style="font-size:12px;color:var(--text-muted);">Ссылка: ${esc(s.link||'#catalog')}</div></div><span class="tag-badge ${s.active?'tag-green':'tag-gray'}">${s.active?'Активен':'Скрыт'}</span><div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn-admin-outline" style="padding:4px 8px;" onclick="moveSlide('${s.id}',-1)" ${idx===0?'disabled':''}>↑</button><button class="btn-admin-outline" style="padding:4px 8px;" onclick="moveSlide('${s.id}',1)" ${idx===state.slides.length-1?'disabled':''}>↓</button><button class="btn-admin-outline" onclick="openSlideEditor('${s.id}')">Изменить</button><button class="btn-admin-danger" onclick="deleteSlide('${s.id}')">Удалить</button></div></div>`;
  }).join('');
}
async function moveSlide(id, dir){
  const idx = state.slides.findIndex(s=>s.id===id); const nIdx = idx + dir;
  if(nIdx<0||nIdx>=state.slides.length) return;
  const ids = state.slides.map(s=>s.id); const [m] = ids.splice(idx,1); ids.splice(nIdx,0,m);
  try{ await api.request('/slides/reorder','POST',{ids}); await refreshAll(false); renderSlideRows(); showToast('Порядок изменён'); } catch(e){ showToast(e.message); }
}
async function deleteSlide(id){ if(!confirm('Удалить слайд?')) return; try{ await api.request('/slides/'+id,'DELETE'); await refreshAll(false); renderSliderSection(); showToast('Удалено'); } catch(e){ showToast(e.message); } }
function openSlideEditor(id){
  const s = id ? state.slides.find(x=>x.id===id) : null;
  const canUp = can('adminCanUploadImages');
  const artOpts = Object.entries(SLIDE_ART_LABELS).map(([v,l]) => `<option value="${v}" ${(!s || (!s.image && (s.art||'cottonField')===v))?'selected':''}>${l}</option>`).join('');
  openAdminModal(`<button onclick="closeAdminModal()" style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);">×</button>
    <h3>${s?'Редактирование слайда':'Новый слайд'}</h3><div class="modal-sub">Фото заменяет стандартную иллюстрацию.</div>
    <form onsubmit="saveSlide(event, ${s?`'${s.id}'`:'null'})"><div class="form-grid">
      <label class="form-field full">Заголовок<input type="text" id="sTitle" value="${esc(s?s.title||'':'')}"></label>
      <label class="form-field full">Подпись<input type="text" id="sCaption" value="${esc(s?s.caption||'':'')}"></label>
      <label class="form-field">Ссылка<input type="text" id="sLink" value="${esc(s?s.link||'#catalog':'#catalog')}"></label>
      <label class="form-field">Иллюстрация<select id="sArt" onchange="updateSlidePreview()">${artOpts}</select></label>
      <div class="form-field full">Фото слайда
        ${canUp?`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><input type="file" id="sImageFile" accept="image/*" onchange="handleSlideImageUpload(event)"><button type="button" class="btn-admin-outline" onclick="clearSlideImage()">Убрать фото</button></div><input type="text" id="sImage" value="${esc(s?s.image||'':'')}" oninput="updateSlidePreview()" style="margin-top:6px;" placeholder="URL или загруженный файл">`:`<input type="hidden" id="sImage" value="${esc(s?s.image||'':'')}"><div class="form-hint">Загрузка изображений отключена</div>`}
        <div class="slide-preview-box" id="sImagePreview"></div>
      </div>
      <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;"><input type="checkbox" id="sActive" ${!s||s.active?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Активен</label>
    </div><div class="modal-actions">${s?`<button type="button" class="btn-admin-danger" onclick="deleteSlide('${s.id}')">Удалить</button>`:''}<button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button><button type="submit" class="btn-admin-primary">Сохранить</button></div></form>`);
  updateSlidePreview();
}
async function handleSlideImageUpload(e){
  const file = e.target.files && e.target.files[0]; if(!file) return;
  try{ const fd = new FormData(); fd.append('file', file); const r = await api.request('/upload','POST',fd,true); $('#sImage').value = r.url; updateSlidePreview(); showToast('Фото загружено'); } catch(err){ showToast(err.message); }
}
function updateSlidePreview(){
  const box = $('#sImagePreview'); if(!box) return;
  const v = ($('#sImage')?.value||'').trim(); const art = $('#sArt')?.value||'cottonField';
  box.innerHTML = v ? `<div style="background:url('${esc(v)}') center/cover;"></div>` : `<div style="background:${SLIDE_ARTS[art]||SLIDE_ARTS.cottonField};width:100%;height:100%;"></div>`;
}
function clearSlideImage(){ $('#sImage').value = ''; const f=$('#sImageFile'); if(f) f.value=''; updateSlidePreview(); }
async function saveSlide(e, id){
  e.preventDefault();
  const data = { title: $('#sTitle').value.trim(), caption: $('#sCaption').value.trim(), link: $('#sLink').value.trim()||'#catalog', art: $('#sArt').value, image: $('#sImage').value.trim(), active: $('#sActive').checked ? 1 : 0 };
  try{
    if(id) await api.request('/slides/'+id,'PUT',data);
    else await api.request('/slides','POST',data);
    closeAdminModal(); await refreshAll(false); renderSliderSection(); showToast(id?'Слайд сохранён':'Слайд добавлен');
  } catch(err){ showToast(err.message); }
}
async function saveSliderSettings(e){
  e.preventDefault();
  const cfg = { autoplay: $('#slAutoplay').checked, interval: Math.max(1500, Number($('#slInterval').value)||4500), height: Math.max(180, Math.min(650, Number($('#slHeight').value)||320)), effect: $('#slEffect').value==='slide'?'slide':'fade', showArrows: $('#slArrows').checked, showDots: $('#slDots').checked };
  try{ await api.request('/settings','PUT',{ slider: cfg }); await refreshAll(false); renderSliderSection(); showToast('Настройки слайдера сохранены'); } catch(err){ showToast(err.message); }
}

/* Контент + доставка */
function renderContentSection(){
  const c = C(), d = D();
  $('#adminContent').innerHTML = `<h2>Контент и доставка</h2><div class="sec-desc">Тексты главной страницы, преимущества B2B, варианты доставки.</div>
    <form onsubmit="saveContentSettings(event)">
      <div class="admin-card"><h3>Уведомление о ценах</h3><div class="form-grid">
        <label class="form-field full">Текст уведомления<input type="text" id="cRateNotice" value="${esc(c.rateNotice||'')}"></label>
        <label class="form-field full">Правая подпись<input type="text" id="cRateNoticeRight" value="${esc(c.rateNoticeRight||'')}"></label>
      </div></div>
      <div class="admin-card"><h3>Главный экран (Hero)</h3><div class="form-grid">
        <label class="form-field full">Плашка<input type="text" id="cHeroTag" value="${esc(c.heroTag||'')}"></label>
        <label class="form-field full">Заголовок H1<textarea id="cHeroTitle">${esc(c.heroTitle||'')}</textarea></label>
        <label class="form-field full">Подзаголовок<textarea id="cHeroSubtitle">${esc(c.heroSubtitle||'')}</textarea></label>
        <label class="form-field full">Преимущества (по строке)<textarea id="cHeroFeatures">${esc((c.heroFeatures||[]).join('\n'))}</textarea></label>
        <label class="form-field">Текст 1-й кнопки<input type="text" id="cHeroBtn1" value="${esc(c.heroBtn1||'')}"></label>
        <label class="form-field">Текст 2-й кнопки<input type="text" id="cHeroBtn2" value="${esc(c.heroBtn2||'')}"></label>
        <label class="form-field">Заголовок формы<input type="text" id="cRfqTitle" value="${esc(c.rfqTitle||'')}"></label>
        <label class="form-field">Подзаголовок формы<input type="text" id="cRfqSubtitle" value="${esc(c.rfqSubtitle||'')}"></label>
        <label class="form-field full">Варианты в форме (по строке)<textarea id="cRfqOptions">${esc((c.rfqOptions||[]).join('\n'))}</textarea></label>
      </div></div>
      <div class="admin-card"><h3>Блок преимуществ B2B</h3><div class="form-grid">
        ${(c.b2bItems||[]).map((it, i) => `<div class="form-field full" style="border:1px solid var(--border);border-radius:8px;padding:10px;background:#fafcfb;"><div style="display:grid;grid-template-columns:80px 1fr;gap:8px;"><label class="form-field">Иконка<input type="text" id="cB2bIcon${i}" value="${esc(it.icon)}" maxlength="4"></label><label class="form-field">Заголовок<input type="text" id="cB2bTitle${i}" value="${esc(it.title)}"></label></div><label class="form-field">Описание<input type="text" id="cB2bDesc${i}" value="${esc(it.desc)}"></label></div>`).join('')}
      </div></div>
      <div class="admin-card"><h3>Доставка</h3><div class="form-grid">
        <label class="form-field full">Варианты доставки (по строке)<textarea id="cDeliveryOptions" style="min-height:120px;">${esc((d.deliveryOptions||[]).join('\n'))}</textarea></label>
      </div></div>
      <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn-admin-primary" style="padding:11px 22px;">Сохранить</button></div>
    </form>`;
}
async function saveContentSettings(e){
  e.preventDefault();
  const c = C();
  const content = {
    rateNotice: $('#cRateNotice').value.trim(), rateNoticeRight: $('#cRateNoticeRight').value.trim(),
    heroTag: $('#cHeroTag').value.trim(), heroTitle: $('#cHeroTitle').value.trim(), heroSubtitle: $('#cHeroSubtitle').value.trim(),
    heroFeatures: lines($('#cHeroFeatures').value),
    heroBtn1: $('#cHeroBtn1').value.trim(), heroBtn2: $('#cHeroBtn2').value.trim(),
    rfqTitle: $('#cRfqTitle').value.trim(), rfqSubtitle: $('#cRfqSubtitle').value.trim(),
    rfqOptions: lines($('#cRfqOptions').value),
    b2bItems: (c.b2bItems||[]).map((it, i) => ({ icon: $('#cB2bIcon'+i).value.trim(), title: $('#cB2bTitle'+i).value.trim(), desc: $('#cB2bDesc'+i).value.trim() }))
  };
  const delivery = { deliveryOptions: lines($('#cDeliveryOptions').value).length ? lines($('#cDeliveryOptions').value) : ['Самовывоз'] };
  try{ await api.request('/settings','PUT',{ content, delivery }); await refreshAll(false); showToast('Сохранено'); } catch(err){ showToast(err.message); }
}

/* Заявки */
const ORDER_STATUS_LABELS = { new:'Новая', processing:'В работе', invoice:'Счёт выставлен', shipped:'Отгружено', cancelled:'Отменена' };

async function renderOrdersSection(){
  const list = await api.request('/orders');
  const canEdit = can('orders.edit');
  const canExport = can('orders.export');
  $('#adminContent').innerHTML = `
    <div class="admin-toolbar">
      <div><h2>Заявки</h2><div class="sec-desc">Всего: ${list.length}</div></div>
      ${canExport ? '<button class="btn-admin-primary" onclick="downloadOrdersCsv()">Экспорт CSV</button>' : ''}
    </div>
    <div class="admin-card" style="padding:0;overflow-x:auto;"><table class="admin-table">
      <thead><tr><th>№</th><th>Дата</th><th>Контакт</th><th>Организация</th><th>Статус</th><th>Позиций</th><th>Сумма</th><th>Действия</th></tr></thead>
      <tbody>${list.length ? list.map(o => `<tr>
        <td><strong>${esc(o.order_num)}</strong></td>
        <td style="white-space:nowrap;">${formatDate(o.created_at)}</td>
        <td>${esc(o.contact)}${o.phone?'<br><small>'+esc(o.phone)+'</small>':''}</td>
        <td>${esc(o.company||'—')}</td>
        <td><span class="order-status os-${esc(o.status||'new')}">${ORDER_STATUS_LABELS[o.status]||esc(o.status)}</span></td>
        <td>${o.items.length}</td>
        <td><strong>${formatPrice(o.total)} ₽</strong></td>
        <td style="white-space:nowrap;">
          <button class="btn-admin-outline" onclick="openOrderDetail(${o.id})">Открыть</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Заявок пока нет</td></tr>'}</tbody>
    </table></div>`;
}
async function openOrderDetail(id){
  const o = await api.request('/orders/' + id);
  const canEdit = can('orders.edit');
  const statusOpts = Object.entries(ORDER_STATUS_LABELS).map(([k,v]) =>
    `<option value="${k}" ${o.status===k?'selected':''}>${v}</option>`).join('');
  openAdminModal(`
    <button onclick="closeAdminModal()" style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;">×</button>
    <h3>Заявка ${esc(o.order_num)}</h3>
    <div class="modal-sub">${formatDate(o.created_at)}</div>
    <div class="form-grid">
      <div class="form-field"><span>Контакт</span><strong>${esc(o.contact)}</strong></div>
      <div class="form-field"><span>Телефон</span><strong>${esc(o.phone||'—')}</strong></div>
      <div class="form-field"><span>Email</span><strong>${esc(o.email||'—')}</strong></div>
      <div class="form-field"><span>Организация</span><strong>${esc(o.company||'—')}</strong></div>
      <div class="form-field full"><span>Доставка</span><strong>${esc(o.delivery||'—')}</strong></div>
    </div>
    <h4 style="margin-top:14px;">Позиции</h4>
    <table class="specs-table">
      <tr><td>Наименование</td><td>Кол-во</td><td>Цена</td></tr>
      ${o.items.map(i => `<tr><td>${esc(i.title||i.id)}</td><td>${i.qty}</td><td>${i.price!=null?formatPrice(i.price)+' ₽':'по запросу'}</td></tr>`).join('')}
    </table>
    <div style="font-size:18px;font-weight:800;color:var(--green-900);margin-top:10px;">Итого: ${formatPrice(o.total)} ₽</div>
    ${canEdit ? `
      <div class="form-grid" style="margin-top:14px;">
        <label class="form-field">Статус<select id="odStatus" onchange="updateOrderStatus(${o.id}, this.value)">${statusOpts}</select></label>
        <label class="form-field full">Комментарий менеджера<textarea id="odComment" onchange="updateOrderComment(${o.id}, this.value)">${esc(o.admin_comment||'')}</textarea></label>
      </div>` : ''}
    <div class="modal-actions"><button class="btn-admin-outline" onclick="window.print()">Печать</button><button class="btn-admin-primary" onclick="closeAdminModal()">Закрыть</button></div>
  `);
}
async function updateOrderStatus(id, status){
  try { await api.request('/orders/'+id+'/status','PATCH',{status}); showToast('Статус обновлён'); } catch(e){ showToast(e.message); }
}
async function updateOrderComment(id, comment){
  try { await api.request('/orders/'+id+'/comment','PATCH',{comment}); showToast('Комментарий сохранён'); } catch(e){ showToast(e.message); }
}
