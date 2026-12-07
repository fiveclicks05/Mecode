const $ = s => document.querySelector(s);
const clone = o => JSON.parse(JSON.stringify(o));
const rid = () => Math.random().toString(36).slice(2, 9);
const api = async (m, u, b) => {
  const r = await fetch(u, { method: m, headers: b ? { 'Content-Type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed.');
  return j;
};
const toast = (m, err) => { const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = m; $('#toasts').append(t); setTimeout(() => t.remove(), 3500); };
const ask = (title, body, ok = 'Confirm') => new Promise(res => {
  $('#modal').innerHTML = `<div class="scrim"><div class="dlg"><h3>${esc(title)}</h3><p>${body}</p><div class="row-end"><button class="btn" data-m="0">Cancel</button><button class="btn pri" data-m="1">${esc(ok)}</button></div></div></div>`;
  $('#modal').onclick = e => { const b = e.target.closest('[data-m]'); if (b || e.target.classList.contains('scrim')) { $('#modal').innerHTML = ''; res(b && b.dataset.m === '1'); } };
});
const tell = (title, body) => { $('#modal').innerHTML = `<div class="scrim"><div class="dlg"><h3>${esc(title)}</h3><p>${body}</p><div class="row-end"><button class="btn pri" data-m="1">Done</button></div></div></div>`; $('#modal').onclick = e => { if (e.target.closest('[data-m]') || e.target.classList.contains('scrim')) $('#modal').innerHTML = ''; }; };
const getp = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
const setp = (o, p, v) => { const k = p.split('.'), l = k.pop(); k.reduce((a, x) => a[x] ??= {}, o)[l] = v; };
const pubUrl = () => `${location.host}/${S.user.username}`;

const defaults = u => ({
  theme: 'dark', colors: {}, hover: 'lift',
  profile: { name: u.username, title: 'Full-Stack Developer', avatar: '', about: 'Write a few lines about who you are and what you build.', email: u.email, phone: '', location: '', socials: [{ type: 'GitHub', url: '' }] },
  sections: [
    { id: rid(), type: 'skills', title: 'Skills', tags: 'JavaScript, TypeScript, Node.js, Python' },
    { id: rid(), type: 'projects', title: 'My Projects', items: [{ title: 'Project name', desc: 'What it does and why you built it.', link: '', img: '' }] }
  ],
  bg: { type: 'none', color: '#09090b', c1: '#1e1b4b', c2: '#0f172a', angle: 135, img: '', brightness: 100, blur: 0, overlay: 30, pos: 'center', size: 'cover', auto: true },
  music: { src: '', builtin: '', autoplay: false, hidden: false, volume: 50 }
});
const BUILTIN_BG = [
  ['Aurora', 'linear-gradient(135deg,#0f2027,#2c5364)'], ['Dusk', 'linear-gradient(135deg,#41295a,#2f0743)'], ['Forest', 'linear-gradient(135deg,#0b3d2e,#134e4a)'], ['Ember', 'linear-gradient(135deg,#3b0a0a,#7c2d12)']
].map(([n, g]) => {
  const st = [...g.matchAll(/#[0-9a-f]{6}/gi)].map(m => m[0]);
  return { n, svg: 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${st[0]}"/><stop offset="1" stop-color="${st[1]}"/></linearGradient><radialGradient id="r" cx=".75" cy=".2" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="1600" height="900" fill="url(#g)"/><rect width="1600" height="900" fill="url(#r)"/></svg>`) };
});

/* ---------- state ---------- */
const S = { user: null, p: null, saved: '', live: false, screen: 'dash', mode: 'edit', tab: 'profile', busy: false, authTab: 'login' };
const dirty = () => JSON.stringify(S.p) !== S.saved;
const load = d => { S.user = d.user; S.live = d.live; S.p = d.draft || defaults(d.user); S.p.colors ||= {}; S.saved = JSON.stringify(d.draft ? S.p : null); if (!d.draft) S.saved = ''; };

/* ---------- color tools ---------- */
const h2x = (h, s, l) => { s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
async function paletteFrom(url, bg) {
  const img = new Image(); img.crossOrigin = 'anonymous';
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
  const c = document.createElement('canvas'); c.width = c.height = 40; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 40, 40);
  const d = x.getImageData(0, 0, 40, 40).data, H = new Array(36).fill(0); let L = 0, W = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn;
    L += l; if (!dl) continue;
    const s = dl / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; h = (h * 60 + 360) % 360;
    const w = s * (1 - Math.abs(2 * l - 1)); H[Math.floor(h / 10) % 36] += w; W += w;
  }
  const hue = W > 3 ? H.indexOf(Math.max(...H)) * 10 + 5 : 220, sat = W > 3 ? 1 : .2;
  const avg = (L / 1600) * ((bg.brightness || 100) / 100) * (1 - (bg.overlay || 0) / 100), darkUi = avg < .62;
  const a = (hh, s, l) => h2x(((hh % 360) + 360) % 360, s * sat + (1 - sat) * 8, l);
  return darkUi
    ? { primary: a(hue, 80, 68), secondary: a(hue, 20, 70), accent: a(hue + 40, 85, 70), bg: a(hue, 35, 8), text: a(hue, 15, 86), heading: a(hue, 20, 97), card: a(hue, 30, 13), border: a(hue, 30, 26), button: a(hue, 75, 58) }
    : { primary: a(hue, 70, 30), secondary: a(hue, 20, 38), accent: a(hue + 40, 80, 38), bg: a(hue, 40, 95), text: a(hue, 20, 22), heading: a(hue, 30, 10), card: a(hue, 30, 99), border: a(hue, 25, 80), button: a(hue, 70, 34) };
}
async function adapt(silent) {
  const b = S.p.bg; let url = b.type === 'image' ? b.img : null;
  if (!url) return silent || toast('Choose a background image first.', true);
  try { S.p.colors[S.p.theme] = await paletteFrom(url, b); refresh(); drawSide(); if (!silent) toast('Palette generated from your background.'); }
  catch { toast('Could not read that image for colors.', true); }
}

/* ---------- upload ---------- */
async function shrink(file, max, square) {
  const bmp = await createImageBitmap(file); let w = bmp.width, h = bmp.height;
  const c = document.createElement('canvas'), x = c.getContext('2d');
  if (square) { const s = Math.min(w, h); c.width = c.height = Math.min(max, s); x.drawImage(bmp, (w - s) / 2, (h - s) / 2, s, s, 0, 0, c.width, c.height); }
  else { const k = Math.min(1, max / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); x.drawImage(bmp, 0, 0, c.width, c.height); }
  return new Promise(r => c.toBlob(r, 'image/jpeg', .85));
}
async function upload(input) {
  const f = input.files[0]; if (!f) return;
  const kind = input.dataset.kind, path = input.dataset.up;
  try {
    let body = f, type = f.type;
    if (kind === 'image') {
      if (!f.type.startsWith('image/')) throw new Error('Choose an image file.');
      body = await shrink(f, path === 'profile.avatar' ? 400 : 1920, path === 'profile.avatar'); type = 'image/jpeg';
    } else {
      if (!/^audio\/(mpeg|ogg|wav)$/.test(f.type)) throw new Error('Use an MP3, OGG, or WAV file.');
      if (f.size > 9e6) throw new Error('Audio must be under 9 MB.');
    }
    toast('Uploading…');
    const r = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': type }, body }), j = await r.json();
    if (!r.ok) throw new Error(j.error);
    setp(S.p, path, j.url);
    if (path === 'bg.img') { S.p.bg.type = 'image'; if (S.p.bg.auto) await adapt(true); }
    if (path === 'music.src') S.p.music.builtin = '';
    refresh(); drawSide(); toast('Uploaded.');
  } catch (e) { toast(e.message, true); }
  input.value = '';
}

/* ---------- views ---------- */
function authView() {
  const reg = S.authTab === 'register';
  return `<div class="auth"><div class="auth-art"><div class="logo big">{ }&nbsp;MeCode</div><h1>Your portfolio, built like you build everything else.</h1><p>Pick a theme, drop in a background, add some music, publish at <b>mecode.com/you</b>.</p></div>
  <form class="auth-card" data-form="auth"><div class="seg"><button type="button" data-act="authtab:login" class="${reg ? '' : 'on'}">Sign in</button><button type="button" data-act="authtab:register" class="${reg ? 'on' : ''}">Create account</button></div>
  ${reg ? `<label>Username<input name="username" autocomplete="username" placeholder="yourname" required><small>Your portfolio lives at mecode.com/username</small></label><label>Email<input name="email" type="email" autocomplete="email" required></label>` : `<label>Username or email<input name="login" autocomplete="username" required></label>`}
  <label>Password<input name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="${reg ? 8 : 1}" required></label>
  <div class="err" id="autherr"></div><button class="btn pri wide" ${S.busy ? 'disabled' : ''}>${S.busy ? '<span class="spin"></span>' : reg ? 'Create account' : 'Sign in'}</button></form></div>`;
}
function assets() {
  const a = [];
  if (S.p.bg.img && S.p.bg.img.startsWith('/uploads/')) a.push(['Background image', 'bg.img', S.p.bg.img]);
  if (S.p.music.src && S.p.music.src.startsWith('/uploads/')) a.push(['Music file', 'music.src', S.p.music.src]);
  if (S.p.profile.avatar) a.push(['Profile picture', 'profile.avatar', S.p.profile.avatar]);
  return a;
}
function dashView() {
  const a = assets();
  return `<div class="dash"><header class="top"><div class="logo">{ } MeCode</div><div class="grow"></div><span class="muted">${esc(S.user.username)}</span><button class="btn" data-act="logout">Sign out</button></header>
  <div class="grid">
   <section class="panel hero"><div class="status ${S.live ? 'live' : ''}"><i></i>${S.live ? 'Published' : 'Unpublished'}</div><h2>${esc(pubUrl())}</h2>
     <p class="muted">${dirty() ? 'You have unsaved changes in the editor.' : S.live ? 'Visitors can open this link without signing in.' : 'Only you can see your portfolio until you publish.'}</p>
     <div class="btns"><button class="btn pri" data-act="edit">Edit portfolio</button><button class="btn" data-act="preview">Preview</button>
     <button class="btn" data-act="${S.live ? 'unpublish' : 'publish'}">${S.live ? 'Unpublish' : 'Publish'}</button>
     ${S.live ? `<a class="btn" href="/${esc(S.user.username)}" target="_blank">View live</a><button class="btn" data-act="copy">Copy URL</button>` : ''}</div></section>
   <section class="panel"><h3>Theme</h3><div class="themes">${Object.entries(THEMES).map(([k, t]) => `<button class="theme ${S.p.theme === k ? 'on' : ''}" data-act="dtheme:${k}" style="--a:${t.c.bg};--b:${t.c.accent};--c:${t.c.card}"><span></span>${t.name}</button>`).join('')}</div></section>
   <section class="panel"><h3>Uploads</h3>${a.length ? a.map(x => `<div class="asset"><span>${x[0]}</span><button class="btn sm" data-act="rmasset:${x[1]}">Remove</button></div>`).join('') : '<p class="muted">Nothing uploaded yet. Add a background or music file in the editor.</p>'}</section>
   <section class="panel"><h3>Account</h3><p class="muted">${esc(S.user.email)}</p><form data-form="pw" class="stack"><input name="current" type="password" placeholder="Current password" autocomplete="current-password" required><input name="next" type="password" placeholder="New password (8+ characters)" minlength="8" autocomplete="new-password" required><button class="btn">Change password</button></form></section>
  </div></div>`;
}
function editorView() {
  const ed = S.mode === 'edit';
  return `<div class="ed"><header class="top"><button class="btn" data-act="dash">← Dashboard</button><div class="seg sm"><button data-act="mode:edit" class="${ed ? 'on' : ''}">Edit</button><button data-act="mode:view" class="${ed ? '' : 'on'}">View</button></div>
  <span class="dot" id="dot"></span><div class="grow"></div><button class="btn" data-act="discard">Discard changes</button><button class="btn pri" data-act="save" id="savebtn">Save changes</button><button class="btn" data-act="${S.live ? 'republish' : 'publish'}">${S.live ? 'Update live site' : 'Publish'}</button></header>
  <div class="body ${ed ? '' : 'noside'}">${ed ? `<aside id="side"></aside>` : ''}<div class="stage"><div id="pv"></div></div></div></div>`;
}
function paint() {
  $('#app').innerHTML = !S.user ? authView() : S.screen === 'editor' ? editorView() : dashView();
  if (S.user && S.screen === 'editor') { drawSide(); refresh(); }
}
function refresh() { const pv = $('#pv'); if (pv) pv.innerHTML = renderPortfolio(S.p); mark(); }
function mark() { const d = $('#dot'); if (d) { d.className = 'dot' + (dirty() ? ' on' : ''); d.title = dirty() ? 'Unsaved changes' : 'All changes saved'; } }

/* ---------- sidebar ---------- */
const F = (l, path, o = {}) => {
  const v = getp(S.p, path) ?? '';
  if (o.area) return `<label>${l}<textarea data-p="${path}" rows="4">${esc(v)}</textarea></label>`;
  if (o.sel) return `<label>${l}<select data-p="${path}">${o.sel.map(x => `<option value="${x[0]}" ${x[0] == v ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>`;
  if (o.range) return `<label>${l} <b class="muted">${v}</b><input type="range" data-p="${path}" data-n min="${o.range[0]}" max="${o.range[1]}" value="${v}"></label>`;
  if (o.chk) return `<label class="chk"><input type="checkbox" data-p="${path}" ${v ? 'checked' : ''}>${l}</label>`;
  return `<label>${l}<input data-p="${path}" value="${esc(v)}" ${o.ph ? `placeholder="${o.ph}"` : ''}></label>`;
};
const UP = (l, path, kind) => `<label class="file">${l}<input type="file" data-up="${path}" data-kind="${kind}" accept="${kind === 'image' ? 'image/*' : 'audio/mpeg,audio/ogg,audio/wav'}"></label>`;
const TABS = [['profile', 'Profile'], ['sections', 'Sections'], ['theme', 'Theme'], ['bg', 'Background'], ['music', 'Music']];
function secForm(s, i) {
  const b = `sections.${i}`, n = S.p.sections.length;
  const fields = s.type === 'text' ? F('Text', `${b}.text`, { area: 1 }) : s.type === 'skills' ? F('Skills (comma separated)', `${b}.tags`, { area: 1 })
    : (s.items || []).map((it, j) => `<div class="item"><div class="row-end"><b>Item ${j + 1}</b><button class="btn sm" data-act="delitem:${i}:${j}">Remove</button></div>
      ${F('Title', `${b}.items.${j}.title`)}${s.type === 'projects' ? F('Description', `${b}.items.${j}.desc`, { area: 1 }) + F('Link', `${b}.items.${j}.link`, { ph: 'https://' }) + UP('Project image', `${b}.items.${j}.img`, 'image')
        : F('Organization', `${b}.items.${j}.sub`) + F('Period', `${b}.items.${j}.period`, { ph: '2021 – 2024' }) + F('Details', `${b}.items.${j}.desc`, { area: 1 })}</div>`).join('') + `<button class="btn sm" data-act="additem:${i}">Add item</button>`;
  return `<details class="sec" ${S.open === s.id ? 'open' : ''} data-id="${s.id}"><summary>${esc(s.title || 'Untitled')}<span class="grow"></span>
    <button class="ic" data-act="secup:${i}" ${i ? '' : 'disabled'} title="Move up">↑</button><button class="ic" data-act="secdn:${i}" ${i < n - 1 ? '' : 'disabled'} title="Move down">↓</button><button class="ic" data-act="secdel:${i}" title="Delete section">✕</button></summary>${F('Section title', `${b}.title`)}${fields}</details>`;
}
function drawSide() {
  const el = $('#side'); if (!el) return; const p = S.p, t = S.tab; let h = '';
  if (t === 'profile') h = F('Name', 'profile.name') + F('Professional title', 'profile.title') + `<label>Username<input value="${esc(S.user.username)}" disabled></label>` + F('About me', 'profile.about', { area: 1 }) + UP('Profile picture', 'profile.avatar', 'image')
    + `<h4>Contact</h4>` + F('Email', 'profile.email') + F('Phone', 'profile.phone') + F('Location', 'profile.location')
    + `<h4>Social links</h4>` + (p.profile.socials || []).map((s, i) => `<div class="soc-row"><select data-p="profile.socials.${i}.type">${SOCIALS.map(x => `<option ${x === s.type ? 'selected' : ''}>${x}</option>`).join('')}</select><input data-p="profile.socials.${i}.url" value="${esc(s.url)}" placeholder="URL or username"><button class="ic" data-act="delsoc:${i}">✕</button></div>`).join('') + `<button class="btn sm" data-act="addsoc">Add link</button>`;
  if (t === 'sections') h = p.sections.map(secForm).join('') + `<h4>Add section</h4><div class="chips">${[['projects', 'Projects'], ['list:Experience', 'Experience'], ['list:Education', 'Education'], ['skills', 'Skills'], ['text', 'Custom']].map(x => `<button class="btn sm" data-act="addsec:${x[0]}">${x[1]}</button>`).join('')}</div>`;
  if (t === 'theme') {
    const c = cols(p);
    h = `<div class="themes">${Object.entries(THEMES).map(([k, x]) => `<button class="theme ${p.theme === k ? 'on' : ''}" data-act="theme:${k}" style="--a:${x.c.bg};--b:${x.c.accent};--c:${x.c.card}"><span></span>${x.name}</button>`).join('')}</div><h4>Colors for ${THEMES[p.theme].name}</h4>`
      + Object.keys(THEMES.dark.c).map(k => `<div class="crow"><span>${k[0].toUpperCase() + k.slice(1)}</span><input type="color" data-p="colors.${p.theme}.${k}" value="${hex(c[k])}"><input class="hexin" data-p="colors.${p.theme}.${k}" data-hex value="${hex(c[k])}" maxlength="7"></div>`).join('')
      + F('Hover effect', 'hover', { sel: [['lift', 'Lift'], ['glow', 'Glow'], ['none', 'None']] }) + `<button class="btn sm" data-act="resetcolors">Reset to theme colors</button>`;
  }
  if (t === 'bg') {
    const b = p.bg;
    h = F('Type', 'bg.type', { sel: [['none', 'Theme default'], ['color', 'Solid color'], ['gradient', 'Gradient'], ['image', 'Image']] })
      + (b.type === 'color' ? `<label>Color<input type="color" data-p="bg.color" value="${hex(b.color)}"></label>` : '')
      + (b.type === 'gradient' ? `<div class="crow"><span>From</span><input type="color" data-p="bg.c1" value="${hex(b.c1)}"><input type="color" data-p="bg.c2" value="${hex(b.c2)}"></div>` + F('Angle', 'bg.angle', { range: [0, 360] }) : '')
      + (b.type === 'image' ? `<h4>Built-in</h4><div class="bgs">${BUILTIN_BG.map((x, i) => `<button class="bgp" data-act="bgpre:${i}" style="background-image:url('${x.svg}')" title="${x.n}"></button>`).join('')}</div>` + UP('Upload image', 'bg.img', 'image')
        + F('Position', 'bg.pos', { sel: ['center', 'top', 'bottom', 'left', 'right'].map(x => [x, x]) }) + F('Scaling', 'bg.size', { sel: [['cover', 'Cover'], ['contain', 'Contain'], ['auto', 'Original']] }) : '')
      + (b.type !== 'none' ? F('Brightness', 'bg.brightness', { range: [20, 150] }) + F('Overlay', 'bg.overlay', { range: [0, 90] }) + F('Blur', 'bg.blur', { range: [0, 20] }) : '')
      + (b.type === 'image' ? `<h4>Adaptive colors</h4>` + F('Match colors to image automatically', 'bg.auto', { chk: 1 }) + `<button class="btn sm" data-act="adapt">Generate palette now</button><p class="muted">You can still edit any color in the Theme tab.</p>` : '');
  }
  if (t === 'music') {
    const m = p.music;
    h = F('Built-in track', 'music.builtin', { sel: [['', 'None'], ['calm', 'Calm pads'], ['neon', 'Neon drone']] }) + F('Audio URL (https)', 'music.src', { ph: 'https://…/track.mp3' }) + UP('Upload audio (MP3, OGG, WAV)', 'music.src', 'audio')
      + F('Volume', 'music.volume', { range: [0, 100] }) + F('Try to autoplay for visitors', 'music.autoplay', { chk: 1 }) + F('Hide player', 'music.hidden', { chk: 1 })
      + `<p class="muted">Music plays only on your public page. Browsers may block autoplay until a visitor clicks.</p>`;
  }
  el.innerHTML = `<nav class="tabs">${TABS.map(x => `<button class="${t === x[0] ? 'on' : ''}" data-act="tab:${x[0]}">${x[1]}</button>`).join('')}</nav><div class="pane">${h}</div>`;
}

/* ---------- actions ---------- */
async function save(quiet) {
  try { await api('PUT', '/api/portfolio', { draft: S.p }); S.saved = JSON.stringify(S.p); mark(); if (!quiet) toast('Saved.'); return true; }
  catch (e) { toast(e.message, true); return false; }
}
const ACT = {
  authtab: v => { S.authTab = v; paint(); },
  logout: async () => { await api('POST', '/api/logout'); S.user = null; paint(); },
  edit: () => { S.screen = 'editor'; S.mode = 'edit'; paint(); },
  preview: () => { S.screen = 'editor'; S.mode = 'view'; paint(); },
  dash: async () => { if (dirty() && !await ask('Leave the editor?', 'You have unsaved changes. Save them first, or they stay only in this tab.', 'Leave anyway')) return; S.screen = 'dash'; paint(); },
  mode: v => { S.mode = v; paint(); },
  tab: v => { S.tab = v; drawSide(); },
  save: () => save(),
  discard: async () => {
    if (!dirty()) return toast('Nothing to discard.');
    if (!await ask('Discard changes?', 'This resets the editor to your last saved version.', 'Discard')) return;
    const d = await api('GET', '/api/me'); load(d); paint(); toast('Changes discarded.');
  },
  publish: async () => {
    if (!await save(true)) return;
    try { await api('POST', '/api/publish'); S.live = true; paint(); tell('Published', `Your portfolio is live at <b>${esc(pubUrl())}</b>.`); } catch (e) { toast(e.message, true); }
  },
  republish: () => ACT.publish(),
  unpublish: async () => { if (!await ask('Unpublish portfolio?', 'Visitors will see a not-found page until you publish again.', 'Unpublish')) return; await api('POST', '/api/unpublish'); S.live = false; paint(); toast('Unpublished.'); },
  copy: async () => { try { await navigator.clipboard.writeText(location.origin + '/' + S.user.username); toast('URL copied.'); } catch { toast('Copy failed. Select the URL manually.', true); } },
  dtheme: async v => { S.p.theme = v; await save(true); paint(); },
  rmasset: async v => { setp(S.p, v, v === 'bg.img' ? '' : ''); if (v === 'bg.img') S.p.bg.type = 'none'; await save(true); paint(); toast('Removed.'); },
  theme: v => { S.p.theme = v; drawSide(); refresh(); },
  resetcolors: () => { delete S.p.colors[S.p.theme]; drawSide(); refresh(); },
  addsoc: () => { S.p.profile.socials.push({ type: 'GitHub', url: '' }); drawSide(); refresh(); },
  delsoc: i => { S.p.profile.socials.splice(i, 1); drawSide(); refresh(); },
  addsec: v => {
    const [t, title] = v.split(':'), s = { id: rid(), type: t, title: title || ({ projects: 'My Projects', skills: 'Skills', text: 'About this' }[t]) };
    if (t === 'skills') s.tags = ''; if (t === 'text') s.text = ''; if (t === 'projects' || t === 'list') s.items = [];
    S.p.sections.push(s); S.open = s.id; drawSide(); refresh();
  },
  secup: i => { const a = S.p.sections; [a[i - 1], a[i]] = [a[i], a[i - 1]]; drawSide(); refresh(); },
  secdn: i => { const a = S.p.sections; [a[i + 1], a[i]] = [a[i], a[i + 1]]; drawSide(); refresh(); },
  secdel: async i => { if (await ask('Delete section?', `"${esc(S.p.sections[i].title)}" will be removed from your portfolio.`, 'Delete')) { S.p.sections.splice(i, 1); drawSide(); refresh(); } },
  additem: i => { const s = S.p.sections[i]; s.items.push({ title: '', desc: '', link: '', img: '', sub: '', period: '' }); S.open = s.id; drawSide(); refresh(); },
  delitem: (i, j) => { S.p.sections[i].items.splice(j, 1); S.open = S.p.sections[i].id; drawSide(); refresh(); },
  bgpre: async i => { S.p.bg.img = BUILTIN_BG[i].svg; S.p.bg.type = 'image'; if (S.p.bg.auto) await adapt(true); drawSide(); refresh(); },
  adapt: () => adapt()
};
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  e.preventDefault(); e.stopPropagation();
  const [n, ...a] = b.dataset.act.split(':'); try { await ACT[n](...a.map(x => /^\d+$/.test(x) ? +x : x)); } catch (err) { toast(err.message, true); }
}, true);
document.addEventListener('toggle', e => { if (e.target.classList?.contains('sec') && e.target.open) S.open = e.target.dataset.id; }, true);
document.addEventListener('input', async e => {
  const t = e.target; if (!t.dataset.p) return;
  let v = t.type === 'checkbox' ? t.checked : t.dataset.n !== undefined ? +t.value : t.value;
  if (t.dataset.hex !== undefined || t.type === 'color') { if (!/^#[0-9a-f]{6}$/i.test(v)) { t.classList.add('bad'); return; } t.classList.remove('bad'); document.querySelectorAll(`[data-p="${t.dataset.p}"]`).forEach(o => { if (o !== t) o.value = v; }); }
  setp(S.p, t.dataset.p, v);
  if (t.dataset.n !== undefined) t.closest('label').querySelector('b').textContent = v;
  refresh();
  if (t.dataset.p === 'bg.type' || t.dataset.p === 'music.builtin' || t.dataset.p === 'music.src') { if (t.dataset.p === 'music.src' && v && !/^https:\/\//.test(v)) { t.classList.add('bad'); } else t.classList.remove('bad'); if (t.tagName === 'SELECT') drawSide(); }
});
document.addEventListener('change', e => { if (e.target.dataset.up) upload(e.target); if (e.target.dataset.p === 'bg.type') drawSide(); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'auth') {
    S.busy = true; const tab = S.authTab; paint();
    try { const r = await api('POST', tab === 'register' ? '/api/register' : '/api/login', d); load(r); S.screen = 'dash'; if (tab === 'register') await save(true); S.busy = false; paint(); }
    catch (err) { S.busy = false; paint(); $('#autherr').textContent = err.message; }
  }
  if (f.dataset.form === 'pw') { try { await api('POST', '/api/password', d); f.reset(); toast('Password updated.'); } catch (err) { toast(err.message, true); } }
});
addEventListener('beforeunload', e => { if (S.user && dirty()) { e.preventDefault(); e.returnValue = ''; } });
(async () => { try { load(await api('GET', '/api/me')); } catch { } paint(); })();
