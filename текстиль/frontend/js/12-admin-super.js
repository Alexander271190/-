/* Карточки */
function renderCardsSection(){
  const c = CS();
  $('#adminContent').innerHTML = `<h2>Карточки товаров</h2><div class="sec-desc">Размер, цвет и отображение элементов карточек.</div>
    <form onsubmit="saveCardSettings(event)">
      <div class="admin-card"><h3>Сетка и размер</h3><div class="form-grid">
        <label class="form-field">Колонок<select id="csColumns"><option value="2" ${Number(c.columns)===2?'selected':''}>2</option><option value="3" ${Number(c.columns)===3||!c.columns?'selected':''}>3</option><option value="4" ${Number(c.columns)===4?'selected':''}>4</option></select></label>
        <label class="form-field">Высота фото, px<input type="number" id="csThumbHeight" value="${Number(c.thumbHeight)||175}" min="100" max="320"></label>
        <label class="form-field">Скругление, px<input type="number" id="csRadius" value="${Number(c.radius)||14}" min="0" max="32"></label>
        <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);margin-top:22px;"><input type="checkbox" id="csHoverLift" ${c.hoverLift!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Приподнимать при наведении</label>
      </div></div>
      <div class="admin-card"><h3>Цвета</h3><div class="form-grid">
        <label class="form-field">Фон карточки<input type="color" id="csBgColor" value="${esc(c.bgColor||'#ffffff')}" style="width:60px;height:38px;"></label>
        <label class="form-field">Рамка<input type="color" id="csBorderColor" value="${esc(c.borderColor||'#dfe6e2')}" style="width:60px;height:38px;"></label>
        <label class="form-field">Цена<input type="color" id="csPriceColor" value="${esc(c.priceColor||'#1b4332')}" style="width:60px;height:38px;"></label>
      </div></div>
      <div class="admin-card"><h3>Элементы</h3><div class="vis-grid">
        <label><input type="checkbox" id="csShowSpecs" ${c.showSpecs!==false?'checked':''}> Характеристики (чипы)</label>
        <label><input type="checkbox" id="csShowBadge" ${c.showBadge!==false?'checked':''}> Метки (В наличии / Рулон)</label>
      </div></div>
      <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn-admin-primary" style="padding:11px 22px;">Сохранить и применить</button></div>
    </form>`;
}
async function saveCardSettings(e){
  e.preventDefault();
  const cfg = {
    columns: Number($('#csColumns').value)||3, thumbHeight: Math.max(100, Math.min(320, Number($('#csThumbHeight').value)||175)),
    bgColor: $('#csBgColor').value, borderColor: $('#csBorderColor').value, priceColor: $('#csPriceColor').value,
    radius: Math.max(0, Math.min(32, Number($('#csRadius').value)||14)),
    showSpecs: $('#csShowSpecs').checked, showBadge: $('#csShowBadge').checked, hoverLift: $('#csHoverLift').checked
  };
  try{ await api.request('/settings','PUT',{ cardSettings: cfg }); await refreshAll(false); showToast('Применено'); } catch(err){ showToast(err.message); }
}

