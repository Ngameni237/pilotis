import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RuleError } from './errors.js';
import { openDb } from './db.js';
import { createKernel } from './kernel.js';
import { MODULES, ROLES, ROLE_LABELS } from '../modules/index.js';
import { verifyPassword, checkPassword, newToken } from './security.js';
import { seedDemo } from './demo.js';
import { scheduleBackups, backupNow, pruneBackups } from './backup.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(ROOT, 'public');
const VERSION = '4.1.0';
const MAX_BODY = 400 * 1024;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 10;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 400;
const LOGO_MAX_BYTES = 200 * 1024;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export function log(level, msg, extra = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, msg, ...extra });
  (level === 'error' ? console.error : console.log)(line);
}

function send(res, status, payload, extra = {}) {
  const headers = { ...HEADERS, 'Cache-Control': 'no-store', ...extra };
  if (process.env.HTTPS === '1') headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  if (payload === undefined) {
    res.writeHead(status, headers);
    return res.end();
  }
  res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' });
  return res.end(JSON.stringify(payload));
}

function sendBinary(res, status, buffer, headers) {
  res.writeHead(status, { ...HEADERS, ...headers });
  return res.end(buffer);
}

function readJson(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new RuleError('Requête trop volumineuse.', 413));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      let body;
      try {
        body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
      } catch {
        return reject(new RuleError('JSON invalide.', 400));
      }
      if (typeof body !== 'object' || body === null || Array.isArray(body)) return reject(new RuleError('Corps de requête invalide.', 400));
      return resolve(body);
    });
    req.on('error', reject);
  });
}

function windowLimiter(max, windowMs) {
  const hits = new Map();
  return {
    allow(key) {
      const now = Date.now();
      const e = hits.get(key);
      if (!e || now - e.since > windowMs) {
        hits.set(key, { count: 1, since: now });
        return true;
      }
      e.count += 1;
      return e.count <= max;
    },
    reset: (key) => hits.delete(key),
  };
}

