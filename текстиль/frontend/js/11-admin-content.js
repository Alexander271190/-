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
        ${canUp?`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><input type="file" id="sImageFile" accept="image/*" onchange="handleSlideImageUpload(event)"><button type="button" class="btn-admin-outline" onclick="clearSlideImage()">Убрать фото</button></div><input type="text" id="sImage" value="${esc(s?s.image||'':'')}" oninput="updateSlidePreview()" style="margin-top:6px;" placeholder="URL или загруженный файл">`:`<input type="hidden" id="sImage" value="${esc(s?s.image||'':'')}"><div class="form-hint">Загрузка изображ
