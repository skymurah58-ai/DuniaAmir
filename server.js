/**
 * AMIRVERSE — server
 * Express + node:sqlite + multer + session auth (real login, no fake).
 * Run: npm install && npm start  -> http://localhost:3000
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must be configured with at least 32 characters.');
}
if (!ADMIN_USERNAME || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error('ADMIN_USERNAME and an ADMIN_PASSWORD of at least 12 characters must be configured.');
}

const ROOT = __dirname;
const RUNTIME_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'amirverse') : ROOT;
const DATA_DIR = path.join(RUNTIME_DIR, 'data');
const UPLOAD_DIR = path.join(RUNTIME_DIR, 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'amirverse.sqlite'));

// ---------- schema ----------
db.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS profile(
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT, tagline TEXT, identity TEXT, institution TEXT, period TEXT,
  email TEXT, bio TEXT, photo_url TEXT
);
CREATE TABLE IF NOT EXISTS education(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  school TEXT NOT NULL, period TEXT, sort_order INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS org_experience(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, org TEXT, period TEXT, description TEXT, sort_order INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS professional(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company TEXT NOT NULL, unit TEXT, period TEXT, sort_order INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS project(
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT, role TEXT, field TEXT, output TEXT, status TEXT, description TEXT
);
CREATE TABLE IF NOT EXISTS albums(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, description TEXT, created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS photos(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER REFERENCES albums(id) ON DELETE CASCADE,
  url TEXT NOT NULL, caption TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS social(
  id INTEGER PRIMARY KEY CHECK (id = 1),
  instagram TEXT, linkedin TEXT, email TEXT
);
`);

// ---------- seed (only if empty) ----------
function count(table) {
  return db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get().c;
}
if (count('profile') === 0) {
  db.prepare(`INSERT INTO profile (id,name,tagline,identity,institution,period,email,bio,photo_url)
    VALUES (1,?,?,?,?,?,?,?,?)`).run(
    'Amir Rabbani Awwab',
    'AMIRVERSE — Admin, Komunikasi & Organisasi',
    'Mahasiswa D3 Administrasi Bisnis',
    'Politeknik Negeri Padang',
    '2024–2027',
    'amirrabaniawwabbb@gmail.com',
    `Amir Rabbani Awwab merupakan mahasiswa Program Studi D3 Administrasi Bisnis di Politeknik Negeri Padang. Ia memiliki ketertarikan pada bidang administrasi bisnis, komunikasi organisasi, kepemimpinan, serta pengelolaan sumber daya manusia.\n\nSepanjang perjalanan akademik dan organisasinya, Amir memperoleh pengalaman dalam mengoordinasikan tim, membangun komunikasi, dan mendukung pelaksanaan kegiatan organisasi. Ia pernah dipercaya menjadi Ketua OSIS SMAIT ABI Center dan melanjutkan kontribusinya dalam organisasi kemahasiswaan melalui Himpunan Mahasiswa Jurusan Administrasi Niaga serta IMABI Wilayah 1.\n\nSelain aktivitas akademik dan organisasi, Amir juga memiliki pengalaman magang di PT Semen Padang serta pernah mendirikan dan mengelola Skena Digital, sebuah proyek usaha di bidang layanan digital.\n\nIa terus mengembangkan kemampuan administrasi, komunikasi, koordinasi, dan pengelolaan pekerjaan sebagai bagian dari perjalanan profesionalnya.`,
    ''
  );
}
if (count('education') === 0) {
  const rows = [
    ['SDIT Alam Ar-Royyan', '2012–2018', 1],
    ["MTs Mu'allimin Pakan Sinayan", '2018–2021', 2],
    ['SMAIT ABI Center', '2021–2024', 3],
    ['Politeknik Negeri Padang, D3 Administrasi Bisnis', '2024–2027', 4],
  ];
  const st = db.prepare('INSERT INTO education (school,period,sort_order) VALUES (?,?,?)');
  rows.forEach(r => st.run(...r));
}
if (count('org_experience') === 0) {
  const rows = [
    ['Ketua OSIS', 'SMAIT ABI Center', '2022–2023', '', 1],
    ['Anggota Departemen Humas', 'HMJ Administrasi Niaga', '2024–2025', 'Berperan sebagai jembatan komunikasi himpunan.', 2],
    ['Kepala Departemen Humas', 'HMJ Administrasi Niaga', '2025–2026', 'Mengoordinasikan anggota departemen Humas.', 3],
    ['Staf Public Relations', 'IMABI Wilayah 1', '2025–2026', '', 4],
  ];
  const st = db.prepare('INSERT INTO org_experience (title,org,period,description,sort_order) VALUES (?,?,?,?,?)');
  rows.forEach(r => st.run(...r));
}
if (count('professional') === 0) {
  db.prepare('INSERT INTO professional (company,unit,period,sort_order) VALUES (?,?,?,?)')
    .run('PT Semen Padang', 'Unit Learning & People Development', 'September–Desember 2026', 1);
}
if (count('project') === 0) {
  db.prepare(`INSERT INTO project (id,name,role,field,output,status,description) VALUES (1,?,?,?,?,?,?)`).run(
    'Skena Digital', 'Pendiri dan pengelola', 'Layanan digital', 'Video promosi', 'Berhenti beroperasi', ''
  );
}
if (count('social') === 0) {
  db.prepare('INSERT INTO social (id,instagram,linkedin,email) VALUES (1,?,?,?)').run(
    '@amir.rabbaniawwab', 'https://www.linkedin.com/in/amir-rabbani-18bb53388/', 'amirrabaniawwabbb@gmail.com'
  );
}
if (count('users') === 0) {
  const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);
  db.prepare('INSERT INTO users (username,password_hash) VALUES (?,?)').run(ADMIN_USERNAME, hash);
  console.log('[auth] Admin account created from environment configuration.');
}

// ---------- app ----------
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 12 }
}));

const requireAuth = (req, res, next) => {
  if (req.session && req.session.user) return next();
  return res.status(401).json({ error: 'Unauthorized' });
};

// uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif|bmp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Hanya file gambar yang diizinkan (jpg/png/webp/gif).'));
  }
});

app.use('/uploads', express.static(UPLOAD_DIR));
app.use(express.static(path.join(ROOT, 'public')));
app.get('/admin', (req, res) => res.sendFile(path.join(ROOT, 'public', 'admin.html')));

// ---------- auth ----------
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username & password wajib.' });
  const u = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!u || !bcrypt.compareSync(password, u.password_hash))
    return res.status(401).json({ error: 'Username atau password salah.' });
  req.session.user = { id: u.id, username: u.username };
  res.json({ ok: true, username: u.username });
});
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});
app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.session.user || null });
});
app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6)
    return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
  if (!bcrypt.compareSync(oldPassword || '', u.password_hash))
    return res.status(401).json({ error: 'Password lama salah.' });
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(bcrypt.hashSync(newPassword, 10), u.id);
  res.json({ ok: true });
});

// ---------- public reads ----------
app.get('/api/profile', (req, res) => res.json(db.prepare('SELECT * FROM profile WHERE id=1').get()));
app.get('/api/education', (req, res) => res.json(db.prepare('SELECT * FROM education ORDER BY sort_order,id').all()));
app.get('/api/org', (req, res) => res.json(db.prepare('SELECT * FROM org_experience ORDER BY sort_order,id').all()));
app.get('/api/professional', (req, res) => res.json(db.prepare('SELECT * FROM professional ORDER BY sort_order,id').all()));
app.get('/api/project', (req, res) => res.json(db.prepare('SELECT * FROM project WHERE id=1').get()));
app.get('/api/social', (req, res) => res.json(db.prepare('SELECT * FROM social WHERE id=1').get()));
app.get('/api/albums', (req, res) => {
  const albums = db.prepare('SELECT * FROM albums ORDER BY id DESC').all();
  const out = albums.map(a => ({
    ...a,
    photos: db.prepare('SELECT * FROM photos WHERE album_id=? ORDER BY id DESC').all(a.id)
  }));
  res.json(out);
});
app.get('/api/skills', (req, res) => res.json([
  'Microsoft Word', 'Microsoft Excel', 'Microsoft Access', 'Microsoft PowerPoint'
]));

// ---------- admin writes ----------
app.put('/api/profile', requireAuth, (req, res) => {
  const { name, tagline, identity, institution, period, email, bio, photo_url } = req.body || {};
  db.prepare(`UPDATE profile SET name=?,tagline=?,identity=?,institution=?,period=?,email=?,bio=?,photo_url=? WHERE id=1`)
    .run(name||'', tagline||'', identity||'', institution||'', period||'', email||'', bio||'', photo_url||'');
  res.json({ ok: true });
});
app.put('/api/social', requireAuth, (req, res) => {
  const { instagram, linkedin, email } = req.body || {};
  db.prepare('UPDATE social SET instagram=?,linkedin=?,email=? WHERE id=1').run(instagram||'', linkedin||'', email||'');
  res.json({ ok: true });
});
app.put('/api/project', requireAuth, (req, res) => {
  const { name, role, field, output, status, description } = req.body || {};
  db.prepare('UPDATE project SET name=?,role=?,field=?,output=?,status=?,description=? WHERE id=1')
    .run(name||'', role||'', field||'', output||'', status||'', description||'');
  res.json({ ok: true });
});

const crud = (table, fields) => {
  app.post(`/api/${table}`, requireAuth, (req, res) => {
    const vals = fields.map(f => (req.body || {})[f] ?? '');
    const st = db.prepare(`INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})`);
    const r = st.run(...vals);
    res.json({ ok: true, id: Number(r.lastInsertRowid) });
  });
  app.put(`/api/${table}/:id`, requireAuth, (req, res) => {
    const vals = fields.map(f => (req.body || {})[f] ?? '');
    db.prepare(`UPDATE ${table} SET ${fields.map(f=>`${f}=?`).join(',')} WHERE id=?`).run(...vals, req.params.id);
    res.json({ ok: true });
  });
  app.delete(`/api/${table}/:id`, requireAuth, (req, res) => {
    if (table === 'albums') db.prepare('DELETE FROM photos WHERE album_id=?').run(req.params.id);
    db.prepare(`DELETE FROM ${table} WHERE id=?`).run(req.params.id);
    res.json({ ok: true });
  });
};
crud('education', ['school', 'period', 'sort_order']);
crud('org_experience', ['title', 'org', 'period', 'description', 'sort_order']);
crud('professional', ['company', 'unit', 'period', 'sort_order']);
crud('albums', ['title', 'description']);

app.post('/api/photos', requireAuth, (req, res) => {
  const { album_id, url, caption } = req.body || {};
  if (!album_id || !url) return res.status(400).json({ error: 'album_id & url wajib.' });
  const r = db.prepare('INSERT INTO photos (album_id,url,caption) VALUES (?,?,?)').run(album_id, url, caption || '');
  res.json({ ok: true, id: Number(r.lastInsertRowid) });
});
app.put('/api/photos/:id', requireAuth, (req, res) => {
  const { caption, album_id } = req.body || {};
  const cur = db.prepare('SELECT * FROM photos WHERE id=?').get(req.params.id);
  if (!cur) return res.status(404).json({ error: 'Foto tidak ada.' });
  db.prepare('UPDATE photos SET caption=?, album_id=? WHERE id=?')
    .run(caption ?? cur.caption, album_id ?? cur.album_id, req.params.id);
  res.json({ ok: true });
});
app.delete('/api/photos/:id', requireAuth, (req, res) => {
  const cur = db.prepare('SELECT * FROM photos WHERE id=?').get(req.params.id);
  if (cur && cur.url && cur.url.startsWith('/uploads/')) {
    const f = path.join(UPLOAD_DIR, path.basename(cur.url));
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  db.prepare('DELETE FROM photos WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/upload', requireAuth, upload.single('image'), (req, res) => {
  res.json({ ok: true, url: '/uploads/' + req.file.filename });
});
app.use((err, req, res, next) => {
  if (err) return res.status(400).json({ error: err.message });
  next();
});

app.listen(PORT, () => console.log(`AMIRVERSE jalan di http://localhost:${PORT}  | admin: http://localhost:${PORT}/admin`));
