// MeCode server — zero dependencies. Needs Node 22.5+ (uses built-in node:sqlite).
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA = process.env.DATA_DIR || __dirname;   // set DATA_DIR to a persistent disk path in production
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'mecode.db'));
db.exec(`PRAGMA journal_mode = WAL;
create table if not exists users(id integer primary key, username text unique not null, email text unique not null, hash text not null);
create table if not exists sessions(sid text primary key, uid integer not null);
create table if not exists portfolios(uid integer primary key, draft text, published text, live integer default 0);`);

const PUB = path.join(__dirname, 'public'), UP = path.join(DATA, 'uploads');
fs.mkdirSync(UP, { recursive: true });
const RESERVED = new Set(['api', 'uploads', 'js', 'css', 'app', 'login', 'admin', 'static', 'assets', 'index', 'view']);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav' };

const hashPw = pw => { const s = crypto.randomBytes(16).toString('hex'); return s + ':' + crypto.scryptSync(pw, s, 64).toString('hex'); };
const checkPw = (pw, h) => { const [s, k] = h.split(':'), a = Buffer.from(k, 'hex'), b = crypto.scryptSync(pw, s, 64); return a.length === b.length && crypto.timingSafeEqual(a, b); };

const send = (s, code, body, headers = {}) => { s.writeHead(code, { 'Content-Type': 'application/json', ...headers }); s.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
const fail = (s, code, error) => send(s, code, { error });
const readBody = (q, limit) => new Promise((ok, no) => {
  const c = []; let n = 0;
  q.on('data', d => { n += d.length; if (n > limit) { no(Object.assign(new Error('File is too large.'), { status: 413 })); q.destroy(); } else c.push(d); });
  q.on('end', () => ok(Buffer.concat(c))); q.on('error', no);
});
const readJson = async q => { try { return JSON.parse((await readBody(q, 2e6)).toString() || '{}'); } catch (e) { if (e.status) throw e; throw Object.assign(new Error('Invalid request.'), { status: 400 }); } };

const sidOf = q => (/(?:^|; )sid=([^;]+)/.exec(q.headers.cookie || '') || [])[1];
const userOf = q => db.prepare('select u.* from sessions s join users u on u.id=s.uid where s.sid=?').get(sidOf(q));
const startSession = (q, uid) => {
  const sid = crypto.randomBytes(24).toString('hex');
  db.prepare('insert into sessions values(?,?)').run(sid, uid);
  return `sid=${sid}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000` + (q.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '');
};
const me = u => {
  const p = db.prepare('select * from portfolios where uid=?').get(u.id) || {};
  return { user: { username: u.username, email: u.email }, draft: p.draft ? JSON.parse(p.draft) : null, live: !!p.live, hasPublished: !!p.published };
};

const routes = {
  'POST /api/register': async (q, s) => {
    const { username = '', email = '', password = '' } = await readJson(q), un = String(username).toLowerCase(), em = String(email).toLowerCase();
    if (!/^[a-z0-9_-]{3,24}$/.test(un)) return fail(s, 400, 'Username: 3-24 characters, letters, numbers, - or _.');
    if (RESERVED.has(un)) return fail(s, 400, 'That username is reserved.');
    if (!/^\S+@\S+\.\S+$/.test(em)) return fail(s, 400, 'Enter a valid email.');
    if (String(password).length < 8) return fail(s, 400, 'Password needs at least 8 characters.');
    if (db.prepare('select 1 from users where username=? or email=?').get(un, em)) return fail(s, 409, 'Username or email is already taken.');
    const id = Number(db.prepare('insert into users(username,email,hash) values(?,?,?)').run(un, em, hashPw(String(password))).lastInsertRowid);
    send(s, 200, me({ id, username: un, email: em }), { 'Set-Cookie': startSession(q, id) });
  },
  'POST /api/login': async (q, s) => {
    const { login = '', password = '' } = await readJson(q), l = String(login).toLowerCase();
    const u = db.prepare('select * from users where username=? or email=?').get(l, l);
    if (!u || !checkPw(String(password), u.hash)) return fail(s, 401, 'Wrong username or password.');
    send(s, 200, me(u), { 'Set-Cookie': startSession(q, u.id) });
  },
  'POST /api/logout': async (q, s) => { db.prepare('delete from sessions where sid=?').run(sidOf(q) || ''); send(s, 200, { ok: 1 }); },
  'GET /api/me': async (q, s, u) => send(s, 200, me(u)),
  'POST /api/password': async (q, s, u) => {
    const { current = '', next = '' } = await readJson(q);
    if (!checkPw(String(current), u.hash)) return fail(s, 400, 'Current password is wrong.');
    if (String(next).length < 8) return fail(s, 400, 'New password needs at least 8 characters.');
    db.prepare('update users set hash=? where id=?').run(hashPw(String(next)), u.id); send(s, 200, { ok: 1 });
  },
  'PUT /api/portfolio': async (q, s, u) => {
    const { draft } = await readJson(q);
    if (!draft || typeof draft !== 'object') return fail(s, 400, 'Invalid portfolio.');
    db.prepare('insert into portfolios(uid,draft) values(?,?) on conflict(uid) do update set draft=excluded.draft').run(u.id, JSON.stringify(draft));
    send(s, 200, { ok: 1 });
  },
  'POST /api/publish': async (q, s, u) => {
    const p = db.prepare('select draft from portfolios where uid=?').get(u.id);
    if (!p || !p.draft) return fail(s, 400, 'Save your portfolio first.');
    db.prepare('update portfolios set published=draft, live=1 where uid=?').run(u.id); send(s, 200, { ok: 1 });
  },
  'POST /api/unpublish': async (q, s, u) => { db.prepare('update portfolios set live=0 where uid=?').run(u.id); send(s, 200, { ok: 1 }); },
  'POST /api/upload': async (q, s, u) => {
    const ext = TYPES[(q.headers['content-type'] || '').split(';')[0]];
    if (!ext) return fail(s, 400, 'Unsupported file type.');
    const body = await readBody(q, 10e6);
    if (!body.length) return fail(s, 400, 'Empty file.');
    const name = crypto.randomBytes(12).toString('hex') + '.' + ext;
    fs.writeFileSync(path.join(UP, name), body); send(s, 200, { url: '/uploads/' + name });
  }
};
const PUBLIC_ROUTES = new Set(['POST /api/register', 'POST /api/login', 'POST /api/logout']);

function serveFile(s, file, cache) {
  fs.readFile(file, (e, d) => {
    if (e) return send(s, 404, 'Not found.', { 'Content-Type': 'text/plain' });
    s.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', ...(cache ? { 'Cache-Control': 'public, max-age=604800' } : {}) }); s.end(d);
  });
}
const inside = (root, rel) => { const f = path.join(root, rel); return f.startsWith(root + path.sep) ? f : null; };

http.createServer(async (q, s) => {
  try {
    const url = new URL(q.url, 'http://x'), p = decodeURIComponent(url.pathname), key = q.method + ' ' + p;
    if (p.startsWith('/api/')) {
      const pub = /^\/api\/public\/([^/]+)$/.exec(p);
      if (q.method === 'GET' && pub) {
        const r = db.prepare('select u.username, p.published from users u join portfolios p on p.uid=u.id where u.username=? and p.live=1').get(pub[1].toLowerCase());
        return r ? send(s, 200, { username: r.username, portfolio: JSON.parse(r.published) }) : fail(s, 404, 'Portfolio not found.');
      }
      const h = routes[key]; if (!h) return fail(s, 404, 'Not found.');
      let u = null;
      if (!PUBLIC_ROUTES.has(key)) { u = userOf(q); if (!u) return fail(s, 401, 'Please sign in.'); }
      return await h(q, s, u);
    }
    if (q.method !== 'GET' && q.method !== 'HEAD') return fail(s, 405, 'Method not allowed.');
    if (p.startsWith('/uploads/')) { const f = inside(UP, p.slice(9)); return f ? serveFile(s, f, true) : fail(s, 404, 'Not found.'); }
    if (p === '/') return serveFile(s, path.join(PUB, 'index.html'));
    const f = inside(PUB, p.slice(1));
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return serveFile(s, f);
    const name = p.slice(1).toLowerCase();
    if (/^[a-z0-9_-]{3,24}$/.test(name) && db.prepare('select 1 from users where username=?').get(name)) return serveFile(s, path.join(PUB, 'view.html'));
    send(s, 404, 'Portfolio not found.', { 'Content-Type': 'text/plain' });
  } catch (e) {
    if (!s.headersSent) fail(s, e.status || 500, e.status ? e.message : 'Something went wrong.'); else s.end();
    if (!e.status) console.error(e);
  }
}).listen(process.env.PORT || 3000, () => console.log('MeCode running on http://localhost:' + (process.env.PORT || 3000)));
