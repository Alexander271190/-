window.initAuth = async function(){
  if(!api.token) return;
  try { const r = await api.request('/auth/verify'); state.user = r.user; state.permissions = r.permissions; }
  catch { api.setToken(''); state.user=null; state.permissions=null; }
};
window.renderAuthArea = function(){
  const box = $('#authArea'); if(!box) return;
  if(!state.user){ box.innerHTML = `<a href="#" onclick="openLoginModal();return false;" style="color:#fff;font-weight:600;">👤 Вход для сотрудников</a>`; }
  else { box.innerHTML = `<a href="#" onclick="openAdmin();return false;" style="color:#fff;font-weight:600;">⚙ Панель управления</a><span style="opacity:.85;">${esc(state.user.name)}</span><a href="#" onclick="logout();return false;" style="color:#ffd6d6;">Выйти</a>`; }
};
window.openLoginModal = function(){
  $('#adminModalBox').innerHTML = `
    <button onclick="closeAdminModal()" style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);">×</button>
    <h3>Вход для сотрудников</h3>
    <div class="modal-sub">Доступ к панели управления товарами и настройками сайта.</div>
    <form onsubmit="doLogin(event)">
      <div class="form-grid">
        <label class="form-field full">Логин<input type="text" id="loginUser" autocomplete="username" required /></label>
        <label class="form-field full">Пароль<input type="password" id="loginPass" autocomplete="current-password" required /></label>
      </div>
      <div class="form-error" id="loginError"></div>
      <div class="modal-actions"><button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button><button type="submit" class="btn-admin-primary">Войти</button></div>
    </form>
    <div class="form-hint">Демо: <strong>super / super123</strong> — суперадмин, <strong>admin / admin123</strong> — администратор.</div>`;
  $('#adminModalOverlay').classList.add('open');
  setTimeout(()=>$('#loginUser')?.focus(), 60);
};
window.doLogin = async function(e){
  e.preventDefault();
  const login = ($('#loginUser')?.value||'').trim().toLowerCase();
  const pass = $('#loginPass')?.value||'';
  try {
    const r = await api.request('/auth/login', 'POST', { login, password: pass });
    api.setToken(r.token); state.user = r.user; state.permissions = r.permissions;
    closeAdminModal(); renderAuthArea(); openAdmin(); showToast('Добро пожаловать, ' + r.user.name);
  } catch (err) { const eEl = $('#loginError'); if(eEl) eEl.textContent = err.message; }
};
window.logout = function(){
  api.setToken(''); state.user = null; state.permissions = null;
  closeAdmin(); renderAuthArea(); showToast('Вы вышли из панели управления');
};
