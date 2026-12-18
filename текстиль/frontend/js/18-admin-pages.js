async function renderPagesSection(){
  const list = await api.request('/pages');
  $('#adminContent').innerHTML = `
    <div class="admin-toolbar"><div><h2>Страницы</h2><div class="sec-desc">Статические страницы: /p/:slug</div></div>
      <button class="btn-admin-primary" onclick="openPageEditor()">+ Новая страница</button></div>
    <div class="admin-card" style="padding:0;overflow-x:auto;"><table class="admin-table">
      <thead><tr><th>Заголовок</th><th>Slug</th><th>Статус</th><th>Порядок</th><th>Действия</th></tr></thead>
      <tbody>${list.map(p => `<tr>
        <td><strong>${esc(p.title)}</strong></td><td>${esc(p.slug)}</td>
        <td>${p.active ? '<span class="tag-badge tag-green">Опубликована</span>':'<span class="tag-badge tag-gray">Скрыта</span>'}</td>
        <td>${p.sort_order}</td>
        <td><button class="btn-admin-outline" onclick="openPageEditor('${p.id}')">Изменить</button> <button class="btn-admin-danger" onclick="deletePage('${p.id}')">Удалить</button></td>
      </tr>`).join('')}</tbody></table></div>`;
}
async function openPageEditor(id){
  let p = null;
  if (id) { const list = await api.request('/pages'); p = list.find(x => x.id === id); }
  openAdminModal(`<h3>${p?'Редактирование':'Новая страница'}</h3>
    <form onsubmit="savePage(event, ${p?`'${p.id}'`:'null'})" style="margin-top:10px;">
      <div class="form-grid">
        <label class="form-field full">Заголовок *<input id="pgTitle" value="${esc(p?p.title:'')}" required></label>
        <label class="form-field">Slug<input id="pgSlug" value="${esc(p?p.slug:'')}" placeholder="оставьте пустым — сгенерируется"></label>
        <label class="form-field">Порядок<input type="number" id="pgOrder" value="${p?p.sort_order:0}"></label>
        <label class="form-field full">Содержимое (markdown-lite: #, ##, **bold**)
          <textarea id="pgContent" style="min-height:200px;font-family:monospace;">${esc(p?p.content||'':'')}</textarea></label>
        <label class="form-field full">SEO Title<input id="pgSeoTitle" value="${esc(p?p.seo_title||'':'')}"></label>
        <label class="form-field full">SEO Description<input id="pgSeoDesc" value="${esc(p?p.seo_description||'':'')}"></label>
        <label class="form-field full" style="flex-direction:row;gap:8px;"><input type="checkbox" id="pgActive" ${!p||p.active?'checked':''}> Активна</label>
      </div>
      <div class="modal-actions"><button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button><button type="submit" class="btn-admin-primary">Сохранить</button></div>
    </form>`);
}
async function savePage(e, id){
  e.preventDefault();
  const data = { title:$('#pgTitle').value.trim(), slug:$('#pgSlug').value.trim()||undefined, content:$('#pgContent').value,
    sort_order:Number($('#pgOrder').value)||0, seo_title:$('#pgSeoTitle').value.trim(), seo_description:$('#pgSeoDesc').value.trim(), active:$('#pgActive').checked };
  try {
    if (id) await api.request('/pages/'+id,'PUT',data); else await api.request('/pages','POST',data);
    closeAdminModal(); renderPagesSection(); showToast('Сохранено');
  } catch (err) { showToast(err.message); }
}
async function deletePage(id){ if(!confirm('Удалить?')) return; try { await api.request('/pages/'+id,'DELETE'); renderPagesSection(); showToast('Удалено'); } catch(e){ showToast(e.message); } }
