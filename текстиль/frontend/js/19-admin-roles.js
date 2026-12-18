async function renderRolesSection(){
  const [roles, perms] = await Promise.all([api.request('/roles'), api.request('/roles/permissions')]);
  const groups = {};
  perms.forEach(p => (groups[p.group_name] = groups[p.group_name] || []).push(p));
  $('#adminContent').innerHTML = `
    <div class="admin-toolbar"><div><h2>Роли и права</h2><div class="sec-desc">Права роли действуют на администраторов. Суперадмин всегда имеет полный доступ.</div></div>
      <button class="btn-admin-primary" onclick="openRoleEditor()">+ Новая роль</button></div>
    ${roles.map(r => `
      <div class="admin-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div><strong>${esc(r.name)}</strong> <span class="tag-badge tag-gray">${esc(r.slug)}</span> ${r.is_system?'<span class="tag-badge tag-green">системная</span>':''}</div>
          <div style="display:flex;gap:6px;">
            ${r.slug!=='superadmin' ? `<button class="btn-admin-outline" onclick="openRoleEditor(${r.id})">Переименовать</button>`:''}
            ${!r.is_system ? `<button class="btn-admin-danger" onclick="deleteRole(${r.id})">Удалить</button>`:''}
          </div>
        </div>
        ${r.slug==='superadmin' ? '<div class="form-hint">Полный доступ ко всем разделам.</div>' : `
          <div class="role-perms-grid">
            ${Object.entries(groups).map(([g, list]) => `
              <div class="role-perm-group">
                <div class="role-perm-title">${esc(g)}</div>
                ${list.map(p => `<label><input type="checkbox" class="rp_${r.id}" data-key="${esc(p.perm_key)}" ${r.permissions.includes(p.perm_key)?'checked':''} onchange="saveRolePermissions(${r.id})"> ${esc(p.label)}</label>`).join('')}
              </div>`).join('')}
          </div>`}
      </div>`).join('')}`;
}
async function saveRolePermissions(roleId){
  const keys = $$('.rp_' + roleId).filter(i => i.checked).map(i => i.dataset.key);
  try { await api.request('/roles/' + roleId + '/permissions', 'PUT', { permissions: keys }); showToast('Права сохранены'); }
  catch (e) { showToast(e.message); }
}
function openRoleEditor(id){
  openAdminModal(`<h3>${id?'Переименование':'Новая роль'}</h3>
    <form onsubmit="saveRole(event, ${id||'null'})" style="margin-top:10px;">
      <div class="form-grid">
        ${!id ? `<label class="form-field">Slug (латиницей)<input id="rSlug" required></label>`:''}
        <label class="form-field">Название<input id="rName" required></label>
      </div>
      <div class="modal-actions"><button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button><button type="submit" class="btn-admin-primary">Сохранить</button></div>
    </form>`);
}
async function saveRole(e, id){
  e.preventDefault();
  const data = { name: $('#rName').value.trim() };
  try {
    if (id) await api.request('/roles/' + id, 'PUT', data);
    else { data.slug = $('#rSlug').value.trim().toLowerCase(); await api.request('/roles', 'POST', data); }
    closeAdminModal(); renderRolesSection(); showToast('Сохранено');
  } catch (err) { showToast(err.message); }
}
async function deleteRole(id){
  if (!confirm('Удалить роль?')) return;
  try { await api.request('/roles/' + id, 'DELETE'); renderRolesSection(); showToast('Удалено'); } catch (e) { showToast(e.message); }
}
