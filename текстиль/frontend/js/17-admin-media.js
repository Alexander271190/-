async function renderMediaSection(){
  const list = await api.request('/media?limit=60');
  $('#adminContent').innerHTML = `
    <div class="admin-toolbar"><div><h2>Медиабиблиотека</h2><div class="sec-desc">Загруженные изображения — используйте повторно в товарах, слайдах и страницах.</div></div>
      <div style="display:flex;gap:8px;"><input class="admin-search" id="mediaSearch" placeholder="Поиск..." oninput="renderMediaGrid(this.value)"><input type="file" id="mediaUploadFile" accept="image/*" onchange="uploadMediaFile(event)"></div></div>
    <div class="media-grid" id="mediaGrid">${list.map(renderMediaCard).join('')}</div>`;
}
function renderMediaCard(m){
  return `<div class="media-card" data-name="${esc((m.original_name||'').toLowerCase())}">
    <img src="${esc(m.url)}" alt="${esc(m.alt||'')}">
    <div class="media-actions">
      <input class="media-alt" placeholder="ALT" value="${esc(m.alt||'')}" onchange="saveMediaAlt('${m.id}',this.value)">
      <button class="btn-admin-outline" onclick="navigator.clipboard.writeText('${esc(m.url)}');showToast('URL скопирован')">Копировать URL</button>
      <button class="btn-admin-danger" onclick="deleteMedia('${m.id}')">Удалить</button>
    </div>
  </div>`;
}
function renderMediaGrid(q=''){
  const ql = q.trim().toLowerCase();
  $$('.media-card').forEach(c => { c.style.display = !ql || c.dataset.name.includes(ql) ? '' : 'none'; });
}
async function uploadMediaFile(e){
  const f = e.target.files[0]; if (!f) return;
  try { const fd = new FormData(); fd.append('file', f); await api.request('/upload','POST',fd,true); showToast('Загружено'); renderMediaSection(); } catch (err) { showToast(err.message); }
}
async function saveMediaAlt(id, alt){ try { await api.request('/media/'+id,'PATCH',{alt}); showToast('ALT сохранён'); } catch(e){ showToast(e.message); } }
async function deleteMedia(id){ if(!confirm('Удалить?')) return; try { await api.request('/media/'+id,'DELETE'); renderMediaSection(); showToast('Удалено'); } catch(e){ showToast(e.message); } }
