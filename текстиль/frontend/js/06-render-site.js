window.renderSite = function(){
  const g=G(), c=C(), v=V(), t=TECH();
  applyTheme(); applyCardSettings();
  renderNotices();

  $('#siteTopbar').style.display = v.topbar !== false ? '' : 'none';
  $('#siteSubnav').style.display = v.subnav !== false ? '' : 'none';
  $('#heroSection').style.display = v.hero !== false ? '' : 'none';
  $('#b2bStrip').style.display = v.b2b !== false ? '' : 'none';
  $('#sidebarCard').style.display = v.sidebarCard !== false ? '' : 'none';
  $('#siteFooter').style.display = v.footer !== false ? '' : 'none';

  $('#tbAddress').textContent = '📍 ' + (g.address||'');
  $('#tbHours').textContent = '🕒 ' + (g.hours||'');
  $('#tbVat').textContent = g.vatNote||'';
  $('#tbEmail').textContent = '✉ ' + (g.email||''); $('#tbEmail').href = 'mailto:' + (g.email||'');
  $('#tbPriceLink').textContent = '⬇ ' + (g.priceListLabel||'Скачать прайс-лист');

  $('#rnHtml').innerHTML = `<strong>Актуальные цены:</strong> ${esc(c.rateNotice||'')} <a href="${esc(telHref(g.phone))}" style="font-weight:700;text-decoration:underline;color:#4a3500;">${esc(g.phone||'')}</a>`;
  $('#rnRight').textContent = c.rateNoticeRight||'';

  $('#headerBrand').textContent = g.brandName||''; $('#headerDomain').textContent = g.domain||'';
  $('#catalogBtnCount').textContent = state.products.length;
  $('#headerPhone').textContent = g.phone||''; $('#headerPhone').href = telHref(g.phone);
  $('#headerPhoneSub').textContent = g.phone2 ? `${g.phone2} • опт и розница` : 'опт и розница';

  $('#heroTag').textContent = c.heroTag||'';
  $('#heroTitle').textContent = c.heroTitle||'';
  $('#heroSubtitle').textContent = c.heroSubtitle||'';
  $('#heroFeatures').innerHTML = (c.heroFeatures||[]).map(f=>`<span>${esc(f)}</span>`).join('');
  $('#heroBtn1').textContent = c.heroBtn1||'Перейти в каталог';
  $('#heroBtn2').textContent = c.heroBtn2||'Скачать прайс-лист';
  $('#rfqBox').style.display = v.rfq !== false ? '' : 'none';
  $('#rfqTitle').textContent = c.rfqTitle||''; $('#rfqSubtitle').textContent = c.rfqSubtitle||'';
  $('#rfqOptions').innerHTML = (c.rfqOptions||[]).map(o=>`<option>${esc(o)}</option>`).join('');

  $('#b2bGrid').innerHTML = (c.b2bItems||[]).map(it=>`<div class="b2b-item"><div class="b2b-icon">${esc(it.icon)}</div><div><h4>${esc(it.title)}</h4><p>${esc(it.desc)}</p></div></div>`).join('');

  const sp = $('#sidebarPhone'); if(sp){ sp.textContent = '📞 ' + (g.phone||''); sp.href = telHref(g.phone); }

  $('#footerBrand').textContent = g.brandName||'';
  $('#footerDomain').textContent = 'Интернет-магазин ' + String(g.domain||'').split('•')[0].trim();
  $('#footerRequisites').innerHTML = `<strong>Адрес:</strong> ${esc(g.fullAddress||'')}<br/><strong>ОГРН:</strong> ${esc(g.requisites?.ogrn||'')}<br/><strong>ИНН:</strong> ${esc(g.requisites?.inn||'')} · <strong>КПП:</strong> ${esc(g.requisites?.kpp||'')}`;
  $('#footerContacts').innerHTML = `<li><a href="${esc(telHref(g.phone))}" style="font-weight:700;color:var(--green-900);font-size:15px;">${esc(g.phone||'')}</a></li>${g.phone2?`<li><a href="${esc(telHref(g.phone2))}">${esc(g.phone2)}</a></li>`:''}<li><a href="mailto:${esc(g.email||'')}">${esc(g.email||'')}</a></li>`;
  $('#footerBottomLeft').textContent = g.footerBottomLeft||'';
  $('#footerBottomRight').textContent = g.footerBottomRight||'';

  renderAuthArea();
  renderSlider();
  renderRecommended();
  renderCategories();
  applyFilters();
  updateCartUI();
  const ordersOff = t.ordersEnabled === false;
  const cBtn = document.querySelector('.cart-btn');
  if (cBtn) cBtn.style.display = ordersOff ? 'none' : '';
  applyTechSettings();
};


function renderRecommended(){
  const sec = $('#recommendedSection'), grid = $('#recommendedGrid'); if(!sec||!grid) return;
  const t = TECH();
  if(t.showRecommended === false){ sec.style.display='none'; return; }
  sec.style.display = '';
  $('#recTitle').textContent = t.recommendedTitle || 'Рекомендуем';
  let list = state.products.filter(p=>p.recommended);
  const cnt = Math.max(1, Math.min(12, Number(t.recommendedCount)||4));
  if(!list.length) list = state.products.slice(0, cnt);
  list = list.slice(0, cnt);
  grid.innerHTML = list.map(renderProductCard).join('');
}

function currentPageType(){
  if (document.body.classList.contains('view-product')) return 'product';
  if (document.body.classList.contains('view-page')) return 'page';
  if (document.body.classList.contains('view-catalog')) return 'catalog';
  return 'home';
}

function renderNotices(){
  // Очистить все слоты
  $$('.notices').forEach(el => el.innerHTML = '');
  const pageType = currentPageType();
  const now = Date.now();
  const list = (state.notices || []).filter(n => {
    if (!n.enabled) return false;
    if (n.starts_at && new Date(n.starts_at).getTime() > now) return false;
    if (n.ends_at && new Date(n.ends_at).getTime() < now) return false;
    const pages = String(n.pages || 'all').split(',').map(s => s.trim()).filter(Boolean);
    return pages.includes('all') || pages.includes(pageType);
  });
  list.forEach(n => {
    const slot = document.querySelector(`.notices[data-slot="${n.slot}"]`);
    if (!slot) return;
    const styles = [];
    styles.push(`background:${n.bg_color || '#fff8e6'}`);
    styles.push(`color:${n.text_color || '#6b4e00'}`);
    if (n.border_color) styles.push(`border-bottom:1px solid ${n.border_color}`);
    if (n.font_weight) styles.push(`font-weight:${n.font_weight}`);
    if (n.font_size) styles.push(`font-size:${Number(n.font_size)||13}px`);
    const linkHtml = n.link_text && n.link_url
      ? ` <a href="${esc(n.link_url)}">${esc(n.link_text)}</a>` : '';
    const titleHtml = n.title ? `<strong>${esc(n.title)}</strong> ` : '';
    const el = document.createElement('div');
    el.className = 'notice';
    el.setAttribute('style', styles.join(';'));
    el.innerHTML = `<div class="notice-inner">
      <div class="notice-text">${titleHtml}${esc(n.text)}${linkHtml}</div>
      ${n.right_text ? `<div class="notice-right">${esc(n.right_text)}</div>` : ''}
    </div>`;
    slot.appendChild(el);
  });
}
