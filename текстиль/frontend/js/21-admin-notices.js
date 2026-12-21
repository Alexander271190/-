const NOTICE_SLOT_LABELS = {
  'topbar-bottom': 'Под шапкой контактов',
  'header-bottom': 'Под меню',
  'footer-top':     'Над подвалом',
};
const NOTICE_PAGE_LABELS = {
  all: 'Все страницы', home: 'Главная', catalog: 'Каталог',
  product: 'Страница товара', page: 'Статическая страница',
};
const NOTICE_PRESETS = {
  info:    { bg:'#e3f2fd', text:'#1565c0', border:'#bbdefb' },
  warning: { bg:'#fff8e6', text:'#6b4e00', border:'#f3dfb0' },
  danger:  { bg:'#ffffff', text:'#c62828', border:'#f2b8b5' },
  success: { bg:'#e8f5e9', text:'#2d6a4f', border:'#a5d6a7' },
};

// datetime-local -> 'YYYY-MM-DD HH:MM:SS' для MySQL
const toSql = v => v ? v.replace('T', ' ') + ':00' : null;
// из БД ('2026-12-21 15:00:00') -> формат datetime-local
const toLocal = v => v ? String(v).replace(' ', 'T').slice(0, 16) : '';

function renderNoticesSection(){
  $('#adminContent').innerHTML = `
    <div class="admin-toolbar">
      <div><h2>Плашки и уведомления</h2>
      <div class="sec-desc">Гибкие информационные полосы: актуальные цены, акции, предупреждения. Настраиваются фон, цвет, текст, расположение.</div></div>
      <button class="btn-admin-primary" onclick="openNoticeEditor()">+ Создать плашку</button>
    </div>
    <div id="adminNoticesList"></div>`;
  renderNoticesList();
}

function renderNoticesList(){
  const box = $('#adminNoticesList'); if(!box) return;
  const list = state.notices || [];
  if (!list.length){
    box.innerHTML = `<div class="admin-card" style="text-align:center;color:var(--text-muted);padding:30px;">Плашек пока нет. Создайте первую — например «Актуальные цены».</div>`;
    return;
  }
  box.innerHTML = list.map((n, idx) => {
    const bg = n.bg_color || '#fff8e6';
    const color = n.text_color || '#6b4e00';
    const border = n.border_color ? `border-bottom:1px solid ${n.border_color};` : '';
    const preview = `<div style="background:${esc(bg)};color:${esc(color)};${esc(border)}border-radius:6px;padding:6px 10px;font-size:12.5px;margin-top:8px;">
      ${n.title ? `<strong>${esc(n.title)}</strong> ` : ''}${esc(n.text)}
      ${n.right_text ? `<span style="float:right;opacity:.85;">${esc(n.right_text)}</span>` : ''}
    </div>`;
    return `<div class="admin-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <strong>${esc(n.title || n.text.slice(0,60))}</strong>
          <span class="tag-badge tag-gray">${esc(NOTICE_SLOT_LABELS[n.slot] || n.slot)}</span>
          <span class="tag-badge tag-gray">${esc(NOTICE_PAGE_LABELS[n.pages] || n.pages)}</span>
          <span class="tag-badge ${n.enabled ? 'tag-green' : 'tag-gray'}">${n.enabled ? 'Активна' : 'Скрыта'}</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn-admin-outline" style="padding:4px 8px;" onclick="moveNotice('${n.id}',-1)" ${idx===0?'disabled':''}>↑</button>
          <button class="btn-admin-outline" style="padding:4px 8px;" onclick="moveNotice('${n.id}',1)" ${idx===list.length-1?'disabled':''}>↓</button>
          <button class="btn-admin-outline" onclick="openNoticeEditor('${n.id}')">Изменить</button>
          <button class="btn-admin-danger" onclick="deleteNotice('${n.id}')">Удалить</button>
        </div>
      </div>
      ${preview}
    </div>`;
  }).join('');
}

