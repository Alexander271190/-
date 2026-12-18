async function renderBackupSection(){
  $('#adminContent').innerHTML = `
    <h2>Бэкапы и сброс</h2><div class="sec-desc">Экспорт/импорт настроек и данных, экспорт заявок.</div>
    <div class="admin-card"><h3>Экспорт JSON</h3><button class="btn-admin-primary" onclick="downloadBackupJson()">⬇ Скачать JSON</button></div>
    <div class="admin-card"><h3>Экспорт заявок CSV</h3><button class="btn-admin-primary" onclick="downloadOrdersCsv()">⬇ Скачать CSV</button></div>
    <div class="admin-card"><h3>Импорт JSON</h3><input type="file" accept=".json,application/json" onchange="importBackupFile(event)"></div>`;
}
async function downloadBackupJson(){
  try { const data = await api.request('/backup/export');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type:'application/json' }));
    a.download = 'backup-' + new Date().toISOString().slice(0,10) + '.json'; a.click(); showToast('Скачано');
  } catch (e) { showToast(e.message); }
}
async function downloadOrdersCsv(){
  try { const token = api.token; const res = await fetch('/api/orders/export.csv', { headers: { Authorization: 'Bearer ' + token } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob(); const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'orders-' + new Date().toISOString().slice(0,10) + '.csv'; a.click(); showToast('Скачано');
  } catch (e) { showToast(e.message); }
}
async function importBackupFile(e){
  const f = e.target.files[0]; if (!f) return;
  const text = await f.text();
  let data; try { data = JSON.parse(text); } catch { return showToast('Ошибка JSON'); }
  if (!confirm('Импортировать настройки из файла?')) return;
  try { await api.request('/backup/import','POST', data); await loadBootstrap('admin'); renderSite(); showToast('Импортировано'); } catch(err) { showToast(err.message); }
}
