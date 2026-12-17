window.api = {
  token: localStorage.getItem('tt_token') || '',
  setToken(t){ this.token = t; if(t) localStorage.setItem('tt_token', t); else localStorage.removeItem('tt_token'); },
  async request(path, method='GET', body=null, isForm=false){
    const headers = {};
    if(this.token) headers.Authorization = 'Bearer ' + this.token;
    const init = { method, headers };
    if(body){ if(isForm) init.body = body; else { headers['Content-Type']='application/json'; init.body=JSON.stringify(body); } }
    const res = await fetch('/api'+path, init);
    let data=null; try{data=await res.json()}catch{}
    if(!res.ok){
      if(res.status===401 && !path.startsWith('/auth/login')){ this.setToken(''); state.user=null; state.permissions=null; renderAuthArea(); closeAdmin(); openLoginModal(); }
      throw new Error(data?.error || ('HTTP '+res.status));
    }
    return data;
  }
};
let toastTimer;
window.showToast = function(msg){
  const t = $('#toast'); if(!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove('show'), 2800);
};
