(async () => {
  const u = location.pathname.split('/')[1], root = document.getElementById('pv');
  try {
    const r = await fetch('/api/public/' + encodeURIComponent(u)), j = await r.json();
    if (!r.ok) throw new Error(j.error);
    document.title = (j.portfolio.profile.name || u) + ' — MeCode';
    root.innerHTML = renderPortfolio(j.portfolio);
    initMusic(j.portfolio);
  } catch (e) {
    root.innerHTML = `<div class="empty"><h1>${esc(e.message || 'Not found')}</h1><p>This portfolio is unpublished or doesn't exist.</p><a href="/" class="pf-btn">Build yours on MeCode</a></div>`;
  }
})();
