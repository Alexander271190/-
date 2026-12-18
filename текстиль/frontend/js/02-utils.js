const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function formatPrice(n){return Number(n).toLocaleString('ru-RU')}
function uid(p='id'){return p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function lines(t){return String(t||'').split('\n').map(x=>x.trim()).filter(Boolean)}
function hasPrice(p){return p.price!==null&&p.price!==undefined&&p.price!==''&&!isNaN(Number(p.price))}
function catName(id){const c=state.categories.find(x=>x.id===id);return c?c.name:'Без категории'}
function telHref(p){return 'tel:'+String(p||'').replace(/[^\d+]/g,'')}
function can(perm){
  if (!state.user) return false;
  if (state.user.role === 'superadmin') return true;
  return Array.isArray(state.permissions) && state.permissions.includes(perm);
}
function debounce(fn, ms=250){ let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), ms); }; }
function formatDate(d){ return d ? new Date(d).toLocaleString('ru-RU') : '—'; }
function parseQuery(){ return Object.fromEntries(new URLSearchParams(location.search)); }
function buildQuery(obj){ const u = new URLSearchParams(); Object.entries(obj).forEach(([k,v])=>{ if(v!=='' && v!=null) u.set(k,v); }); return u.toString(); }