/* Внешний вид */
function renderAppearanceSection(){
  const s = S(), v = V();
  const labels = { topbar:'Верхняя панель', rateNotice:'Плашка о ценах', subnav:'Меню под шапкой', slider:'Слайдер', hero:'Hero-баннер', rfq:'Форма запроса', b2b:'Блок B2B', sidebarCard:'Инфо-карточка сайдбара', footer:'Подвал' };
  $('#adminContent').innerHTML = `<h2>Внешний вид и разделы</h2><div class="sec-desc">Цвета сайта и видимость блоков.</div>
    <form onsubmit="saveAppearanceSettings(event)">
      <div class="admin-card"><h3>Цвета сайта</h3><div class="form-grid">
        <label class="form-field">Основной цвет<input type="color" id="aPrimary" value="${esc(COL().primary||'#388e3c')}" style="width:60px;height:38px;"></label>
        <label class="form-field">Акцент<input type="color" id="aAccent" value="${esc(COL().accent||'#f59e0b')}" style="width:60px;height:38px;"></label>
      </div></div>
      <div class="admin-card"><h3>Видимость разделов</h3><div class="vis-grid">
        ${Object.keys(labels).map(k => `<label><input type="checkbox" id="v_${k}" ${v[k]!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> ${labels[k]}</label>`).join('')}
      </div></div>
      <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn-admin-primary" style="padding:11px 22px;">Сохранить</button></div>
    </form>`;
}
async function saveAppearanceSettings(e){
  e.preventDefault();
  const colors = { primary: $('#aPrimary').value, accent: $('#aAccent').value };
  const visibility = {};
  Object.keys(V()).forEach(k => { const el = $('#v_'+k); if(el) visibility[k] = el.checked; });
  try{ await api.request('/settings','PUT',{ colors, visibility }); await refreshAll(false); showToast('Обновлено'); } catch(err){ showToast(err.message); }
}

/* Общие настройки */
function renderGeneralSection(){
  const g = G();
  $('#adminContent').innerHTML = `<h2>Общие настройки</h2><div class="sec-desc">Бренд, контакты, реквизиты.</div>
    <form onsubmit="saveGeneralSettings(event)">
      <div class="admin-card"><h3>Бренд</h3><div class="form-grid">
        <label class="form-field">Название бренда<input type="text" id="gBrandName" value="${esc(g.brandName||'')}"></label>
        <label class="form-field">Подпись под логотипом<input type="text" id="gDomain" value="${esc(g.domain||'')}"></label>
        <label class="form-field">Юр. название<input type="text" id="gLegalName" value="${esc(g.legalName||'')}"></label>
        <label class="form-field">Плашка НДС<input type="text" id="gVatNote" value="${esc(g.vatNote||'')}"></label>
      </div></div>
      <div class="admin-card"><h3>Контакты</h3><div class="form-grid">
        <label class="form-field">Краткий адрес<input type="text" id="gAddress" value="${esc(g.address||'')}"></label>
        <label class="form-field">Режим работы<input type="text" id="gHours" value="${esc(g.hours||'')}"></label>
        <label class="form-field">Телефон<input type="text" id="gPhone" value="${esc(g.phone||'')}"></label>
        <label class="form-field">Доп. телефон<input type="text" id="gPhone2" value="${esc(g.phone2||'')}"></label>
        <label class="form-field">E-mail<input type="text" id="gEmail" value="${esc(g.email||'')}"></label>
        <label class="form-field">Подпись прайс-листа<input type="text" id="gPriceListLabel" value="${esc(g.priceListLabel||'')}"></label>
      </div></div>
      <div class="admin-card"><h3>Реквизиты и подвал</h3><div class="form-grid">
        <label class="form-field">Полный адрес<input type="text" id="gFullAddress" value="${esc(g.fullAddress||'')}"></label>
        <label class="form-field">ОГРН<input type="text" id="gOgrn" value="${esc(g.requisites?.ogrn||'')}"></label>
        <label class="form-field">ИНН<input type="text" id="gInn" value="${esc(g.requisites?.inn||'')}"></label>
        <label class="form-field">КПП<input type="text" id="gKpp" value="${esc(g.requisites?.kpp||'')}"></label>
        <label class="form-field full">Нижняя строка слева<input type="text" id="gFooterLeft" value="${esc(g.footerBottomLeft||'')}"></label>
        <label class="form-field full">Нижняя строка справа<input type="text" id="gFooterRight" value="${esc(g.footerBottomRight||'')}"></label>
      </div></div>
      <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn-admin-primary" style="padding:11px 22px;">Сохранить</button></div>
    </form>`;
}
async function saveGeneralSettings(e){
  e.preventDefault();
  const general = {
    brandName: $('#gBrandName').value.trim(), domain: $('#gDomain').value.trim(),
    legalName: $('#gLegalName').value.trim(), vatNote: $('#gVatNote').value.trim(),
    address: $('#gAddress').value.trim(), hours: $('#gHours').value.trim(),
    phone: $('#gPhone').value.trim(), phone2: $('#gPhone2').value.trim(), email: $('#gEmail').value.trim(),
    priceListLabel: $('#gPriceListLabel').value.trim(), fullAddress: $('#gFullAddress').value.trim(),
    requisites: { ogrn: $('#gOgrn').value.trim(), inn: $('#gInn').value.trim(), kpp: $('#gKpp').value.trim() },
    footerBottomLeft: $('#gFooterLeft').value.trim(), footerBottomRight: $('#gFooterRight').value.trim()
  };
  try{ await api.request('/settings','PUT',{ general }); await refreshAll(false); $('#adminSiteName').textContent = general.brandName; showToast('Сохранено'); } catch(err){ showToast(err.message); }
}

/* Технические настройки */
function renderTechSection(){
  const t = TECH();
  $('#adminContent').innerHTML = `<h2>Технические настройки</h2><div class="sec-desc">SEO, CSS, аналитика, техобслуживание.</div>
    <form onsubmit="saveTechSettings(event)">
      <div class="admin-card"><h3>SEO</h3><div class="form-grid">
        <label class="form-field full">Title<input type="text" id="tSiteTitle" value="${esc(t.siteTitle||'')}"></label>
        <label class="form-field full">Description<textarea id="tMetaDescription">${esc(t.metaDescription||'')}</textarea></label>
      </div></div>
       <div class="admin-card"><h3>Приём заказов и блок «Рекомендуем»</h3><div class="form-grid">
        <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="tOrdersEnabled" ${t.ordersEnabled!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Принимать онлайн-заказы (при выключении кнопки заменяются на «Позвонить», корзина скрывается)</label>
        <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="tShowRecommended" ${t.showRecommended!==false?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Показывать</label>

        <label class="form-field">Заголовок<input type="text" id="tRecommendedTitle" value="${esc(t.recommendedTitle||'Рекомендуем')}"></label>
        <label class="form-field">Кол-во<input type="number" id="tRecommendedCount" value="${Number(t.recommendedCount)||4}" min="1" max="12"></label>
      </div></div>
      <div class="admin-card"><h3>Коды</h3><div class="form-grid">
        <label class="form-field full">Custom CSS<textarea id="tCustomCss" style="min-height:120px;font-family:monospace;">${esc(t.customCss||'')}</textarea></label>
        <label class="form-field full">Код аналитики<textarea id="tAnalyticsCode" style="min-height:120px;font-family:monospace;">${esc(t.analyticsCode||'')}</textarea></label>
      </div></div>
      <div class="admin-card"><h3>Техобслуживание</h3><div class="form-grid">
        <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="tMaintenanceMode" ${t.maintenanceMode?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Включить</label>
        <label class="form-field full">Текст для посетителей<textarea id="tMaintenanceText">${esc(t.maintenanceText||'')}</textarea></label>
      </div></div>
      <div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn-admin-primary" style="padding:11px 22px;">Сохранить</button></div>
    </form>`;
}
async function saveTechSettings(e){
  e.preventDefault();
  const tech = {
    siteTitle: $('#tSiteTitle').value.trim(), metaDescription: $('#tMetaDescription').value.trim(),
    customCss: $('#tCustomCss').value, analyticsCode: $('#tAnalyticsCode').value,
    maintenanceMode: $('#tMaintenanceMode').checked, maintenanceText: $('#tMaintenanceText').value.trim(),
    ordersEnabled: $('#tOrdersEnabled').checked, showRecommended: $('#tShowRecommended').checked, recommendedTitle: $('#tRecommendedTitle').value.trim()||'Рекомендуем',
    recommendedCount: Math.max(1, Math.min(12, Number($('#tRecommendedCount').value)||4))
  };
  try{ await api.request('/settings','PUT',{ tech }); await refreshAll(false); showToast('Сохранено'); } catch(err){ showToast(err.message); }
}

/* Права админа */
function renderPermissionsSection(){
  const p = S().permissions||{};
  const items = [
    ['adminCanEditProducts','Раздел «Товары» и редактирование карточек'],
    ['adminCanAddProducts','Создание новых товаров'],
    ['adminCanDeleteProducts','Удаление товаров'],
    ['adminCanReorderProducts','Изменение порядка карточек'],
    ['adminCanUploadImages','Загрузка изображений'],
    ['adminCanEditCategories','Категории'],
    ['adminCanEditSlider','Слайдер'],
    ['adminCanEditContent','Контент и доставка']
  ];
  $('#adminContent').innerHTML = `<h2>Права администратора</h2><div class="sec-desc">Управление доступными функциями для роли «Администратор». Суперадмин всегда имеет полный доступ.</div>
    <form onsubmit="savePermissions(event)"><div class="admin-card"><div style="display:flex;flex-direction:column;gap:12px;">
      ${items.map(([k,l]) => `<label style="display:flex;align-items:center;gap:10px;font-size:14px;cursor:pointer;"><input type="checkbox" id="perm_${k}" ${p[k]!==false?'checked':''} style="accent-color:var(--green-700);width:18px;height:18px;"> <span>${l}</span></label>`).join('')}
    </div></div><div style="display:flex;justify-content:flex-end;"><button type="submit" class="btn-admin-primary" style="padding:11px 22px;">Сохранить</button></div></form>`;
}
async function savePermissions(e){
  e.preventDefault();
  const keys = ['adminCanEditProducts','adminCanAddProducts','adminCanDeleteProducts','adminCanReorderProducts','adminCanUploadImages','adminCanEditCategories','adminCanEditSlider','adminCanEditContent'];
  const permissions = {}; keys.forEach(k => permissions[k] = $('#perm_'+k).checked);
  try{ await api.request('/settings','PUT',{ permissions }); await refreshAll(false); showToast('Права сохранены'); } catch(err){ showToast(err.message); }
}

/* Пользователи */
async function renderUsersSection(){
  const list = await api.request('/users');
  $('#adminContent').innerHTML = `<div class="admin-toolbar"><div><h2>Пользователи</h2><div class="sec-desc">Создание администраторов и суперадминов.</div></div><button class="btn-admin-primary" onclick="openUserEditor()">+ Добавить</button></div>
    <div class="admin-card" style="padding:0;overflow-x:auto;"><table class="admin-table"><thead><tr><th>Логин</th><th>Имя</th><th>Роль</th><th>Статус</th><th>Действия</th></tr></thead>
    <tbody id="adminUsersBody">${list.map(u=>`<tr><td><strong>${esc(u.login)}</strong></td><td>${esc(u.name)}</td><td>${u.role==='superadmin'?'<span class="tag-badge tag-green">Суперадмин</span>':'<span class="tag-badge tag-amber">Администратор</span>'}</td><td>${u.active?'<span class="tag-badge tag-green">Активен</span>':'<span class="tag-badge tag-gray">Отключён</span>'}</td><td style="white-space:nowrap;"><button class="btn-admin-outline" onclick="openUserEditor(${u.id})">Изменить</button> <button class="btn-admin-danger" onclick="deleteUser(${u.id})">Удалить</button></td></tr>`).join('')}</tbody></table></div>`;
}
async function openUserEditor(id){
  const list = await api.request('/users');
  const u = id ? list.find(x=>x.id===id) : null;
  openAdminModal(`<button onclick="closeAdminModal()" style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);">×</button>
    <h3>${u?'Редактирование':'Новый пользователь'}</h3><div class="modal-sub">Логин и пароль для входа в панель.</div>
    <form onsubmit="saveUser(event, ${u?u.id:'null'})"><div class="form-grid">
      <label class="form-field">Логин *<input type="text" id="uLogin" value="${esc(u?u.login:'')}" ${u?'disabled':''} required></label>
      <label class="form-field">Имя *<input type="text" id="uName" value="${esc(u?u.name:'')}" required></label>
      <label class="form-field">Пароль ${u?'(пусто — без изменений)':'*'}<input type="text" id="uPass" value="" placeholder="${u?'Без изменений':'Пароль'}" ${u?'':'required'}></label>
      <label class="form-field">Роль<select id="uRole"><option value="admin" ${!u||u.role==='admin'?'selected':''}>Администратор</option><option value="superadmin" ${u&&u.role==='superadmin'?'selected':''}>Суперадмин</option></select></label>
      <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);"><input type="checkbox" id="uActive" ${!u||u.active?'checked':''} style="accent-color:var(--green-700);width:16px;height:16px;"> Активен</label>
    </div><div class="modal-actions"><button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button><button type="submit" class="btn-admin-primary">Сохранить</button></div></form>`);
}
async function saveUser(e, id){
  e.preventDefault();
  const data = { name: $('#uName').value.trim(), password: $('#uPass').value.trim(), role: $('#uRole').value, active: $('#uActive').checked };
  try{
    if(id) await api.request('/users/'+id,'PUT',data);
    else { data.login = $('#uLogin').value.trim().toLowerCase(); await api.request('/users','POST',data); }
    closeAdminModal(); renderUsersSection(); showToast('Сохранено');
  } catch(err){ showToast(err.message); }
}
async function deleteUser(id){
  if(!confirm('Удалить пользователя?')) return;
  try{ await api.request('/users/'+id,'DELETE'); renderUsersSection(); showToast('Удалён'); } catch(err){ showToast(err.message); }
}

/* Журнал */
async function renderLogsSection(){
  const logs = await api.request('/log?limit=200');
  $('#adminContent').innerHTML = `<div class="admin-toolbar"><div><h2>Журнал действий</h2><div class="sec-desc">Последние 200 действий.</div></div><button class="btn-admin-danger" onclick="clearLogs()">Очистить</button></div>
    <div class="admin-card" style="padding:0;overflow-x:auto;"><table class="admin-table">
      <thead><tr><th>Время</th><th>Пользователь</th><th>Действие</th><th>Детали</th></tr></thead>
      <tbody>${logs.length?logs.map(l=>`<tr><td style="white-space:nowrap;">${new Date(l.created_at).toLocaleString('ru-RU')}</td><td>${esc(l.user_name||'')}</td><td><strong>${esc(l.action)}</strong></td><td>${esc(l.details||'')}</td></tr>`).join(''):'<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--text-muted);">Пусто</td></tr>'}</tbody>
    </table></div>`;
}
async function clearLogs(){ if(!confirm('Очистить журнал?')) return; try{ await api.request('/log','DELETE'); renderLogsSection(); showToast('Очищено'); } catch(e){ showToast(e.message); } }