function openNoticeEditor(id){
  const n = id ? (state.notices || []).find(x => x.id === id) : null;
  const opt = (val, cur, label) => `<option value="${esc(val)}" ${String(cur)===String(val)?'selected':''}>${label||esc(val)}</option>`;
  openAdminModal(`
    <button onclick="closeAdminModal()" style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);">×</button>
    <h3>${n ? 'Редактирование плашки' : 'Новая плашка'}</h3>
    <div class="modal-sub">Настраивается без правки кода. Изменения сразу видны на сайте.</div>
    <form onsubmit="saveNotice(event, ${n ? `'${n.id}'` : 'null'})">
      <div class="form-grid">
        <label class="form-field full">Заголовок (жирный префикс, необязательно)
          <input id="nTitle" value="${esc(n?.title || '')}" placeholder="Актуальные цены">
        </label>
        <label class="form-field full">Текст *
          <input id="nText" value="${esc(n?.text || '')}" required placeholder="в связи с курсовой волатильностью...">
        </label>
        <label class="form-field full">Доп. текст справа
          <input id="nRightText" value="${esc(n?.right_text || '')}" placeholder="Отгрузка от 1 рулона • НДС / Отсрочка">
        </label>
        <label class="form-field">Расположение
          <select id="nSlot">
            ${Object.entries(NOTICE_SLOT_LABELS).map(([k,l]) => opt(k, n?.slot||'topbar-bottom', l)).join('')}
          </select>
        </label>
        <label class="form-field">Показывать на
          <select id="nPages">
            ${Object.entries(NOTICE_PAGE_LABELS).map(([k,l]) => opt(k, n?.pages||'all', l)).join('')}
          </select>
        </label>
        <label class="form-field">Насыщенность шрифта
          <select id="nFontWeight">
            ${opt('400', n?.font_weight||'500', 'Обычный')}
            ${opt('500', n?.font_weight||'500', 'Средний')}
            ${opt('600', n?.font_weight||'500', 'Полужирный')}
            ${opt('700', n?.font_weight||'500', 'Жирный')}
          </select>
        </label>
        <label class="form-field">Размер шрифта
          <select id="nFontSize">
            ${opt(12, n?.font_size||13, 'Мелкий (12)')}
            ${opt(13, n?.font_size||13, 'Обычный (13)')}
            ${opt(14, n?.font_size||13, 'Крупный (14)')}
            ${opt(15, n?.font_size||13, 'Очень крупный (15)')}
          </select>
        </label>
      </div>

      <div class="admin-card" style="margin-top:14px;">
        <h4 style="font-size:14px;color:var(--green-900);margin-bottom:10px;">Оформление</h4>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          <button type="button" class="btn-admin-outline" onclick="applyNoticePreset('info')">📘 Инфо</button>
          <button type="button" class="btn-admin-outline" onclick="applyNoticePreset('warning')">⚠️ Предупреждение</button>
          <button type="button" class="btn-admin-outline" onclick="applyNoticePreset('danger')">🔴 Красный на белом</button>
          <button type="button" class="btn-admin-outline" onclick="applyNoticePreset('success')">✅ Успех</button>
        </div>
        <div class="form-grid">
          <label class="form-field">Фон<input type="color" id="nBg" value="${esc(n?.bg_color || '#fff8e6')}"></label>
          <label class="form-field">Текст<input type="color" id="nTextColor" value="${esc(n?.text_color || '#6b4e00')}"></label>
          <label class="form-field">Рамка снизу<input type="color" id="nBorderColor" value="${esc(n?.border_color || '#f3dfb0')}"></label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);margin-top:22px;">
            <input type="checkbox" id="nShowBorder" ${!n || n.border_color ? 'checked' : ''} style="accent-color:var(--green-700);width:16px;height:16px;"> Показывать рамку
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h4 style="font-size:14px;color:var(--green-900);margin-bottom:10px;">Ссылка (необязательно)</h4>
        <div class="form-grid">
          <label class="form-field">Текст ссылки<input id="nLinkText" value="${esc(n?.link_text || '')}" placeholder="Скачать прайс-лист"></label>
          <label class="form-field">URL<input id="nLinkUrl" value="${esc(n?.link_url || '')}" placeholder="/p/delivery"></label>
        </div>
      </div>

      <div class="admin-card">
        <h4 style="font-size:14px;color:var(--green-900);margin-bottom:10px;">Период показа (необязательно)</h4>
        <div class="form-grid">
          <label class="form-field">С<input type="datetime-local" id="nStartsAt" value="${toLocal(n?.starts_at)}"></label>
          <label class="form-field">По<input type="datetime-local" id="nEndsAt" value="${toLocal(n?.ends_at)}"></label>
        </div>
      </div>

      <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);margin-top:6px;">
        <input type="checkbox" id="nEnabled" ${!n || n.enabled ? 'checked' : ''} style="accent-color:var(--green-700);width:16px;height:16px;"> Активна
      </label>

      <h4 style="margin-top:16px;font-size:14px;color:var(--green-900);">Предпросмотр</h4>
      <div id="nPreview" style="border-radius:6px;overflow:hidden;margin-top:6px;"></div>

      <div class="modal-actions">
        <button type="button" class="btn-admin-outline" onclick="closeAdminModal()">Отмена</button>
        <button type="submit" class="btn-admin-primary">Сохранить</button>
      </div>
    </form>
  `);

  requestAnimationFrame(() => {
    const form = $('#adminModalBox form');
    if (form) form.addEventListener('input', updateNoticePreview);
    updateNoticePreview();
  });
}

