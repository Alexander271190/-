window.state = {
  settings: { general:{}, content:{}, delivery:{}, colors:{}, visibility:{}, slider:{}, cardSettings:{}, permissions:{}, tech:{} },
  categories: [], products: [], slides: [], pages: [], user: null, permissions: null,
  cart: [], currentCategory: 'all', currentView: 'grid', adminSection: 'products', notices: [],
};
window.loadBootstrap = async function(mode='public'){
  const res = await api.request('/bootstrap' + (mode === 'admin' ? '' : '/public'));
  state.settings = res.settings || state.settings;
  state.categories = res.categories || [];
  state.products = res.products || [];
  state.slides = res.slides || [];
  state.pages = res.pages || [];
  state.notices = res.notices || [];
};
const S = () => state.settings || {};
const G = () => S().general || {};
const C = () => S().content || {};
const D = () => S().delivery || {};
const V = () => S().visibility || {};
const SL = () => S().slider || {};
const CS = () => S().cardSettings || {};
const TECH = () => S().tech || {};
const COL = () => S().colors || {};

function hexToRgb(h){h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return{r:(n>>16)&255,g:(n>>8)&255,b:n&255}}
function mix(c1,c2,w){const a=hexToRgb(c1),b=hexToRgb(c2);w=Math.max(0,Math.min(1,w));const r=Math.round(a.r*(1-w)+b.r*w),g=Math.round(a.g*(1-w)+b.g*w),bl=Math.round(a.b*(1-w)+b.b*w);return '#'+[r,g,bl].map(x=>x.toString(16).padStart(2,'0')).join('')}
function applyTheme(){
  const c = COL(); const p = /^#[0-9a-fA-F]{6}$/.test(c.primary||'')?c.primary:'#388e3c'; const a = /^#[0-9a-fA-F]{6}$/.test(c.accent||'')?c.accent:'#f59e0b';
  const r = document.documentElement.style;
  r.setProperty('--green-700',p); r.setProperty('--green-800',mix(p,'#000',.18)); r.setProperty('--green-900',mix(p,'#000',.42));
  r.setProperty('--green-600',mix(p,'#fff',.12)); r.setProperty('--green-100',mix(p,'#fff',.86)); r.setProperty('--green-50',mix(p,'#fff',.94));
  r.setProperty('--accent',a);
}
function applyCardSettings(){
  const c = CS(); const r = document.documentElement.style;
  const cols = [2,3,4].includes(Number(c.columns)) ? Number(c.columns) : 3;
  r.setProperty('--card-cols', cols);
  r.setProperty('--card-thumb-h', Math.max(100, Math.min(320, Number(c.thumbHeight)||175)) + 'px');
  r.setProperty('--card-bg', /^#[0-9a-fA-F]{6}$/.test(c.bgColor||'')?c.bgColor:'#ffffff');
  r.setProperty('--card-border', /^#[0-9a-fA-F]{6}$/.test(c.borderColor||'')?c.borderColor:'#dfe6e2');
  r.setProperty('--card-price-color', /^#[0-9a-fA-F]{6}$/.test(c.priceColor||'')?c.priceColor:'#1b4332');
  r.setProperty('--card-radius', Math.max(0, Math.min(32, Number(c.radius)||14)) + 'px');
  document.body.classList.toggle('hide-card-specs', c.showSpecs === false);
  document.body.classList.toggle('hide-card-badges', c.showBadge === false);
  document.body.classList.toggle('no-hover-lift', c.hoverLift === false);
}
function applyTechSettings(){
  const t = TECH();
  document.title = t.siteTitle || 'ООО «ТехТекстиль»';
  let meta = document.querySelector('meta[name="description"]');
  if(!meta){meta = document.createElement('meta'); meta.name='description'; document.head.appendChild(meta);}
  meta.content = t.metaDescription || '';
  let st = document.getElementById('customCssTag');
  if(!st){ st = document.createElement('style'); st.id='customCssTag'; document.head.appendChild(st); }
  st.textContent = t.customCss || '';
  const ac = document.getElementById('analyticsContainer');
  if(ac){ ac.innerHTML = ''; if(t.analyticsCode){ try{ ac.appendChild(document.createRange().createContextualFragment(t.analyticsCode)); }catch{ ac.textContent = t.analyticsCode; } } }
  const mo = document.getElementById('maintenanceOverlay');
  if(mo){
    const on = !!t.maintenanceMode && !state.user;
    mo.classList.toggle('open', on);
    if(on){ $('#maintTitle').textContent = G().brandName || 'ТехТекстиль'; $('#maintText').textContent = t.maintenanceText || 'Сайт на обслуживании'; const mp=$('#maintPhone'); mp.textContent = G().phone || ''; mp.href = telHref(G().phone); }
  }
}
