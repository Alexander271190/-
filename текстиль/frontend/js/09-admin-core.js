window.openAdmin = function(){
  if(!state.user){ openLoginModal(); return; }
  $('#adminOverlay').classList.add('open');
  document.body.style.overflow='hidden';
  $('#adminSiteName').textContent = G().brandName || '';
  $('#adminRoleBadge').textContent = state.user.role==='superadmin'?'Суперадмин':'Администратор';
  $('#adminUserName').textContent = state.user.name + ' (' + state.user.login + ')';
  const allowed = ADMIN_SECTIONS.filter(s => !s.perm || can(s.perm) || state.user.role === 'superadmin');
  if(!state.adminSection || !allowed.some(s=>s.id===state.adminSection)) state.adminSection = allowed[0]?.id || '';
  renderAdminNav(); renderAdminSection();
};
function closeAdmin(){ $('#adminOverlay').classList.remove('open'); document.body.style.overflow=''; }
function renderAdminNav(){
  if(!state.user) return;
  const allowed = ADMIN_SECTIONS.filter(s => !s.perm || can(s.perm) || state.user.role === 'superadmin');
  $('#adminNav').innerHTML = allowed.map(s=>`<button class="${s.id===state.adminSection?'active':''}" onclick="switchAdminSection('${s.id}')"><span>${s.icon}</span> ${s.label}</button>`).join('');
}
function switchAdminSection(id){ state.adminSection = id; renderAdminNav(); renderAdminSection(); }
function renderAdminSection(){
  const content = $('#adminContent');
  switch(state.adminSection){
    case 'products': renderProductsSection(); break;
    case 'categories': renderCategoriesSection(); break;
    case 'slider': renderSliderSection(); break;
    case 'notices': renderNoticesSection(); break;   
    case 'content': renderContentSection(); break;
    case 'orders': renderOrdersSection(); break;
    case 'pages': renderPagesSection(); break;
    case 'media': renderMediaSection(); break;
    case 'cards': renderCardsSection(); break;
    case 'appearance': renderAppearanceSection(); break;
    case 'general': renderGeneralSection(); break;
    case 'tech': renderTechSection(); break;
    case 'roles': renderRolesSection(); break;
    case 'users': renderUsersSection(); break;
    case 'backup': renderBackupSection(); break;
    case 'logs': renderLogsSection(); break;
  }
  content.scrollTop = 0;
}
function openAdminModal(html){ $('#adminModalBox').innerHTML = html; $('#adminModalOverlay').classList.add('open'); }
function closeAdminModal(){ $('#adminModalOverlay').classList.remove('open'); }

async function refreshAll(rebuildSection=true){
  await loadBootstrap(state.user ? 'admin' : 'public');
  renderSite();
  if(rebuildSection) renderAdminSection();
}