const clientIp = (req) => {
  if (process.env.TRUST_PROXY === '1') {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress || 'inconnu';
};

/* Logo : seuls PNG, JPEG et WebP sont acceptés, et leur signature (octets initiaux) doit correspondre.
   Le SVG est refusé : il peut contenir du script. */
function sniffImage(buffer) {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('latin1') === 'RIFF' && buffer.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

const BACKUP_NAME = /^pilotis-[\w.-]+\.db$/;

export async function createApp({ dbFile, mode = 'demo', backupDir, backupKeep = 14, backupEveryHours = 24 }) {
  const db = openDb(dbFile);
  const kernel = createKernel({ db, modules: MODULES, roles: ROLES });
  const loginLimit = windowLimiter(LOGIN_MAX, LOGIN_WINDOW_MS);
  const rateLimit = windowLimiter(RATE_MAX, RATE_WINDOW_MS);
  const startedAt = Date.now();

  const isConfigured = () => kernel.repo.list('users').length > 0;
  if (mode === 'demo' && !isConfigured()) {
    seedDemo(kernel);
    log('info', 'Données de démonstration créées');
  }

  let backups = null;
  if (backupDir) {
    backups = scheduleBackups(db, { dir: backupDir, keep: backupKeep, everyHours: backupEveryHours, log });
    backups.runNow();
  }

  /* ----- sessions ----- */
  const newSession = (login) => {
    const ttl = kernel.readSettings().security.sessionHours * 3600 * 1000;
    const token = newToken();
    db.prepare('INSERT INTO sessions (token, login, expires_at) VALUES (?, ?, ?)').run(token, login, Date.now() + ttl);
    return token;
  };
  const bearer = (req) => (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  function userFromRequest(req) {
    const token = bearer(req);
    if (!token) return null;
    db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
    const row = db.prepare('SELECT login FROM sessions WHERE token = ?').get(token);
    if (!row) return null;
    const user = kernel.findUser(row.login);
    return user && user.active !== false ? user : null;
  }
  const maintenance = () => kernel.readSettings().maintenance;
  const revokeSessionsOf = (login) => db.prepare('DELETE FROM sessions WHERE login = ?').run(login);

  /* ----- routes ----- */
  async function handleApi(req, res, url) {
    const { method } = req;
    const sub = url.pathname.slice('/api'.length);
    const parts = sub.split('/').filter(Boolean);

    /* Publiques */
    if (method === 'GET' && sub === '/health') {
      return send(res, 200, { ok: true, configured: isConfigured(), mode, version: VERSION, name: kernel.readSettings().appName });
    }
    if (method === 'GET' && sub === '/branding') {
      const st = kernel.readSettings();
      return send(res, 200, {
        appName: st.appName, companyName: st.companyName, primaryColor: st.primaryColor, accentColor: st.accentColor,
        hasLogo: st.hasLogo, maintenance: st.maintenance.enabled ? st.maintenance : null,
      }, { 'Cache-Control': 'no-cache' });
    }
    if (method === 'GET' && sub === '/branding/logo') {
      const logo = kernel.logo.get();
      if (!logo) return send(res, 404, { error: 'Aucun logo.' });
      return sendBinary(res, 200, Buffer.from(logo.data, 'base64'), { 'Content-Type': logo.mime, 'Cache-Control': 'public, max-age=300' });
    }
    if (method === 'POST' && sub === '/setup') {
      if (isConfigured()) throw new RuleError('Application déjà configurée.', 409);
      const body = await readJson(req);
      const company = body.company || {};
      const admin = body.admin || {};
      checkPassword(admin.password);
      kernel.writeSettings({
        companyName: String(company.companyName || 'Mon entreprise').slice(0, 80),
        legalName: String(company.legalName || '').slice(0, 120),
        currency: String(company.currency || 'FCFA').slice(0, 10),
      });
      kernel.runSystem((ctx) => ctx.insert('users', { login: admin.login, name: admin.name, role: 'admin', password: admin.password }));
      return send(res, 201, { ok: true, token: newSession(admin.login) });
    }
    if (method === 'POST' && sub === '/login') {
      const ip = clientIp(req);
      if (!loginLimit.allow(ip)) throw new RuleError('Trop de tentatives. Réessayez dans 15 minutes.', 429);
      const body = await readJson(req);
      const user = kernel.findUser(body.login);
      if (!user || !verifyPassword(body.password, user.passwordHash)) throw new RuleError('Identifiant ou mot de passe incorrect.', 401);
      if (user.active === false) throw new RuleError('Ce compte est désactivé. Contactez l’administrateur.', 403);
      const m = maintenance();
      if (m.enabled && user.role !== 'admin') throw new RuleError(m.message, 503);
      loginLimit.reset(ip);
      kernel.audit(user.login, 'connexion', null, null, '');
      return send(res, 200, { ok: true, token: newSession(user.login) });
    }
    if (method === 'POST' && sub === '/logout') {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(bearer(req));
      return send(res, 204);
    }
    /* Authentifiées */
    const user = userFromRequest(req);
    if (!user) throw new RuleError('Session expirée : reconnectez-vous.', 401);
    const m = maintenance();
    if (m.enabled && user.role !== 'admin') throw new RuleError(m.message, 503);
    const api = kernel.as(user);
    const body = method === 'GET' || method === 'DELETE' ? {} : await readJson(req, method === 'PUT' && sub === '/admin/logo' ? MAX_BODY : MAX_BODY);

    if (method === 'GET' && sub === '/me') {
      return send(res, 200, {
        user: { login: user.login, name: user.name, role: user.role, roleLabel: ROLE_LABELS[user.role] },
        modules: kernel.meta(user),
        settings: api.settings(),
      });
    }
    if (sub === '/settings') {
      if (method === 'GET') return send(res, 200, api.settings());
      if (method === 'PUT') return send(res, 200, api.setSettings(body));
    }
    if (parts[0] === 'c' && parts[1]) {
      const c = parts[1];
      const id = parts[2] ? decodeURIComponent(parts[2]) : null;
      if (method === 'GET' && !id) return send(res, 200, api.list(c));
      if (method === 'POST' && !id) return send(res, 201, api.create(c, body));
      if (method === 'GET' && id) return send(res, 200, api.get(c, id));
      if (method === 'PATCH' && id) return send(res, 200, api.update(c, id, body));
      if (method === 'DELETE' && id) {
        api.remove(c, id);
        return send(res, 204);
      }
      if (method === 'POST' && id && parts[3] === 'actions' && parts[4]) return send(res, 200, api.action(c, id, parts[4], body));
    }
    if (method === 'GET' && parts[0] === 'reports' && parts[1]) {
      return send(res, 200, api.report(parts[1], Object.fromEntries(url.searchParams.entries())));
    }
    if (method === 'GET' && sub === '/audit') {
      const filters = Object.fromEntries(url.searchParams.entries());
      return send(res, 200, api.audit(filters));
    }

    /* Administration */
    if (parts[0] === 'admin') {
      const route = parts.slice(1).join('/');
      if (method === 'GET' && route === 'modules') return send(res, 200, api.modulesStatus());
      if (method === 'PUT' && route === 'modules') return send(res, 200, api.setSettings({ disabledModules: body.disabled || [] }));
      if (method === 'GET' && route === 'roles') {
        api.assertAdmin('read');
        return send(res, 200, {
          roles: Object.keys(ROLE_LABELS).map((key) => ({ key, label: ROLE_LABELS[key], locked: key === 'admin' })),
          modules: kernel.modules.filter((x) => x.id !== 'administration').map((x) => ({ id: x.id, label: x.label })),
          access: api.effectiveRoles(),
        });
      }
      if (method === 'PUT' && route === 'roles') return send(res, 200, api.setSettings({ roles: body.roles || {} }));
      if (method === 'PUT' && route === 'logo') {
        api.assertAdmin('write');
        const buffer = Buffer.from(String(body.data || ''), 'base64');
        if (!buffer.length || buffer.length > LOGO_MAX_BYTES) throw new RuleError('Logo : fichier de 200 Ko maximum.', 422);
        const mime = sniffImage(buffer);
        if (!mime) throw new RuleError('Logo : format PNG, JPEG ou WebP uniquement.', 422);
        kernel.logo.set(mime, buffer.toString('base64'));
        return send(res, 200, { ok: true });
      }
      if (method === 'DELETE' && route === 'logo') {
        api.assertAdmin('write');
        kernel.logo.remove();
        return send(res, 204);
      }
      if (parts[1] === 'users' && parts[2] && parts[3] === 'password' && method === 'POST') {
        const target = api.get('users', parts[2]);
        api.update('users', parts[2], { password: checkPassword(body.password) });
        revokeSessionsOf(target.login);
        kernel.audit(user.login, 'mot de passe réinitialisé par l’administrateur', 'users', parts[2], target.login);
        return send(res, 200, { ok: true });
      }
      if (parts[1] === 'users' && parts[2] && parts[3] === 'sessions' && method === 'DELETE') {
        api.assertAdmin('write');
        const target = api.get('users', parts[2]);
        revokeSessionsOf(target.login);
        kernel.audit(user.login, 'sessions révoquées', 'users', parts[2], target.login);
        return send(res, 204);
      }
      if (method === 'GET' && route === 'sessions') {
        api.assertAdmin('read');
        const now = Date.now();
        const rows = db.prepare('SELECT token, login, expires_at FROM sessions WHERE expires_at > ? ORDER BY expires_at DESC').all(now);
        return send(res, 200, rows.map((r) => ({ ref: r.token.slice(-8), login: r.login, expiresAt: new Date(r.expires_at).toISOString(), current: r.token === bearer(req) })));
      }
      if (method === 'DELETE' && parts[1] === 'sessions' && parts[2]) {
        api.assertAdmin('write');
        const row = db.prepare('SELECT login FROM sessions WHERE substr(token, -8) = ?').get(parts[2]);
        db.prepare('DELETE FROM sessions WHERE substr(token, -8) = ?').run(parts[2]);
        if (row) kernel.audit(user.login, 'session fermée', null, null, row.login);
        return send(res, 204);
      }
      if (method === 'GET' && route === 'backups') {
        api.assertAdmin('read');
        if (!backupDir || !fs.existsSync(backupDir)) return send(res, 200, []);
        const list = fs.readdirSync(backupDir).filter((f) => BACKUP_NAME.test(f)).map((f) => {
          const st = fs.statSync(path.join(backupDir, f));
          return { name: f, size: st.size, createdAt: st.mtime.toISOString() };
        }).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        return send(res, 200, list);
      }
      if (method === 'POST' && route === 'backups') {
        api.assertAdmin('write');
        if (!backupDir) throw new RuleError('Sauvegardes non configurées.', 409);
        const file = backupNow(db, backupDir, 'manuelle');
        pruneBackups(backupDir, backupKeep);
        kernel.audit(user.login, 'sauvegarde créée', null, null, path.basename(file));
        return send(res, 201, { name: path.basename(file) });
      }
      if (method === 'GET' && parts[1] === 'backups' && parts[2]) {
        api.assertAdmin('write');
        const name = parts[2];
        if (!BACKUP_NAME.test(name) || !backupDir) throw new RuleError('Sauvegarde introuvable.', 404);
        const file = path.join(backupDir, name);
        if (!fs.existsSync(file)) throw new RuleError('Sauvegarde introuvable.', 404);
        kernel.audit(user.login, 'sauvegarde téléchargée', null, null, name);
        return sendBinary(res, 200, fs.readFileSync(file), { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${name}"` });
      }
      if (method === 'GET' && route === 'system') {
        api.assertAdmin('read');
        const counts = db.prepare('SELECT collection, COUNT(*) AS n FROM records GROUP BY collection').all();
        return send(res, 200, {
          version: VERSION,
          mode,
          uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
          nodeVersion: process.version,
          records: Object.fromEntries(counts.map((r) => [r.collection, r.n])),
          databaseBytes: fs.existsSync(dbFile) ? fs.statSync(dbFile).size : null,
          backups: backupDir && fs.existsSync(backupDir) ? fs.readdirSync(backupDir).filter((f) => BACKUP_NAME.test(f)).length : 0,
        });
      }
    }
    throw new RuleError('Route introuvable.', 404);
  }

  function serveStatic(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Méthode non autorisée.' });
    let rel;
    try {
      rel = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
    } catch {
      return send(res, 400, { error: 'Requête invalide.' });
    }
    const file = path.join(PUBLIC, path.normalize(rel));
    if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, { error: 'Accès refusé.' });
    return fs.readFile(file, (err, data) => {
      if (err) return send(res, 404, { error: 'Introuvable.' });
      const ext = path.extname(file);
      res.writeHead(200, {
        ...HEADERS,
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' || file.endsWith('sw.js') ? 'no-cache' : 'public, max-age=3600',
      });
      return res.end(req.method === 'HEAD' ? undefined : data);
    });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        if (!rateLimit.allow(clientIp(req))) throw new RuleError('Trop de requêtes. Patientez une minute.', 429);
        await handleApi(req, res, url);
      } else {
        serveStatic(req, res, url.pathname);
      }
    } catch (err) {
      const status = err instanceof RuleError ? err.status : 500;
      if (status === 500) log('error', 'Erreur serveur', { error: err.message, stack: err.stack });
      if (!res.headersSent) send(res, status, { error: status === 500 ? 'Erreur interne du serveur.' : err.message });
    }
  });
  server.requestTimeout = 30000;
  server.headersTimeout = 15000;
  return { server, db, kernel, backups };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '127.0.0.1';
  const mode = process.env.MODE === 'production' ? 'production' : 'demo';
  const dataDir = process.env.DATA_DIR || path.join(ROOT, 'data');
  const { server, db, backups } = await createApp({
    dbFile: process.env.DB_FILE || path.join(dataDir, 'pilotis.db'),
    backupDir: process.env.BACKUP_DIR || path.join(dataDir, 'sauvegardes'),
    mode,
  });
  server.listen(port, host, () => log('info', 'Pilotis démarré', { url: `http://${host}:${port}`, mode, version: VERSION }));
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    backups?.stop();
    server.close(() => {
      db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
