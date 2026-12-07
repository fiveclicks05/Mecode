/* Shared by the editor preview and the public page. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isUrl = u => /^(https?:\/\/|mailto:|\/uploads\/)/i.test(u || '');
const safe = u => isUrl(u) ? esc(u) : '#';
const hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '#000000';
const imgOk = u => /^(\/uploads\/|https:\/\/|data:image\/)/.test(u || '');

const THEMES = {
  minimal: { name: 'Minimal Developer', cls: 't-min', r: '10px', c: { primary: '#111827', secondary: '#6b7280', accent: '#2563eb', bg: '#fafafa', text: '#374151', heading: '#111827', card: '#ffffff', border: '#e5e7eb', button: '#111827' } },
  dark: { name: 'Modern Dark', cls: 't-dark', r: '16px', c: { primary: '#8b5cf6', secondary: '#a1a1aa', accent: '#22d3ee', bg: '#09090b', text: '#d4d4d8', heading: '#fafafa', card: '#18181b', border: '#27272a', button: '#8b5cf6' } },
  glass: { name: 'Glassmorphism', cls: 't-glass', r: '22px', c: { primary: '#a78bfa', secondary: '#c4b5fd', accent: '#f0abfc', bg: '#1e1b4b', text: '#e0e7ff', heading: '#ffffff', card: '#4c4690', border: '#a5b4fc', button: '#7c3aed' } },
  cyber: { name: 'Cyberpunk', cls: 't-cyber', r: '2px', font: "'Share Tech Mono',ui-monospace,monospace", c: { primary: '#00f0ff', secondary: '#c084fc', accent: '#fde047', bg: '#0a0014', text: '#e9d5ff', heading: '#ff2bd6', card: '#1a0b2e', border: '#ff2bd6', button: '#00f0ff' } },
  terminal: { name: 'Terminal / Hacker', cls: 't-term', r: '0', font: "ui-monospace,'Cascadia Code',Menlo,monospace", c: { primary: '#33ff33', secondary: '#1faa1f', accent: '#b6ff00', bg: '#000000', text: '#2fd62f', heading: '#33ff33', card: '#041004', border: '#1f7a1f', button: '#33ff33' } },
  light: { name: 'Clean Light', cls: 't-light', r: '14px', c: { primary: '#0f766e', secondary: '#64748b', accent: '#0ea5e9', bg: '#f1f5f9', text: '#334155', heading: '#0f172a', card: '#ffffff', border: '#cbd5e1', button: '#0f766e' } },
  gradient: { name: 'Gradient', cls: 't-grad', r: '20px', c: { primary: '#fb7185', secondary: '#fda4af', accent: '#fbbf24', bg: '#1f1147', text: '#f5d0fe', heading: '#ffffff', card: '#3b1a6e', border: '#7e3fb8', button: '#ec4899' } },
  creative: { name: 'Creative Developer', cls: 't-crea', r: '6px', font: "'Trebuchet MS',system-ui,sans-serif", c: { primary: '#111111', secondary: '#444444', accent: '#ff3d71', bg: '#ffe44d', text: '#1a1a1a', heading: '#111111', card: '#ffffff', border: '#111111', button: '#ff3d71' } }
};
const SOCIALS = ['GitHub', 'Discord', 'LinkedIn', 'X / Twitter', 'YouTube', 'Website', 'Other'];
const cols = p => Object.assign({}, THEMES[p.theme].c, (p.colors || {})[p.theme]);
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };

function bgHtml(b) {
  let css = '';
  if (b.type === 'color') css = `background:${hex(b.color)}`;
  else if (b.type === 'gradient') css = `background:linear-gradient(${+b.angle || 0}deg,${hex(b.c1)},${hex(b.c2)})`;
  else if (b.type === 'image' && imgOk(b.img)) css = `background:url("${esc(b.img)}") ${esc(b.pos)} / ${esc(b.size)} no-repeat`;
  else return '';
  const f = `filter:brightness(${+b.brightness || 100}%) blur(${+b.blur || 0}px);transform:scale(1.06)`;
  return `<div class="pf-bg" style="${css};${f}"></div><div class="pf-ov" style="background:rgba(0,0,0,${(+b.overlay || 0) / 100})"></div>`;
}

const SECTION = {
  projects: s => {
    const rows = (s.items || []).map((it, i) => `<article class="pf-card row${i > 2 ? ' extra' : ''}">
      <div class="thumb">${imgOk(it.img) ? `<img src="${esc(it.img)}" alt="" loading="lazy">` : ''}</div>
      <div class="rb"><h3>${esc(it.title)}</h3><p>${esc(it.desc)}</p></div>
      ${isUrl(it.link) ? `<a class="pf-btn sm" href="${safe(it.link)}" target="_blank" rel="noopener noreferrer">Link</a>` : ''}</article>`).join('');
    return rows + ((s.items || []).length > 3 ? `<button class="pf-btn more" data-more>More</button>` : '');
  },
  list: s => (s.items || []).map(it => `<article class="pf-card tl"><div class="rb"><h3>${esc(it.title)}</h3><div class="sub">${esc(it.sub)}${it.period ? ' · ' + esc(it.period) : ''}</div><p>${esc(it.desc)}</p></div></article>`).join(''),
  skills: s => `<div class="tags">${String(s.tags || '').split(',').map(t => t.trim()).filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>`,
  text: s => `<div class="pf-card"><p class="body">${esc(s.text)}</p></div>`
};

function renderPortfolio(p) {
  const c = cols(p), T = THEMES[p.theme], pr = p.profile;
  const v = Object.entries(c).map(([k, x]) => `--${k}:${hex(x)}`).join(';') + `;--bt:${lum(hex(c.button)) > .45 ? '#000' : '#fff'};--r:${T.r}` + (T.font ? `;--font:${T.font}` : '');
  const soc = (pr.socials || []).filter(s => s.url).map(s => isUrl(s.url)
    ? `<a class="soc" href="${safe(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.type)}</a>` : `<span class="soc">${esc(s.type)}: ${esc(s.url)}</span>`).join('');
  const contact = [pr.email && `<a href="mailto:${esc(pr.email)}">${esc(pr.email)}</a>`, pr.phone && `<span>${esc(pr.phone)}</span>`, pr.location && `<span>${esc(pr.location)}</span>`].filter(Boolean).join('');
  return `<div class="pf ${T.cls} h-${esc(p.hover)}" style="${v}">${bgHtml(p.bg)}
  <div class="pf-in"><aside class="pf-side pf-card">
    <div class="who">${imgOk(pr.avatar) ? `<img class="av" src="${esc(pr.avatar)}" alt="">` : '<div class="av"></div>'}<div><h1>${esc(pr.name)}</h1><div class="sub">${esc(pr.title)}</div></div></div>
    <h2 class="about-h">About Me</h2><p class="body">${esc(pr.about)}</p>
    ${soc ? `<div class="socs">${soc}</div>` : ''}${contact ? `<div class="contact">${contact}</div>` : ''}
  </aside><main class="pf-main">${(p.sections || []).map(s => `<section class="pf-sec"><h2>${esc(s.title)}</h2>${(SECTION[s.type] || (() => ''))(s)}</section>`).join('')}</main></div></div>`;
}

document.addEventListener('click', e => {
  const m = e.target.closest('[data-more]'); if (!m) return;
  const s = m.closest('.pf-sec'); s.classList.toggle('open'); m.textContent = s.classList.contains('open') ? 'Less' : 'More';
});

/* ---- Music (public page only) ---- */
function makePlayer(m) {
  const vol = () => (+m.volume || 0) / 100;
  if (m.src && /^(\/uploads\/|https:\/\/)/.test(m.src)) {
    const a = new Audio(m.src); a.loop = true; a.volume = vol();
    return { play: () => a.play(), pause: () => a.pause(), vol: x => a.volume = x, mute: x => a.muted = x, get playing() { return !a.paused; } };
  }
  const CH = { calm: [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]], neon: [[110, 138, 165], [130, 164, 196], [147, 185, 220], [123, 155, 185]] }[m.builtin];
  if (!CH) return null;
  let A, g, iv, i = 0, on = false;
  const tick = () => CH[i++ % 4].forEach(f => {
    const o = A.createOscillator(), e = A.createGain(), t = A.currentTime;
    o.type = m.builtin === 'neon' ? 'sawtooth' : 'sine'; o.frequency.value = f; o.connect(e); e.connect(g);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.1, t + 1); e.gain.linearRampToValueAtTime(0, t + 3.8); o.start(t); o.stop(t + 4);
  });
  return {
    play: async () => { if (!A) { A = new AudioContext(); g = A.createGain(); g.gain.value = vol(); g.connect(A.destination); } await A.resume(); if (!on) { tick(); iv = setInterval(tick, 3500); on = true; } },
    pause: () => { clearInterval(iv); on = false; A && A.suspend(); },
    vol: x => g && (g.gain.value = x), mute: x => g && (g.gain.value = x ? 0 : vol()), get playing() { return on; }
  };
}
function initMusic(p) {
  const m = p.music || {}, pl = makePlayer(m); if (!pl) return;
  const bar = document.createElement('div'); bar.className = 'player' + (m.hidden ? ' hide' : '');
  bar.innerHTML = `<button data-a="play" aria-label="Play or pause">▶</button><button data-a="mute" aria-label="Mute">🔊</button><input type="range" min="0" max="100" value="${+m.volume || 50}" aria-label="Volume">`;
  document.body.append(bar);
  const play = bar.querySelector('[data-a=play]'); let muted = false;
  const sync = () => play.textContent = pl.playing ? '❚❚' : '▶';
  const start = async () => { try { await pl.play(); } catch { } sync(); };
  play.onclick = async () => { if (pl.playing) { pl.pause(); sync(); } else await start(); };
  bar.querySelector('[data-a=mute]').onclick = e => { muted = !muted; pl.mute(muted); e.target.textContent = muted ? '🔇' : '🔊'; };
  bar.querySelector('input').oninput = e => pl.vol(e.target.value / 100);
  if (m.autoplay) { start(); if (!pl.playing) addEventListener('pointerdown', function f(e) { if (bar.contains(e.target)) return; removeEventListener('pointerdown', f); start(); }); }
}