function applyNoticePreset(name){
  const p = NOTICE_PRESETS[name]; if (!p) return;
  $('#nBg').value = p.bg;
  $('#nTextColor').value = p.text;
  $('#nBorderColor').value = p.border;
  $('#nShowBorder').checked = true;
  updateNoticePreview();
}

function updateNoticePreview(){
  const box = $('#nPreview'); if (!box) return;
  const bg = $('#nBg')?.value || '#fff8e6';
  const color = $('#nTextColor')?.value || '#6b4e00';
  const border = $('#nShowBorder')?.checked ? ($('#nBorderColor')?.value || '#f3dfb0') : null;
  const title = $('#nTitle')?.value.trim() || '';
  const text = $('#nText')?.value.trim() || '';
  const right = $('#nRightText')?.value.trim() || '';
  const weight = $('#nFontWeight')?.value || '500';
  const size = Number($('#nFontSize')?.value) || 13;
  const lt = $('#nLinkText')?.value.trim();
  const lu = $('#nLinkUrl')?.value.trim();
  const linkHtml = lt && lu ? ` <a style="color:inherit;text-decoration:underline;font-weight:700;">${esc(lt)}</a>` : '';
  const style = `background:${esc(bg)};color:${esc(color)};${border ? `border-bottom:1px solid ${esc(border)};` : ''}font-weight:${esc(weight)};font-size:${size}px;padding:8px 14px;`;
  box.innerHTML = `<div style="${style}display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
    <div>${title ? `<strong>${esc(title)}</strong> ` : ''}${esc(text)}${linkHtml}</div>
    ${right ? `<div style="white-space:nowrap;opacity:.9;">${esc(right)}</div>` : ''}
  </div>`;
}

async function saveNotice(e, id){
  e.preventDefault();
  const text = ($('#nText')?.value || '').trim();
  if (!text) return showToast('Текст обязателен');
  const data = {
    title: ($('#nTitle')?.value || '').trim() || null,
    text,
    right_text: ($('#nRightText')?.value || '').trim() || null,
    slot: $('#nSlot').value,
    pages: $('#nPages').value,
    bg_color: $('#nBg').value,
    text_color: $('#nTextColor').value,
    border_color: $('#nShowBorder').checked ? ($('#nBorderColor').value || null) : null,
    font_weight: $('#nFontWeight').value,
    font_size: Number($('#nFontSize').value) || 13,
    link_text: ($('#nLinkText')?.value || '').trim() || null,
    link_url: ($('#nLinkUrl')?.value || '').trim() || null,
    enabled: $('#nEnabled').checked,
    starts_at: toSql($('#nStartsAt')?.value),
    ends_at: toSql($('#nEndsAt')?.value),
  };
  try {
    if (id) await api.request('/notices/' + id, 'PUT', data);
    else    await api.request('/notices', 'POST', data);
    closeAdminModal();
    await refreshAll(false);
    renderNoticesSection();
    showToast(id ? 'Плашка сохранена' : 'Плашка создана');
  } catch (err) { showToast(err.message); }
}

async function deleteNotice(id){
  const n = (state.notices || []).find(x => x.id === id);
  if (!n) return;
  if (!confirm(`Удалить плашку «${n.title || n.text.slice(0,40)}»?`)) return;
  try {
    await api.request('/notices/' + id, 'DELETE');
    await refreshAll(false);
    renderNoticesSection();
    showToast('Удалено');
  } catch (e) { showToast(e.message); }
}

async function moveNotice(id, dir){
  const list = state.notices || [];
  const idx = list.findIndex(x => x.id === id);
  const nIdx = idx + dir;
  if (nIdx < 0 || nIdx >= list.length) return;
  const ids = list.map(x => x.id);
  const [m] = ids.splice(idx, 1);
  ids.splice(nIdx, 0, m);
  try {
    await api.request('/notices/reorder', 'POST', { ids });
    await refreshAll(false);
    renderNoticesList();
    showToast('Порядок изменён');
  } catch (e) { showToast(e.message); }
}
