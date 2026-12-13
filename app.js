/* Pilotis — interface. Navigation, listes et formulaires générés à partir de /api/me. */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Icônes (traits, sans image) ---------- */
const P = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.9 2.6 2.9 3 5.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h2M3 9.5h18"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.2 7.5 9.5 4.3-1.3 7.5-5 7.5-9.5V6L12 3z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  log: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 21 2M16 7l3 3M18 5l2 2"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/><path d="M12 21a2 2 0 0 1 0-4 2 2 0 0 0 0-4"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.3M21 4v5h-5"/>',
  building: '<path d="M4 21V7l8-4 8 4v14M9 21v-6h6v6M8 10h.01M12 10h.01M16 10h.01"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.1-.6-.6-2.1 2.1-2.1z"/>',
  userPlus: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M19 8v6M16 11h6"/>',
  sessions: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;
const MODULE_ICON = { dashboard: 'dashboard', rh: 'users', stock: 'box', ventes: 'receipt', achats: 'truck', tresorerie: 'bank', administration: 'shield' };
const COLLECTION_ICON = { employees: 'users', timesheets: 'clock', articles: 'box', stock_moves: 'layers', customers: 'users', invoices: 'receipt', payments: 'wallet', suppliers: 'building', purchase_orders: 'truck', transactions: 'bank', users: 'users' };
const REPORT_LABEL = { payroll: 'Paie du mois', pnl: 'Compte de résultat', cash: 'Soldes de trésorerie' };
const ROLE_LABEL = { admin: 'Administrateur', direction: 'Direction', rh: 'Ressources humaines', stock: 'Magasinier', ventes: 'Ventes', achats: 'Achats', caissier: 'Caisse / trésorerie', lecture: 'Lecture seule' };
const ADMIN_TABS = [
  ['identity', 'Identité et marque', 'palette'], ['modules', 'Modules', 'layers'], ['roles', 'Rôles et droits', 'key'],
  ['users', 'Utilisateurs', 'userPlus'], ['sessions', 'Sessions actives', 'sessions'], ['numbering', 'Numérotation et listes', 'log'],
  ['payroll', 'Paie et fiscalité', 'chart'], ['security', 'Sécurité et maintenance', 'lock'], ['backups', 'Sauvegardes', 'database'],
  ['system', 'Système', 'gear'], ['audit', 'Journal', 'log'],
];
const READONLY_TABS = ['system', 'audit'];

const state = {
  token: sessionStorage.getItem('pilotis.token'),
  me: null, meta: [], settings: {}, branding: null, mode: 'production', logoVersion: Date.now(),
  currentRecord: null, refCache: {}, adminTab: 'identity', auditFilters: {},
};

/* ---------- Utilitaires ---------- */
const isFcfa = () => /FCFA|XAF/i.test(state.settings.currency || '');
const fmt = (n) => Number(n || 0).toLocaleString('fr-FR', { maximumFractionDigits: isFcfa() ? 0 : 2 });
const money = (n) => `${fmt(n)}\u00a0${esc(state.settings.currency || '')}`;
const dateFr = (d, opts = { day: '2-digit', month: 'short', year: 'numeric' }) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', opts) : '—');
const dateTime = (iso) => new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const todayIso = () => new Date().toISOString().slice(0, 10);
const addDays = (key, n) => { const d = new Date(`${key}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const mondayOf = (key) => addDays(key, 1 - (new Date(`${key}T00:00:00Z`).getUTCDay() || 7));
const initials = (name) => String(name || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const MONEY_COLS = new Set(['total', 'due', 'paid', 'amount', 'hourlyRate', 'stockValue', 'purchasePrice', 'salePrice', 'subtotal', 'tax', 'normalPay', 'overtimePay', 'revenue', 'expenses', 'result', 'balance', 'unitPrice']);
const DATE_COLS = new Set(['date', 'dueDate', 'hiredOn', 'confirmedOn', 'receivedOn']);
const COLUMN_LABEL = {
  number: 'N°', customerName: 'Client', supplierName: 'Fournisseur', date: 'Date', dueDate: 'Échéance', total: 'Total', due: 'Reste dû',
  statusLabel: 'Statut', paidLabel: 'Règlement', name: 'Nom', phone: 'Téléphone', city: 'Ville', paymentDays: 'Délai (j)',
  invoiceNumber: 'Facture', amount: 'Montant', method: 'Mode', sku: 'Référence', unit: 'Unité', stock: 'Stock', threshold: 'Seuil',
  stockStatus: 'État', articleName: 'Article', type: 'Sens', qty: 'Quantité', reason: 'Motif', reference: 'Réf. document',
  role: 'Poste', hourlyRate: 'Taux horaire', hiredOn: 'Embauche', status: 'Statut', employeeName: 'Employé', hours: 'Heures',
  overtime: 'H. supp.', label: 'Libellé', category: 'Catégorie', account: 'Compte', login: 'Identifiant', roleLabel: 'Rôle', active: 'Actif',
};
const BADGE_TONE = { 'Payée': 'ok', 'Réglée': 'ok', 'Reçue': 'ok', OK: 'ok', actif: 'ok', Envoyée: 'info', Commandée: 'info', Partielle: 'warn',
  Seuil: 'warn', 'À régler': 'warn', 'En retard': 'danger', Rupture: 'danger', parti: 'danger', Brouillon: '' };
const fieldLabel = (col, key) => COLUMN_LABEL[key] || col?.fields.find((f) => f.key === key)?.label || key;
const findCollection = (name) => { for (const mod of state.meta) { const col = mod.collections.find((c) => c.name === name); if (col) return { mod, col }; } return null; };
const canWrite = (mod) => mod.level === 'write';
const adminLevel = () => state.meta.find((m) => m.id === 'administration')?.level || null;

function cellHtml(key, value) {
  if (value === null || value === undefined || value === '') return '<span class="muted">—</span>';
  if (typeof value === 'boolean') return `<span class="badge ${value ? 'ok' : ''}">${value ? 'Oui' : 'Non'}</span>`;
  if (MONEY_COLS.has(key)) return money(value);
  if (DATE_COLS.has(key)) return dateFr(value);
  if (['statusLabel', 'stockStatus', 'paidLabel', 'status'].includes(key)) return `<span class="badge ${BADGE_TONE[value] ?? ''}">${esc(value)}</span>`;
  if (key === 'type') return `<span class="badge ${value === 'entrée' ? 'ok' : value === 'sortie' ? 'danger' : 'info'}">${esc(value)}</span>`;
  return esc(value);
}

/* ---------- Réseau ---------- */
async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.status === 401 && state.token) {
    signOut();
    throw new Error('Session expirée, reconnectez-vous.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
  return data;
}

/* ---------- Notifications ---------- */
function toast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : 'check', 'sm')}<span>${esc(message)}</span>`;
  $('#toasts').append(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3800);
}

/* Attache le comportement aux éléments rendus : nombres animés, barres, décalage des listes. */
function hydrate(root) {
  root.querySelectorAll('[data-h]').forEach((el) => el.style.setProperty('--h', `${el.dataset.h}%`));
  root.querySelectorAll('[data-w]').forEach((el) => { el.style.width = `${el.dataset.w}%`; });
  root.querySelectorAll('[data-i]').forEach((el) => el.style.setProperty('--i', el.dataset.i));
  root.querySelectorAll('[data-stagger]').forEach((parent) => [...parent.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 14))));
  root.querySelectorAll('[data-count]').forEach(countUp);
}
function countUp(el) {
  const target = Number(el.dataset.count);
  const unit = el.dataset.unit || '';
  const decimals = Number(el.dataset.decimals || 0);
  const format = (v) => v.toLocaleString('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + (unit ? `\u00a0${unit}` : '');
  if (!Number.isFinite(target) || reduceMotion()) { el.textContent = format(target); return; }
  const start = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - start) / 900);
    el.textContent = format(target * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* Affiche une vue avec son animation d'entrée. */
function setView(html, { title, sub = '', actions = '' } = {}) {
  const view = $('#view');
  view.classList.remove('enter');
  view.innerHTML = html;
  void view.offsetWidth;
  view.classList.add('enter');
  $('#pageTitle').textContent = title || '';
  $('#pageSub').textContent = sub;
  $('#pageActions').innerHTML = actions;
  hydrate(view);
  document.title = `${title ? `${title} · ` : ''}${state.branding?.appName || 'Pilotis'}`;
}

/* ---------- Marque ---------- */
function applyBranding(b) {
  state.branding = b;
  const root = document.documentElement.style;
  root.setProperty('--primary', b.primaryColor);
  root.setProperty('--accent', b.accentColor);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = b.primaryColor;
  document.title = b.appName;
}
function brandMark(size = '') {
  const b = state.branding || {};
  if (b.hasLogo) return `<div class="mark ${size}"><img src="/api/branding/logo?v=${state.logoVersion}" alt="Logo"></div>`;
  return `<div class="mark ${size}">${esc(initials(b.appName || 'Pilotis'))}</div>`;
}
const logoUrl = () => `/api/branding/logo?v=${state.logoVersion}`;

/* ---------- Accès ---------- */
function signOut() {
  sessionStorage.removeItem('pilotis.token');
  state.token = null;
  state.me = null;
  renderLogin();
}

async function loadMe() {
  const me = await api('/me');
  state.me = me.user;
  state.meta = me.modules;
  state.settings = me.settings;
  applyBranding({ ...state.branding, ...pick(state.settings, ['appName', 'primaryColor', 'accentColor', 'hasLogo', 'companyName']) });
  renderShell();
  route();
}
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

function authShell(inner) {
  $('#boot').classList.add('hidden');
  $('#root').innerHTML = `<main class="auth">${inner}</main>`;
  $('#root').firstElementChild.querySelector('input')?.focus();
}

function renderLogin(message = '') {
  const b = state.branding || {};
  authShell(`<form class="auth-card" id="loginForm">
    <div class="auth-brand">${brandMark('lg')}<div><h1>${esc(b.appName || 'Pilotis')}</h1><small>${esc(b.companyName || '')}</small></div></div>
    ${b.maintenance ? `<div class="maintenance-note">${esc(b.maintenance.message)}</div>` : ''}
    ${message ? `<div class="alert error">${esc(message)}</div>` : ''}
    <label>Identifiant <input name="login" required autocomplete="username"></label>
    <label>Mot de passe <input name="password" type="password" required autocomplete="current-password"></label>
    <button class="btn primary block" type="submit">Se connecter</button>
    ${state.mode === 'demo' ? '<p class="small muted" class="center">Démonstration : identifiant <code>admin</code>, mot de passe <code>demo1234</code></p>' : ''}
  </form>`);
  $('#loginForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      const data = await api('/login', { method: 'POST', body: { login: f.login.value, password: f.password.value } });
      state.token = data.token;
      sessionStorage.setItem('pilotis.token', data.token);
      await loadMe();
    } catch (err) {
      renderLogin(err.message);
    }
  });
}

function renderSetup() {
  authShell(`<form class="auth-card" id="setupForm">
    <div class="auth-brand">${brandMark('lg')}<div><h1>Bienvenue</h1><small>Créez l'entreprise et le compte administrateur. Vous pourrez tout modifier ensuite.</small></div></div>
    <fieldset><legend>Entreprise</legend>
      <label>Nom commercial <input name="companyName" required maxlength="80" value=""></label>
      <label>Raison sociale <input name="legalName" maxlength="120"></label>
      <label>Devise <input name="currency" required maxlength="10" value="FCFA"></label>
    </fieldset>
    <fieldset><legend>Administrateur</legend>
      <label>Identifiant <input name="login" required maxlength="40" autocomplete="username"></label>
      <label>Nom affiché <input name="name" required maxlength="100"></label>
      <label>Mot de passe (8 caractères minimum) <input name="password" type="password" minlength="8" required autocomplete="new-password"></label>
    </fieldset>
    <button class="btn primary block" type="submit">Créer l'entreprise</button>
  </form>`);
  $('#setupForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      const data = await api('/setup', { method: 'POST', body: {
        company: { companyName: f.companyName.value, legalName: f.legalName.value, currency: f.currency.value },
        admin: { login: f.login.value, name: f.name.value, password: f.password.value },
      } });
      state.token = data.token;
      sessionStorage.setItem('pilotis.token', data.token);
      state.mode = 'production';
      await loadMe();
      toast('Entreprise créée. Bienvenue.');
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}

/* ---------- Coque : barre latérale et barre supérieure ---------- */
function renderShell() {
  const b = state.branding;
  const mods = state.meta;
  const nav = [];
  for (const mod of mods) {
    if (mod.id === 'dashboard') {
      nav.push(navLink('#/dashboard', 'dashboard', 'Tableau de bord'));
      continue;
    }
    nav.push(`<div class="nav-group">${esc(mod.label)}</div>`);
    for (const c of mod.collections) nav.push(navLink(`#/c/${c.name}`, COLLECTION_ICON[c.name] || 'box', c.label));
    for (const r of mod.reports) nav.push(navLink(`#/r/${r}`, 'chart', REPORT_LABEL[r] || r));
  }
  if (adminLevel()) {
    nav.push('<div class="nav-group">Système</div>');
    nav.push(navLink('#/admin', 'shield', 'Administration'));
  }
  $('#root').innerHTML = `<div id="app">
    <aside class="sidebar" id="sidebar">
      <a class="brand" href="#/dashboard">${brandMark()}<div class="min0"><strong>${esc(b.appName)}</strong><small>${esc(state.settings.companyName || '')}</small></div></a>
      <nav class="nav" id="nav"><span class="nav-indicator" id="navInd"></span>${nav.join('')}</nav>
      <div class="sidebar-foot">
        <div class="user-row"><div class="avatar">${esc(initials(state.me.name))}</div><div><strong>${esc(state.me.name)}</strong><small>${esc(ROLE_LABEL[state.me.role] || state.me.role)}</small></div></div>
        <button class="btn ghost sm" id="logoutBtn" type="button">${icon('logout', 'sm')}Quitter</button>
      </div>
    </aside>
    <div class="content">
      <header class="topbar">
        <button class="btn ghost icon burger" id="burger" type="button" aria-label="Ouvrir le menu">${icon('menu')}</button>
        <div class="crumbs"><h1 id="pageTitle"></h1><small id="pageSub"></small></div>
        <div class="actions" id="pageActions"></div>
        ${state.mode === 'demo' ? '<span class="demo-pill">Démonstration</span>' : ''}
        <button class="btn ghost icon" id="themeBtn" type="button" aria-label="Changer de thème">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
      </header>
      <main class="view" id="view"></main>
    </div>
  </div>`;
  $('#logoutBtn').addEventListener('click', async () => { await api('/logout', { method: 'POST' }).catch(() => {}); signOut(); });
  $('#burger').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#themeBtn').addEventListener('click', toggleTheme);
  moveIndicator();
}
function navLink(href, iconName, label) {
  return `<a class="nav-link" href="${href}" data-href="${href}">${icon(iconName, 'sm')}<span>${esc(label)}</span></a>`;
}
function markActive() {
  const current = location.hash || '#/dashboard';
  $$('.nav-link').forEach((a) => a.classList.toggle('active', current === a.dataset.href || (current.startsWith('#/admin') && a.dataset.href === '#/admin')));
  moveIndicator();
}
function moveIndicator() {
  const ind = $('#navInd');
  const active = $('.nav-link.active');
  if (!ind) return;
  if (!active) { ind.style.opacity = '0'; return; }
  ind.style.opacity = '1';
  ind.style.height = `${active.offsetHeight - 6}px`;
  ind.style.transform = `translateY(${active.offsetTop + 3}px)`;
}
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem('pilotis.theme', next);
  $('#themeBtn').innerHTML = icon(next === 'dark' ? 'sun' : 'moon');
}

/* ---------- Routage ---------- */
function route() {
  if (!state.me) return;
  $('#sidebar')?.classList.remove('open');
  markActive();
  const r = (location.hash || '#/dashboard').slice(2);
  const rules = [
    [/^dashboard$/, viewDashboard],
    [/^c\/([\w-]+)$/, (m) => viewCollection(m[1])],
    [/^r\/([\w-]+)$/, (m) => viewReport(m[1])],
    [/^admin(?:\/([\w-]+))?$/, (m) => viewAdmin(m[1] || 'identity')],
  ];
  for (const [re, fn] of rules) {
    const m = r.match(re);
    if (m) {
      Promise.resolve().then(() => fn(m)).catch((err) => setView(`<div class="alert error">${icon('alert', 'sm')}<span>${esc(err.message)}</span></div>`, { title: 'Erreur' }));
      return;
    }
  }
  setView('<div class="alert">Page introuvable.</div>', { title: 'Page introuvable' });
}
window.addEventListener('hashchange', route);
window.addEventListener('resize', moveIndicator);

function skeleton(title) {
  setView(`<div class="grid kpis">${'<div class="skeleton"></div>'.repeat(4)}</div><div class="skeleton" class="skel-tall"></div>`, { title });
}

/* ---------- Tableau de bord ---------- */
async function viewDashboard() {
  skeleton('Tableau de bord');
  const d = await api('/reports/dashboard');
  const k = d.kpis;
  const max = Math.max(1, ...d.series.flatMap((s) => [s.revenue, s.expenses]));
  const bars = d.series.map((s, i) => `<div class="bar-group">
      <div class="bar-pair">
        <div class="bar rev" data-h="${Math.round((s.revenue / max) * 100)}" data-i="${i}" title="Ventes ${money(s.revenue)}"></div>
        <div class="bar" data-h="${Math.round((s.expenses / max) * 100)}" data-i="${i}" title="Dépenses ${money(s.expenses)}"></div>
      </div>
      <span class="bar-label">${dateFr(`${s.month}-01`, { month: 'short' })}</span></div>`).join('');
  const low = d.lowStock.length ? `<div class="table-wrap"><table><thead><tr><th>Article</th><th class="num">Stock</th><th class="num">Seuil</th></tr></thead>
    <tbody data-stagger>${d.lowStock.map((r) => `<tr><td>${esc(r.name)}</td><td class="num">${fmt(r.stock)}</td><td class="num">${fmt(r.threshold)}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">Aucun article sous son seuil.</p>';
  const feed = d.activity.length ? d.activity.map((a) => `<li><time>${esc(dateTime(a.at))}</time><span><strong>${esc(a.actor)}</strong> · ${esc(a.action)}${a.summary ? ` — ${esc(a.summary)}` : ''}</span></li>`).join('')
    : '<li><span class="muted">Aucune activité.</span></li>';
  setView(`
    <div class="grid kpis stagger" data-stagger>
      ${kpi('receipt', 'Chiffre d’affaires du mois', `<span data-count="${k.revenueMonth}" data-unit="${esc(d.currency)}">0</span>`, 'factures confirmées')}
      ${kpi('wallet', 'Encours clients', `<span data-count="${k.receivables}" data-unit="${esc(d.currency)}">0</span>`, `${k.overdue} facture(s) en retard`, k.overdue ? 'warn' : '')}
      ${kpi('bank', 'Trésorerie', `<span data-count="${k.cash}" data-unit="${esc(d.currency)}">0</span>`, 'caisse et banque')}
      ${kpi('box', 'Valeur du stock', `<span data-count="${k.stockValue}" data-unit="${esc(d.currency)}">0</span>`, 'au prix d’achat')}
      ${kpi('users', 'Effectif actif', `<span data-count="${k.headcount}">0</span>`, `${k.presentToday} présent(s) aujourd’hui`)}
      ${kpi('clock', 'Masse salariale', `<span data-count="${k.payrollMonth}" data-unit="${esc(d.currency)}">0</span>`, 'salaires et heures supp.')}
    </div>
    <div class="grid two">
      <section class="card lift span-2-md"><div class="card-head"><div><h2>Ventes et dépenses</h2><div class="sub">Six derniers mois</div></div>
        <div class="legend"><span><i class="dot-primary"></i>Dépenses</span><span><i class="dot-accent"></i>Ventes</span></div></div>
        <div class="bars">${bars}</div></section>
      <section class="card"><div class="card-head"><h2>Alertes</h2></div>
        <ul class="alerts" data-stagger>${d.alerts.map((a) => `<li class="alert ${a.level}"><span class="dot"></span><span>${esc(a.text)}</span></li>`).join('')}</ul></section>
      <section class="card"><div class="card-head"><h2>Stock à surveiller</h2></div>${low}</section>
      <section class="card span-2"><div class="card-head"><h2>Activité récente</h2></div><ul class="feed">${feed}</ul></section>
    </div>`, { title: 'Tableau de bord', sub: `Situation au ${dateFr(d.date)}` });
}
function kpi(iconName, label, valueHtml, sub, tone = '') {
  return `<article class="card lift kpi"><div class="kpi-top"><span class="kpi-label">${esc(label)}</span>
    <span class="kpi-icon ${tone}">${icon(iconName, 'sm')}</span></div>
    <div class="kpi-value">${valueHtml}</div><div class="kpi-sub">${esc(sub)}</div></article>`;
}

/* ---------- Listes ---------- */
async function viewCollection(name) {
  const found = findCollection(name);
  if (!found) throw new Error('Collection introuvable.');
  const { mod, col } = found;
  skeleton(col.label);
  const rows = await api(`/c/${name}`);
  const writable = canWrite(mod);
  const documentable = name === 'invoices' || name === 'purchase_orders';
  const head = col.columns.map((k) => `<th class="${MONEY_COLS.has(k) ? 'num' : ''}">${esc(fieldLabel(col, k))}</th>`).join('');
  const body = rows.map((rec) => {
    const cells = col.columns.map((k) => `<td class="${MONEY_COLS.has(k) ? 'num' : ''}">${cellHtml(k, rec[k])}</td>`).join('');
    const tools = [];
    if (documentable) tools.push(`<button class="btn ghost icon sm" data-act="doc" data-id="${esc(rec.id)}" title="Voir le document" aria-label="Voir">${icon('eye', 'sm')}</button>`);
    if (writable && col.updatable) tools.push(`<button class="btn ghost icon sm" data-act="edit" data-id="${esc(rec.id)}" title="Modifier" aria-label="Modifier">${icon('edit', 'sm')}</button>`);
    for (const a of col.actions) {
      if (writable && rec.status === a.when && !(a.name === 'pay' && rec.paid)) {
        tools.push(`<button class="btn sm ${a.name === 'confirm' || a.name === 'receive' || a.name === 'order' ? '' : 'primary'}" data-act="action" data-name="${esc(a.name)}" data-id="${esc(rec.id)}">${esc(a.label)}</button>`);
      }
    }
    if (writable && col.deletable) tools.push(`<button class="btn ghost icon sm danger" data-act="delete" data-id="${esc(rec.id)}" title="Supprimer" aria-label="Supprimer">${icon('trash', 'sm')}</button>`);
    return `<tr>${cells}<td class="actions"><div class="row-actions">${tools.join('')}</div></td></tr>`;
  }).join('');
  setView(`
    <div class="toolbar">
      <div class="left"><label class="search" class="gap0">${icon('search', 'sm')}<input id="filter" type="search" placeholder="Rechercher…" aria-label="Rechercher"></label></div>
      <div class="right"><span class="muted small">${rows.length} élément(s)</span>
        ${writable && col.creatable ? `<button class="btn primary" id="newBtn">${icon('plus', 'sm')}Nouveau</button>` : ''}</div>
    </div>
    ${col.help ? `<p class="muted small">${esc(col.help)}</p>` : ''}
    <section class="card" class="p0"><div class="table-wrap" class="m0 p0">
      <table><thead><tr>${head}<th></th></tr></thead>
      <tbody id="rows" data-stagger>${body || `<tr><td colspan="${col.columns.length + 1}" class="empty">Aucun élément pour le moment.</td></tr>`}</tbody></table>
    </div></section>`, { title: col.label, sub: mod.label });
  $('#filter').addEventListener('input', (ev) => {
    const q = ev.target.value.trim().toLowerCase();
    $$('#rows tr').forEach((tr) => { tr.hidden = Boolean(q) && !tr.textContent.toLowerCase().includes(q); });
  });
  $('#newBtn')?.addEventListener('click', () => openRecordForm(name, null));
  $('#rows').addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const rec = rows.find((r) => r.id === btn.dataset.id);
    if (!rec) return;
    if (btn.dataset.act === 'doc') openDocument(name, rec);
    if (btn.dataset.act === 'edit') openRecordForm(name, rec);
    if (btn.dataset.act === 'delete') confirmDelete(name, rec);
    if (btn.dataset.act === 'action') runAction(name, rec, btn.dataset.name);
  });
}

async function confirmDelete(name, rec) {
  const ok = await askConfirm('Supprimer cet élément ?', 'Cette action est enregistrée dans le journal et ne peut pas être annulée.', 'Supprimer', true);
  if (!ok) return;
  try {
    await api(`/c/${name}/${encodeURIComponent(rec.id)}`, { method: 'DELETE' });
    toast('Élément supprimé');
    route();
  } catch (err) {
    toast(err.message, 'error');
  }
}

const ACTION_PARAMS = {
  'invoices.pay': () => [
    { key: 'amount', label: 'Montant (vide = solde dû)', type: 'money' },
    { key: 'method', label: 'Mode', type: 'select', options: state.settings.lists.paymentMethods },
    { key: 'date', label: 'Date', type: 'date' },
  ],
  'purchase_orders.pay': () => [
    { key: 'account', label: 'Payé depuis', type: 'select', options: ['banque', 'caisse'] },
    { key: 'date', label: 'Date', type: 'date' },
  ],
};
const ACTION_CONFIRM = {
  confirm: ['Confirmer la facture ?', 'Le stock des articles vendus sera diminué. La facture ne sera plus modifiable.'],
  receive: ['Confirmer la réception ?', 'Le stock des articles commandés sera augmenté.'],
};

async function runAction(name, rec, action) {
  const key = `${name}.${action}`;
  if (ACTION_PARAMS[key]) return openParamsForm(name, rec, action, ACTION_PARAMS[key]());
  if (ACTION_CONFIRM[action]) {
    const [title, text] = ACTION_CONFIRM[action];
    if (!(await askConfirm(title, text, 'Confirmer'))) return undefined;
  }
  try {
    await api(`/c/${name}/${encodeURIComponent(rec.id)}/actions/${action}`, { method: 'POST', body: {} });
    toast('Action effectuée');
    route();
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ---------- Boîte de dialogue ---------- */
function openDialog({ title, body, submit = 'Enregistrer', danger = false, wide = false, onSubmit, footer = '' }) {
  const dlg = $('#dlg');
  dlg.className = wide ? 'wide' : '';
  dlg.innerHTML = `<form class="dialog-inner" id="dlgForm" novalidate>
    <div class="dialog-head"><h2 id="dlgTitle">${esc(title)}</h2>
      <button class="btn ghost icon sm" type="button" data-close aria-label="Fermer">${icon('x', 'sm')}</button></div>
    <div class="form-stack">${body}</div>
    <div class="dialog-foot">${footer}<button class="btn" type="button" data-close>Annuler</button>
      ${onSubmit ? `<button class="btn ${danger ? 'solid-danger' : 'primary'}" type="submit">${esc(submit)}</button>` : ''}</div>
  </form>`;
  const form = $('#dlgForm', dlg);
  dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  if (onSubmit) {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      try {
        await onSubmit(form);
        dlg.close();
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
  if (!dlg.open) dlg.showModal();
  requestAnimationFrame(() => form.querySelector('input,select,textarea')?.focus());
  return form;
}
function askConfirm(title, text, submit, danger = false) {
  return new Promise((resolve) => {
    const dlg = $('#dlg');
    openDialog({ title, body: `<p class="muted">${esc(text)}</p>`, submit, danger, onSubmit: () => {}, footer: '' });
    const form = $('#dlgForm', dlg);
    form.querySelector('button[type="submit"]').addEventListener('click', (e) => { e.preventDefault(); resolve(true); dlg.close(); });
    dlg.addEventListener('close', () => resolve(false), { once: true });
  });
}

/* ---------- Formulaires générés ---------- */
const refOptions = async (collection) => {
  if (!state.refCache[collection]) state.refCache[collection] = await api(`/c/${collection}`).catch(() => []);
  return state.refCache[collection];
};
const refLabel = (collection, rec) => rec[findCollection(collection)?.col.title] ?? rec.name ?? rec.number ?? rec.id;

function fieldHtml(f, value, options) {
  const v = value ?? '';
  const req = f.required ? ' required' : '';
  const id = `f_${f.key}`;
  switch (f.type) {
    case 'textarea': return `<textarea id="${id}" name="${f.key}" rows="3"${req}>${esc(v)}</textarea>`;
    case 'select': return `<select id="${id}" name="${f.key}"${req}><option value="">—</option>${(f.options || []).map((o) => `<option value="${esc(o)}"${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    case 'ref': return `<select id="${id}" name="${f.key}"${req}><option value="">—</option>${(options || []).map((o) => `<option value="${esc(o.id)}"${o.id === v ? ' selected' : ''}>${esc(refLabel(f.ref, o))}</option>`).join('')}</select>`;
    case 'bool': return `<label class="check"><input id="${id}" name="${f.key}" type="checkbox"${v ? ' checked' : ''}> ${esc(f.label)}</label>`;
    case 'money':
    case 'number': return `<input id="${id}" name="${f.key}" type="number" step="${f.type === 'money' ? '0.01' : 'any'}" value="${esc(v)}"${f.min !== undefined ? ` min="${f.min}"` : ''}${f.max !== undefined ? ` max="${f.max}"` : ''}${req}>`;
    case 'date': return `<input id="${id}" name="${f.key}" type="date" value="${esc(v)}"${req}>`;
    case 'email': return `<input id="${id}" name="${f.key}" type="email" value="${esc(v)}"${req}>`;
    case 'password': return `<input id="${id}" name="${f.key}" type="password" autocomplete="new-password"${req}>`;
    default: return `<input id="${id}" name="${f.key}" type="text" value="${esc(v)}"${req}>`;
  }
}
function linesEditor(f, value, opts) {
  const head = f.lineFields.map((lf) => `<th>${esc(lf.label)}</th>`).join('');
  const rowHtml = (line) => `<tr>${f.lineFields.map((lf) => `<td>${lineInput(lf, line?.[lf.key], opts[`${f.key}.${lf.key}`])}</td>`).join('')}
    <td><button type="button" class="btn ghost icon sm danger" data-remove-line aria-label="Retirer la ligne">${icon('x', 'sm')}</button></td></tr>`;
  return `<div class="span-2"><div class="table-wrap" class="m0 p0"><table class="lines" data-lines="${f.key}"><thead><tr>${head}<th></th></tr></thead>
    <tbody>${(value?.length ? value : [{}]).map(rowHtml).join('')}</tbody></table></div>
    <button type="button" class="btn sm" class="mt10" data-add-line="${f.key}">${icon('plus', 'sm')}Ajouter une ligne</button></div>`;
}
function lineInput(lf, value, options) {
  if (lf.type === 'ref') return `<select data-lf="${lf.key}"><option value="">—</option>${(options || []).map((o) => `<option value="${esc(o.id)}"${o.id === value ? ' selected' : ''}>${esc(refLabel(lf.ref, o))}</option>`).join('')}</select>`;
  return `<input data-lf="${lf.key}" type="${lf.type === 'text' ? 'text' : 'number'}" step="any" value="${esc(value ?? '')}" ${lf.min !== undefined ? `min="${lf.min}"` : ''}>`;
}
function buildFields(fields, rec, opts) {
  return `<div class="field-grid">${fields.map((f) => {
    if (f.type === 'lines') return linesEditor(f, rec?.[f.key], opts);
    const wide = f.type === 'textarea' ? ' full' : '';
    const value = f.type === 'password' ? undefined : rec?.[f.key];
    if (f.type === 'bool') return `<div class="full">${fieldHtml(f, value, opts[f.key])}</div>`;
    return `<label class="${wide}">${esc(f.label)}${fieldHtml(f, value, opts[f.key])}</label>`;
  }).join('')}</div>`;
}
function readFields(form, fields) {
  const body = {};
  for (const f of fields) {
    if (f.type === 'lines') {
      body[f.key] = $$(`[data-lines="${f.key}"] tbody tr`, form).map((tr) => {
        const line = {};
        for (const el of $$('[data-lf]', tr)) line[el.dataset.lf] = el.value === '' ? null : el.value;
        return line;
      }).filter((l) => Object.values(l).some((v) => v !== null));
      continue;
    }
    const el = form.elements[f.key];
    if (!el) continue;
    if (f.type === 'bool') body[f.key] = el.checked;
    else if (f.type === 'password') { if (el.value) body[f.key] = el.value; }
    else body[f.key] = el.value === '' ? null : el.value;
  }
  return body;
}
async function prepareOptions(fields) {
  const out = {};
  for (const f of fields) {
    if (f.type === 'ref') out[f.key] = await refOptions(f.ref);
    if (f.type === 'lines') for (const lf of f.lineFields || []) if (lf.type === 'ref') out[`${f.key}.${lf.key}`] = await refOptions(lf.ref);
  }
  return out;
}

async function openRecordForm(name, rec) {
  const { col } = findCollection(name);
  const fields = col.fields.filter((f) => !f.computed);
  const opts = await prepareOptions(fields);
  const form = openDialog({
    title: `${rec ? 'Modifier' : 'Nouveau'} ${col.singular}`,
    body: `${buildFields(fields, rec, opts)}${col.help ? `<p class="muted small">${esc(col.help)}</p>` : ''}`,
    wide: fields.some((f) => f.type === 'lines'),
    onSubmit: async (f) => {
      const body = readFields(f, fields);
      if (rec) await api(`/c/${name}/${encodeURIComponent(rec.id)}`, { method: 'PATCH', body });
      else await api(`/c/${name}`, { method: 'POST', body });
      state.refCache = {};
      toast(rec ? 'Modifications enregistrées' : 'Enregistré');
      route();
    },
  });
  const addLine = (tbody) => {
    const field = fields.find((x) => x.key === tbody.dataset.lines);
    const tr = document.createElement('tr');
    tr.innerHTML = `${field.lineFields.map((lf) => `<td>${lineInput(lf, null, opts[`${field.key}.${lf.key}`])}</td>`).join('')}
      <td><button type="button" class="btn ghost icon sm danger" data-remove-line aria-label="Retirer la ligne">${icon('x', 'sm')}</button></td>`;
    tbody.append(tr);
    tr.animate?.([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  };
  form.addEventListener('click', (ev) => {
    const add = ev.target.closest('[data-add-line]');
    if (add) addLine($(`[data-lines="${add.dataset.addLine}"] tbody`, form));
    const rm = ev.target.closest('[data-remove-line]');
    if (rm) rm.closest('tr').remove();
  });
}

function openParamsForm(name, rec, action, fields) {
  openDialog({
    title: action === 'pay' ? 'Enregistrer le règlement' : 'Paramètres',
    body: buildFields(fields, { date: todayIso(), method: fields.find((f) => f.key === 'method')?.options?.[0] }, {}),
    submit: 'Valider',
    onSubmit: async (f) => {
      const body = readFields(f, fields);
      Object.keys(body).forEach((k) => body[k] === null && delete body[k]);
      await api(`/c/${name}/${encodeURIComponent(rec.id)}/actions/${action}`, { method: 'POST', body });
      toast('Règlement enregistré');
      route();
    },
  });
}

/* ---------- Documents imprimables ---------- */
function documentHtml(name, rec) {
  const isInvoice = name === 'invoices';
  const b = state.branding || {};
  const lines = rec.lines.map((l) => `<tr><td>${esc(l.description)}</td><td class="num">${fmt(l.qty)}</td>
    <td class="num">${money(l.unitPrice)}</td><td class="num">${money(l.qty * l.unitPrice)}</td></tr>`).join('');
  const logo = b.hasLogo ? `<img src="${logoUrl()}" alt="" class="doc-logo">` : `<div class="mark">${esc(initials(b.appName))}</div>`;
  return `<div class="doc">
    <header>
      <div class="doc-brand">${logo}<div><strong>${esc(state.settings.companyName)}</strong><br><small class="muted">${esc(state.settings.legalName || '')}</small></div></div>
      <div class="doc-title"><h2>${isInvoice ? 'Facture' : 'Commande'} ${esc(rec.number)}</h2>
        <small class="muted">Date : ${dateFr(rec.date)}${isInvoice && rec.dueDate ? ` · Échéance : ${dateFr(rec.dueDate)}` : ''}</small><br>
        <span class="badge ${BADGE_TONE[rec.statusLabel ?? rec.status] ?? ''}">${esc(rec.statusLabel ?? rec.status)}</span></div>
    </header>
    <p><strong>${isInvoice ? 'Client' : 'Fournisseur'}</strong> : ${esc(isInvoice ? rec.customerName : rec.supplierName)}</p>
    <div class="table-wrap" class="m0 p0"><table><thead><tr><th>Désignation</th><th class="num">Quantité</th><th class="num">Prix unitaire</th><th class="num">Montant</th></tr></thead>
      <tbody>${lines}</tbody></table></div>
    <div class="totals">
      ${rec.tax ? `<div><span>Sous-total</span><span>${money(rec.subtotal)}</span></div><div><span>TVA</span><span>${money(rec.tax)}</span></div>` : ''}
      <div class="grand"><span>Total</span><span>${money(rec.total)}</span></div>
      ${isInvoice ? `<div><span>Déjà réglé</span><span>${money(rec.paid)}</span></div><div><span>Reste dû</span><span>${money(rec.due)}</span></div>` : ''}
    </div>
    ${rec.notes ? `<p class="muted small">${esc(rec.notes)}</p>` : ''}
    ${state.settings.documentFooter ? `<p class="doc-footer">${esc(state.settings.documentFooter)}</p>` : ''}
  </div>`;
}
function openDocument(name, rec) {
  openDialog({
    title: `${name === 'invoices' ? 'Facture' : 'Commande'} ${rec.number}`,
    body: documentHtml(name, rec),
    wide: true,
    submit: 'Imprimer',
    onSubmit: async () => printHtml(documentHtml(name, rec)),
  });
}
function printHtml(html) {
  $('#printArea').innerHTML = html;
  window.print();
}

/* ---------- Rapports ---------- */
async function viewReport(name) {
  const month = todayIso().slice(0, 7);
  const monthField = (value) => `<label class="month-label">Mois <input type="month" id="month" value="${esc(value)}" class="w170"></label>`;
  if (name === 'payroll') {
    const render = async (m) => {
      const p = await api(`/reports/payroll?month=${m}`);
      const rows = p.lines.map((l) => `<tr><td><strong>${esc(l.name)}</strong></td><td>${esc(l.role)}</td><td class="num">${l.days}</td>
        <td class="num">${fmt(l.overtime)} h</td><td class="num">${money(l.total)}</td><td class="num">${money(l.cnpsEmployee)}</td>
        <td class="num">${money(l.irpp)}</td><td class="num"><strong>${money(l.net)}</strong></td><td class="num">${money(l.employerCharges)}</td><td class="num">${money(l.totalCost)}</td></tr>`).join('');
      $('#reportBody').innerHTML = `
        ${p.warnings.length ? `<ul class="alerts" data-stagger>${p.warnings.map((w) => `<li class="alert warn"><span class="dot"></span><span>${esc(w)}</span></li>`).join('')}</ul>` : ''}
        <section class="card" class="p0"><div class="table-wrap" class="m0 p0"><table>
          <thead><tr><th>Employé</th><th>Poste</th><th class="num">Jours</th><th class="num">H. supp.</th><th class="num">Brut</th><th class="num">CNPS salarié</th>
          <th class="num">IRPP</th><th class="num">Net à payer</th><th class="num">Charges patronales</th><th class="num">Coût total</th></tr></thead>
          <tbody data-stagger>${rows || '<tr><td colspan="10" class="empty">Aucune présence pour ce mois.</td></tr>'}</tbody></table></div></section>
        <div class="toolbar"><span class="muted small">Heures supp. ×${fmt(p.multiplier)} · CNPS salarié ${fmt(p.rates.cnpsEmployeePension)} % (plafond ${money(p.rates.cnpsCeiling)})</span>
          <strong>Net à payer ${money(p.totals.net)} · Coût total ${money(p.totals.totalCost)}</strong></div>`;
      $('#exportCsv').onclick = () => downloadCsv(`paie-${m}.csv`, [['Employé', 'Poste', 'Jours', 'H. supp.', 'Brut', 'CNPS salarié', 'IRPP', 'Net à payer', 'Charges patronales', 'Coût total'],
        ...p.lines.map((l) => [l.name, l.role, l.days, l.overtime, l.total, l.cnpsEmployee, l.irpp, l.net, l.employerCharges, l.totalCost])]);
      hydrate($('#reportBody'));
    };
    setView(`<div class="toolbar"><div class="left">${monthField(month)}</div><div class="right"><button class="btn" id="exportCsv">${icon('download', 'sm')}Exporter (CSV)</button></div></div><div id="reportBody" class="grid"></div>`,
      { title: REPORT_LABEL.payroll, sub: 'Calcul selon les paramètres de paie' });
    $('#month').addEventListener('change', (ev) => render(ev.target.value).catch((err) => toast(err.message, 'error')));
    return render(month);
  }
  if (name === 'pnl') {
    const render = async (m) => {
      const p = await api(`/reports/pnl?month=${m}`);
      const cats = Object.entries(p.byCategory).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${money(v)}</td></tr>`).join('');
      $('#reportBody').innerHTML = `<div class="grid kpis">
        ${kpi('receipt', 'Produits', `<span data-count="${p.revenue}" data-unit="${esc(state.settings.currency)}">0</span>`, 'encaissements du mois')}
        ${kpi('wallet', 'Charges', `<span data-count="${p.expenses}" data-unit="${esc(state.settings.currency)}">0</span>`, 'sorties du mois', 'warn')}
        ${kpi('chart', 'Résultat', `<span data-count="${p.result}" data-unit="${esc(state.settings.currency)}">0</span>`, p.result >= 0 ? 'bénéfice' : 'perte')}</div>
        <section class="card" class="mt18"><div class="card-head"><h2>Charges par catégorie</h2></div>
        <div class="table-wrap" class="m0 p0"><table><tbody data-stagger>${cats || '<tr><td class="empty">Aucune charge ce mois-ci.</td></tr>'}</tbody></table></div></section>`;
      hydrate($('#reportBody'));
    };
    setView(`<div class="toolbar"><div class="left">${monthField(month)}</div></div><div id="reportBody"></div>`, { title: REPORT_LABEL.pnl });
    $('#month').addEventListener('change', (ev) => render(ev.target.value).catch((err) => toast(err.message, 'error')));
    return render(month);
  }
  if (name === 'cash') {
    const c = await api('/reports/cash');
    setView(`<div class="grid kpis">${c.accounts.map((a) => kpi('bank', a.account === 'caisse' ? 'Caisse' : 'Banque', `<span data-count="${a.balance}" data-unit="${esc(state.settings.currency)}">0</span>`, 'solde du compte')).join('')}
      ${kpi('bank', 'Trésorerie totale', `<span data-count="${c.total}" data-unit="${esc(state.settings.currency)}">0</span>`, 'toutes écritures')}</div>`,
    { title: REPORT_LABEL.cash });
    return undefined;
  }
  throw new Error('Rapport inconnu.');
}
function downloadCsv(name, rows) {
  const cell = (v) => { const s = String(v ?? ''); return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const url = URL.createObjectURL(new Blob([`\uFEFF${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ---------- Téléchargement authentifié (sauvegardes, exports) ---------- */
async function downloadAuthed(path, fileName) {
  const res = await fetch(`/api${path}`, { headers: { Authorization: `Bearer ${state.token}` } });
  if (!res.ok) throw new Error('Téléchargement impossible.');
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const sizeLabel = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(n / 1024))} Ko`);
const uptimeLabel = (s) => `${Math.floor(s / 86400) ? `${Math.floor(s / 86400)} j ` : ''}${String(Math.floor((s % 86400) / 3600)).padStart(2, '0')} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;

/* ---------- Administration ---------- */
async function viewAdmin(tab) {
  const level = adminLevel();
  if (!level) throw new Error('Accès refusé à l’administration.');
  const allowed = level === 'write' ? ADMIN_TABS : ADMIN_TABS.filter(([id]) => READONLY_TABS.includes(id));
  if (!allowed.some(([id]) => id === tab)) return location.replace(`#/admin/${allowed[0][0]}`);
  state.adminTab = tab;
  const label = ADMIN_TABS.find(([id]) => id === tab)[1];
  setView(`<div class="admin">
    <nav class="admin-tabs" aria-label="Rubriques d'administration">
      ${allowed.map(([id, lbl, ic]) => `<a class="${id === tab ? 'active' : ''}" href="#/admin/${id}" data-admin-tab="${id}">${icon(ic, 'sm')}<span>${esc(lbl)}</span></a>`).join('')}
    </nav>
    <div class="admin-panel" id="adminPanel"><div class="skeleton"></div></div>
  </div>`, { title: 'Administration', sub: label });
  $$('.admin-tabs a').forEach((a) => a.classList.toggle('active', a.dataset.adminTab === tab));
  const panel = $('#adminPanel');
  const renderers = { identity: tabIdentity, modules: tabModules, roles: tabRoles, users: tabUsers, sessions: tabSessions, numbering: tabNumbering,
    payroll: tabPayroll, security: tabSecurity, backups: tabBackups, system: tabSystem, audit: tabAudit };
  await renderers[tab](panel);
  panel.firstElementChild?.classList.add('enter');
  hydrate(panel);
}

const field = (label, input, hint = '') => `<label>${esc(label)}${input}${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</label>`;
const numInput = (name, value, extra = '') => `<input type="number" name="${name}" value="${esc(value)}" step="any" ${extra}>`;
const formFooter = (label = 'Enregistrer') => `<div class="full" class="row-end gap10 pt4"><button class="btn primary" type="submit">${icon('check', 'sm')}${label}</button></div>`;

async function reloadSettingsAndNav() {
  await loadMe();
}

/* Identité : nom, couleurs, logo */
async function tabIdentity(panel) {
  const s = state.settings;
  panel.innerHTML = `
    <section class="card">
      <div class="card-head"><div><h2>Identité de l’application</h2><div class="sub">Nom et couleurs visibles par tous les utilisateurs et sur les documents.</div></div></div>
      <form id="identityForm" class="field-grid">
        ${field('Nom de l’application', `<input name="appName" required maxlength="60" value="${esc(s.appName)}">`)}
        ${field('Nom commercial', `<input name="companyName" required maxlength="80" value="${esc(s.companyName)}">`)}
        ${field('Raison sociale', `<input name="legalName" maxlength="120" value="${esc(s.legalName || '')}">`)}
        ${field('Devise', `<input name="currency" required maxlength="10" value="${esc(s.currency)}">`)}
        ${field('Couleur principale', `<div class="swatch-row"><input type="color" name="primaryColor" value="${esc(s.primaryColor)}"><span class="muted small">Menu, boutons, graphiques</span></div>`)}
        ${field('Couleur d’accent', `<div class="swatch-row"><input type="color" name="accentColor" value="${esc(s.accentColor)}"><span class="muted small">Ventes et mises en avant</span></div>`)}
        <label class="full">Pied des documents <textarea name="documentFooter" rows="2" maxlength="300">${esc(s.documentFooter || '')}</textarea></label>
        ${formFooter()}
      </form>
    </section>
    <section class="card">
      <div class="card-head"><div><h2>Logo</h2><div class="sub">PNG, JPEG ou WebP, 200 Ko maximum. Affiché dans le menu, la connexion et les documents.</div></div></div>
      <div class="logo-box">
        <div class="logo-preview" id="logoPreview">${s.hasLogo ? `<img src="${logoUrl()}" alt="Logo actuel">` : icon('image')}</div>
        <div class="grow-stack">
          <label class="drop" id="dropZone" tabindex="0"><input type="file" id="logoFile" accept="image/png,image/jpeg,image/webp" class="sr-only">Glissez une image ici, ou cliquez pour la choisir</label>
          <div class="toolbar"><span class="muted small">${s.hasLogo ? 'Un logo est en place.' : 'Aucun logo : les initiales sont affichées.'}</span>
            <button class="btn danger" id="removeLogo" type="button" ${s.hasLogo ? '' : 'disabled'}>${icon('trash', 'sm')}Supprimer le logo</button></div>
        </div>
      </div>
    </section>`;
  const form = $('#identityForm', panel);
  form.elements.primaryColor.addEventListener('input', (e) => document.documentElement.style.setProperty('--primary', e.target.value));
  form.elements.accentColor.addEventListener('input', (e) => document.documentElement.style.setProperty('--accent', e.target.value));
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await api('/settings', { method: 'PUT', body: { appName: f.appName.value, companyName: f.companyName.value, legalName: f.legalName.value,
        currency: f.currency.value, primaryColor: f.primaryColor.value, accentColor: f.accentColor.value, documentFooter: f.documentFooter.value } });
      toast('Identité enregistrée');
      await reloadSettingsAndNav();
    } catch (err) { toast(err.message, 'error'); }
  });
  const sendLogo = async (file) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return toast('Format accepté : PNG, JPEG ou WebP.', 'error');
    if (file.size > 200 * 1024) return toast('Logo trop volumineux (200 Ko maximum).', 'error');
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
      reader.readAsDataURL(file);
    });
    try {
      await api('/admin/logo', { method: 'PUT', body: { data } });
      state.logoVersion = Date.now();
      toast('Logo mis à jour');
      await reloadSettingsAndNav();
    } catch (err) { toast(err.message, 'error'); }
  };
  const drop = $('#dropZone', panel);
  $('#logoFile', panel).addEventListener('change', (ev) => ev.target.files[0] && sendLogo(ev.target.files[0]));
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => e.dataTransfer.files[0] && sendLogo(e.dataTransfer.files[0]));
  $('#removeLogo', panel).addEventListener('click', async () => {
    if (!(await askConfirm('Supprimer le logo ?', 'Les initiales de l’application seront affichées à la place.', 'Supprimer', true))) return;
    await api('/admin/logo', { method: 'DELETE' });
    state.logoVersion = Date.now();
    toast('Logo supprimé');
    await reloadSettingsAndNav();
  });
}

/* Modules : activer ou désactiver */
async function tabModules(panel) {
  const mods = await api('/admin/modules');
  panel.innerHTML = `<section class="card">
    <div class="card-head"><div><h2>Modules</h2><div class="sub">Un module désactivé disparaît du menu et de toutes les routes. Ses données sont conservées.</div></div></div>
    <div class="grid three stagger" data-stagger id="modGrid">
      ${mods.map((m) => `<div class="card ${m.locked ? 'locked' : ''}" class="card soft">
        <div class="toolbar"><div class="row-center">${icon(MODULE_ICON[m.id] || 'box')}<div><strong>${esc(m.label)}</strong><div class="small muted">${m.locked ? 'Toujours actif' : m.disabled ? 'Désactivé' : 'Actif'}</div></div></div>
        <label class="switch" title="${m.locked ? 'Module verrouillé' : 'Activer ou désactiver'}"><input type="checkbox" data-mod="${m.id}" ${m.disabled ? '' : 'checked'} ${m.locked ? 'disabled' : ''}><span></span></label></div>
      </div>`).join('')}
    </div></section>`;
  $('#modGrid', panel).addEventListener('change', async () => {
    const disabled = $$('[data-mod]', panel).filter((i) => !i.checked).map((i) => i.dataset.mod);
    try {
      await api('/admin/modules', { method: 'PUT', body: { disabled } });
      toast('Modules mis à jour');
      await loadMe();
    } catch (err) { toast(err.message, 'error'); route(); }
  });
}

/* Rôles et droits */
async function tabRoles(panel) {
  const data = await api('/admin/roles');
  const levels = { none: 'Aucun', read: 'Lecture', write: 'Écriture' };
  const mods = data.modules.filter((m) => m.id !== 'dashboard');
  panel.innerHTML = `<section class="card">
    <div class="card-head"><div><h2>Rôles et droits</h2><div class="sub">Définissez, par rôle et par module, l’accès à donner. L’administrateur garde toujours tous les droits.</div></div>
      <button class="btn primary" id="saveRoles">${icon('check', 'sm')}Enregistrer les droits</button></div>
    <div class="table-wrap" class="m0 p0"><table class="matrix"><thead><tr><th>Rôle</th>${mods.map((m) => `<th>${esc(m.label)}</th>`).join('')}</tr></thead>
      <tbody data-stagger>${data.roles.map((r) => `<tr class="${r.locked ? 'locked' : ''}"><td>${esc(r.label)}${r.locked ? ' <span class="small muted">(verrouillé)</span>' : ''}</td>
        ${mods.map((m) => `<td><select data-role="${r.key}" data-mod="${m.id}" ${r.locked ? 'disabled' : ''}>${Object.entries(levels).map(([v, l]) => `<option value="${v}"${data.access[r.key][m.id] === v ? ' selected' : ''}>${l}</option>`).join('')}</select></td>`).join('')}</tr>`).join('')}</tbody></table></div>
  </section>`;
  $('#saveRoles', panel).addEventListener('click', async () => {
    const roles = {};
    for (const sel of $$('select[data-role]', panel)) {
      const role = sel.dataset.role;
      if (role === 'admin') continue;
      roles[role] ??= {};
      roles[role][sel.dataset.mod] = sel.value;
    }
    try {
      await api('/admin/roles', { method: 'PUT', body: { roles } });
      toast('Droits enregistrés');
      await loadMe();
    } catch (err) { toast(err.message, 'error'); }
  });
}

/* Utilisateurs */
async function tabUsers(panel) {
  const users = await api('/c/users');
  const roleOptions = (current) => Object.entries(ROLE_LABEL).map(([k, l]) => `<option value="${k}"${k === current ? ' selected' : ''}>${l}</option>`).join('');
  panel.innerHTML = `<section class="card">
    <div class="card-head"><div><h2>Utilisateurs</h2><div class="sub">${users.length} compte(s). Un compte désactivé ne peut plus se connecter.</div></div>
      <button class="btn primary" id="newUser">${icon('userPlus', 'sm')}Nouvel utilisateur</button></div>
    <div class="table-wrap" class="m0 p0"><table><thead><tr><th>Identifiant</th><th>Nom</th><th>Rôle</th><th>Actif</th><th></th></tr></thead>
      <tbody data-stagger id="userRows">${users.map((u) => `<tr data-id="${esc(u.id)}">
        <td><strong>${esc(u.login)}</strong></td><td>${esc(u.name)}</td>
        <td><select data-role-of class="w190">${roleOptions(u.role)}</select></td>
        <td><label class="switch"><input type="checkbox" data-active-of ${u.active === false ? '' : 'checked'}><span></span></label></td>
        <td class="actions"><div class="row-actions">
          <button class="btn ghost icon sm" data-act="password" title="Réinitialiser le mot de passe" aria-label="Réinitialiser le mot de passe">${icon('key', 'sm')}</button>
          <button class="btn ghost icon sm" data-act="sessions" title="Fermer ses sessions" aria-label="Fermer ses sessions">${icon('logout', 'sm')}</button>
          <button class="btn ghost icon sm danger" data-act="delete" title="Supprimer" aria-label="Supprimer">${icon('trash', 'sm')}</button>
        </div></td></tr>`).join('')}</tbody></table></div></section>`;
  $('#newUser', panel).addEventListener('click', () => openDialog({
    title: 'Nouvel utilisateur',
    body: `<div class="field-grid">${field('Identifiant', '<input name="login" required maxlength="40" autocomplete="off">')}
      ${field('Nom affiché', '<input name="name" required maxlength="100">')}
      ${field('Rôle', `<select name="role">${roleOptions('ventes')}</select>`)}
      ${field('Mot de passe', `<input name="password" type="password" required minlength="8" autocomplete="new-password">`, '8 caractères minimum')}</div>`,
    onSubmit: async (f) => {
      await api('/c/users', { method: 'POST', body: { login: f.login.value, name: f.name.value, role: f.role.value, password: f.password.value } });
      toast('Utilisateur créé');
      route();
    },
  }));
  $('#userRows', panel).addEventListener('change', async (ev) => {
    const row = ev.target.closest('tr[data-id]');
    if (!row) return;
    const id = row.dataset.id;
    try {
      if (ev.target.hasAttribute('data-role-of')) await api(`/c/users/${id}`, { method: 'PATCH', body: { role: ev.target.value } });
      if (ev.target.hasAttribute('data-active-of')) await api(`/c/users/${id}`, { method: 'PATCH', body: { active: ev.target.checked } });
      toast('Utilisateur mis à jour');
    } catch (err) { toast(err.message, 'error'); route(); }
  });
  $('#userRows', panel).addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-act]');
    if (!btn) return;
    const row = btn.closest('tr[data-id]');
    const u = users.find((x) => x.id === row.dataset.id);
    if (btn.dataset.act === 'password') {
      openDialog({
        title: `Nouveau mot de passe pour ${u.login}`,
        body: `<p class="muted small">Toutes les sessions de cet utilisateur seront fermées.</p>
          ${field('Nouveau mot de passe', '<input name="password" type="password" required minlength="8" autocomplete="new-password">', '8 caractères minimum')}`,
        submit: 'Réinitialiser',
        onSubmit: async (f) => { await api(`/admin/users/${u.id}/password`, { method: 'POST', body: { password: f.password.value } }); toast('Mot de passe réinitialisé'); },
      });
    }
    if (btn.dataset.act === 'sessions') {
      if (!(await askConfirm('Fermer les sessions ?', `${u.login} devra se reconnecter sur tous ses appareils.`, 'Fermer les sessions', true))) return;
      await api(`/admin/users/${u.id}/sessions`, { method: 'DELETE' });
      toast('Sessions fermées');
    }
    if (btn.dataset.act === 'delete') {
      if (!(await askConfirm('Supprimer cet utilisateur ?', `Le compte « ${u.login} » sera supprimé. Le journal conserve son historique.`, 'Supprimer', true))) return;
      try { await api(`/c/users/${u.id}`, { method: 'DELETE' }); toast('Utilisateur supprimé'); route(); } catch (err) { toast(err.message, 'error'); }
    }
  });
}

/* Sessions actives */
async function tabSessions(panel) {
  const sessions = await api('/admin/sessions');
  const render = () => {
    panel.innerHTML = `<section class="card">
      <div class="card-head"><div><h2>Sessions actives</h2><div class="sub">${sessions.length} session(s) ouverte(s)</div></div>
        <button class="btn" id="refreshSessions">${icon('refresh', 'sm')}Actualiser</button></div>
      <div class="table-wrap" class="m0 p0"><table><thead><tr><th>Utilisateur</th><th>Expire le</th><th>Session</th><th></th></tr></thead>
        <tbody data-stagger>${sessions.map((s) => `<tr><td><strong>${esc(s.login)}</strong>${s.current ? ' <span class="badge info">Vous</span>' : ''}</td>
          <td>${esc(dateTime(s.expiresAt))}</td><td><code>…${esc(s.ref)}</code></td>
          <td class="actions"><button class="btn ghost icon sm danger" data-close-session="${esc(s.ref)}" aria-label="Fermer cette session" title="Fermer cette session">${icon('x', 'sm')}</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">Aucune session active.</td></tr>'}</tbody></table></div></section>`;
    hydrate(panel);
    $('#refreshSessions', panel).addEventListener('click', () => tabSessions(panel));
    panel.querySelectorAll('[data-close-session]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/admin/sessions/${b.dataset.closeSession}`, { method: 'DELETE' });
      toast('Session fermée');
      tabSessions(panel);
    }));
  };
  render();
}

/* Numérotation et listes */
async function tabNumbering(panel) {
  const s = state.settings;
  panel.innerHTML = `<section class="card"><div class="card-head"><div><h2>Numérotation</h2><div class="sub">Préfixes des documents. Les numéros déjà émis ne changent pas.</div></div></div>
    <form id="numForm" class="field-grid">
      ${field('Préfixe des factures', `<input name="invoicePrefix" required pattern="[A-Z]{2,6}" value="${esc(s.numbering.invoicePrefix)}">`, 'Deux à six lettres majuscules. Ex. FAC → FAC-2026-0001')}
      ${field('Préfixe des commandes', `<input name="orderPrefix" required pattern="[A-Z]{2,6}" value="${esc(s.numbering.orderPrefix)}">`, 'Ex. CMD → CMD-2026-0001')}
      <div class="full"></div>
      <div class="card-head full" class="m0"><div><h2>Listes de valeurs</h2><div class="sub">Une valeur par ligne. Utilisées dans les formulaires.</div></div></div>
      ${field('Modes de paiement', `<textarea name="paymentMethods" rows="6" class="list-editor">${esc(s.lists.paymentMethods.join('\n'))}</textarea>`)}
      ${field('Unités de stock', `<textarea name="units" rows="6" class="list-editor">${esc(s.lists.units.join('\n'))}</textarea>`)}
      ${formFooter()}
    </form></section>`;
  $('#numForm', panel).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const lines = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean);
    try {
      await api('/settings', { method: 'PUT', body: {
        numbering: { invoicePrefix: f.invoicePrefix.value.toUpperCase(), orderPrefix: f.orderPrefix.value.toUpperCase() },
        lists: { paymentMethods: lines(f.paymentMethods.value), units: lines(f.units.value) },
      } });
      toast('Numérotation et listes enregistrées');
      await reloadSettingsAndNav();
    } catch (err) { toast(err.message, 'error'); }
  });
}

/* Paie et fiscalité */
async function tabPayroll(panel) {
  const s = state.settings;
  const p = s.payroll;
  const brackets = p.irppBrackets.map((t) => `${t.upTo === null ? '' : t.upTo};${t.rate}`).join('\n');
  panel.innerHTML = `<section class="card"><div class="card-head"><div><h2>Paie et fiscalité</h2><div class="sub">Taux à faire valider par votre expert-comptable à chaque changement de loi de finances.</div></div></div>
    <form id="payForm" class="field-grid">
      ${field('TVA (%)', numInput('taxRate', s.taxRate, 'min="0" max="100" step="0.01"'))}
      ${field('Majoration des heures supplémentaires', numInput('overtimeMultiplier', s.overtimeMultiplier, 'min="1" max="3" step="0.05"'))}
      ${field('CNPS salarié : vieillesse (%)', numInput('cnpsEmployeePension', p.cnpsEmployeePension, 'min="0" max="100" step="0.01"'))}
      ${field('CNPS patronal : vieillesse (%)', numInput('cnpsEmployerPension', p.cnpsEmployerPension, 'min="0" max="100" step="0.01"'))}
      ${field('CNPS patronal : allocations familiales (%)', numInput('cnpsFamilyAllowance', p.cnpsFamilyAllowance, 'min="0" max="100" step="0.01"'))}
      ${field('CNPS patronal : risques professionnels (%)', numInput('cnpsOccupationalRisk', p.cnpsOccupationalRisk, 'min="0" max="100" step="0.01"'))}
      ${field('Plafond mensuel CNPS (FCFA)', numInput('cnpsCeiling', p.cnpsCeiling, 'min="1" step="1"'))}
      <label class="full">Barème IRPP
        <textarea name="irppBrackets" rows="6" class="list-editor">${esc(brackets)}</textarea>
        <span class="hint">Une tranche par ligne : « seuil supérieur ; taux (%) ». Laisser le seuil vide pour la dernière tranche. Ex. 500000;10</span></label>
      <label class="check full"><input name="verified" type="checkbox" ${p.verified ? 'checked' : ''}> Ces taux ont été vérifiés par l’expert-comptable</label>
      ${formFooter()}
    </form></section>`;
  $('#payForm', panel).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const irppBrackets = f.irppBrackets.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const [upTo, rate] = l.split(';').map((x) => x.trim());
      return { upTo: upTo ? Number(upTo) : null, rate: Number(rate) };
    });
    try {
      await api('/settings', { method: 'PUT', body: {
        taxRate: Number(f.taxRate.value), overtimeMultiplier: Number(f.overtimeMultiplier.value),
        payroll: { cnpsEmployeePension: Number(f.cnpsEmployeePension.value), cnpsEmployerPension: Number(f.cnpsEmployerPension.value),
          cnpsFamilyAllowance: Number(f.cnpsFamilyAllowance.value), cnpsOccupationalRisk: Number(f.cnpsOccupationalRisk.value),
          cnpsCeiling: Number(f.cnpsCeiling.value), irppBrackets, verified: f.verified.checked },
      } });
      toast('Paie et fiscalité enregistrées');
      await reloadSettingsAndNav();
    } catch (err) { toast(err.message, 'error'); }
  });
}

/* Sécurité et maintenance */
async function tabSecurity(panel) {
  const s = state.settings;
  panel.innerHTML = `<section class="card"><div class="card-head"><div><h2>Sécurité</h2><div class="sub">Durée des sessions et règles des mots de passe.</div></div></div>
    <form id="secForm" class="field-grid">
      ${field('Durée d’une session (heures)', numInput('sessionHours', s.security.sessionHours, 'min="1" max="168" step="1"'))}
      ${field('Longueur minimale des mots de passe', numInput('minPasswordLength', s.security.minPasswordLength, 'min="8" max="64" step="1"'))}
      ${formFooter()}
    </form></section>
    <section class="card"><div class="card-head"><div><h2>Mode maintenance</h2><div class="sub">Quand il est actif, seul l’administrateur peut se connecter.</div></div>
      <label class="switch"><input type="checkbox" id="mtOn" ${s.maintenance.enabled ? 'checked' : ''}><span></span></label></div>
      <form id="mtForm" class="stack"><label>Message affiché aux utilisateurs<textarea name="message" rows="2" maxlength="200">${esc(s.maintenance.message)}</textarea></label>
      <div class="row-end"><button class="btn primary" type="submit">${icon('check', 'sm')}Enregistrer le message</button></div></form></section>`;
  $('#secForm', panel).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    try {
      await api('/settings', { method: 'PUT', body: { security: { sessionHours: Number(f.sessionHours.value), minPasswordLength: Number(f.minPasswordLength.value) } } });
      toast('Sécurité enregistrée');
      await reloadSettingsAndNav();
    } catch (err) { toast(err.message, 'error'); }
  });
  const saveMaintenance = async (enabled, message) => {
    try {
      await api('/settings', { method: 'PUT', body: { maintenance: { enabled, message } } });
      toast(enabled ? 'Mode maintenance activé' : 'Mode maintenance désactivé');
      await reloadSettingsAndNav();
    } catch (err) { toast(err.message, 'error'); }
  };
  $('#mtOn', panel).addEventListener('change', (ev) => saveMaintenance(ev.target.checked, $('#mtForm textarea', panel).value));
  $('#mtForm', panel).addEventListener('submit', (ev) => { ev.preventDefault(); saveMaintenance($('#mtOn', panel).checked, ev.target.message.value); });
}

/* Sauvegardes */
async function tabBackups(panel) {
  const list = await api('/admin/backups');
  panel.innerHTML = `<section class="card"><div class="card-head"><div><h2>Sauvegardes de la base</h2><div class="sub">Une copie automatique est créée chaque jour. Téléchargez-en une et conservez-la hors du serveur.</div></div>
      <button class="btn primary" id="makeBackup">${icon('database', 'sm')}Créer une sauvegarde</button></div>
    <div class="table-wrap" class="m0 p0"><table><thead><tr><th>Fichier</th><th>Date</th><th class="num">Taille</th><th></th></tr></thead>
      <tbody data-stagger>${list.map((b) => `<tr><td><code>${esc(b.name)}</code></td><td>${esc(dateTime(b.createdAt))}</td><td class="num">${sizeLabel(b.size)}</td>
        <td class="actions"><button class="btn ghost icon sm" data-dl="${esc(b.name)}" aria-label="Télécharger" title="Télécharger">${icon('download', 'sm')}</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">Aucune sauvegarde.</td></tr>'}</tbody></table></div></section>`;
  $('#makeBackup', panel).addEventListener('click', async () => {
    try { await api('/admin/backups', { method: 'POST' }); toast('Sauvegarde créée'); tabBackups(panel); } catch (err) { toast(err.message, 'error'); }
  });
  panel.querySelectorAll('[data-dl]').forEach((b) => b.addEventListener('click', () => downloadAuthed(`/admin/backups/${b.dataset.dl}`, b.dataset.dl).catch((err) => toast(err.message, 'error'))));
  hydrate(panel);
}

/* Système */
async function tabSystem(panel) {
  const s = await api('/admin/system');
  const records = Object.entries(s.records).sort((a, b) => b[1] - a[1]);
  panel.innerHTML = `<section class="card"><div class="card-head"><h2>État du système</h2></div>
    <div class="kv stagger" data-stagger>
      <div><span class="small muted">Version</span><b>${esc(s.version)}</b></div>
      <div><span class="small muted">Mode</span><b>${esc(s.mode === 'demo' ? 'Démonstration' : 'Production')}</b></div>
      <div><span class="small muted">Disponibilité</span><b>${esc(uptimeLabel(s.uptimeSeconds))}</b></div>
      <div><span class="small muted">Base de données</span><b>${s.databaseBytes ? sizeLabel(s.databaseBytes) : '—'}</b></div>
      <div><span class="small muted">Sauvegardes</span><b>${s.backups}</b></div>
      <div><span class="small muted">Node.js</span><b>${esc(s.nodeVersion)}</b></div>
    </div></section>
    <section class="card"><div class="card-head"><h2>Enregistrements par collection</h2></div>
      <div class="table-wrap" class="m0 p0"><table><thead><tr><th>Collection</th><th class="num">Nombre</th></tr></thead>
      <tbody data-stagger>${records.map(([k, v]) => `<tr><td>${esc(state.meta.flatMap((m) => m.collections).find((c) => c.name === k)?.label || k)}</td><td class="num">${v}</td></tr>`).join('')}</tbody></table></div></section>`;
}

/* Journal filtrable */
async function tabAudit(panel) {
  const f = state.auditFilters;
  const collections = state.meta.flatMap((m) => m.collections);
  const query = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
  const entries = await api(`/audit?${query}`);
  panel.innerHTML = `<section class="card">
    <form id="auditForm" class="field-grid" class="audit-form">
      ${field('Recherche', `<input name="q" value="${esc(f.q || '')}" placeholder="Texte libre">`)}
      ${field('Utilisateur', `<input name="actor" value="${esc(f.actor || '')}">`)}
      ${field('Action contient', `<input name="action" value="${esc(f.action || '')}" placeholder="ex. confirmation">`)}
      ${field('Collection', `<select name="collection"><option value="">Toutes</option>${collections.map((c) => `<option value="${c.name}"${f.collection === c.name ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select>`)}
      ${field('Du', `<input type="date" name="from" value="${esc(f.from || '')}">`)}
      ${field('Au', `<input type="date" name="to" value="${esc(f.to || '')}">`)}
      <div class="row-8"><button class="btn primary" type="submit">${icon('search', 'sm')}Filtrer</button>
        <button class="btn" type="button" id="auditCsv">${icon('download', 'sm')}CSV</button></div>
    </form></section>
    <section class="card" class="p0"><div class="table-wrap" class="m0 p0"><table>
      <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Collection</th><th>Détail</th></tr></thead>
      <tbody data-stagger>${entries.map((e) => `<tr><td>${esc(dateTime(e.at))}</td><td>${esc(e.actor)}</td><td>${esc(e.action)}</td>
        <td>${esc(collections.find((c) => c.name === e.collection)?.label || e.collection || '—')}</td><td class="wrap">${esc(e.summary || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Aucune entrée pour ces critères.</td></tr>'}</tbody></table></div></section>`;
  $('#auditForm', panel).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fd = new FormData(ev.target);
    state.auditFilters = Object.fromEntries([...fd.entries()].map(([k, v]) => [k, String(v).trim()]));
    tabAudit(panel);
  });
  $('#auditCsv', panel).addEventListener('click', () => downloadCsv('journal.csv', [['Date', 'Utilisateur', 'Action', 'Collection', 'Détail'],
    ...entries.map((e) => [dateTime(e.at), e.actor, e.action, e.collection || '', e.summary || ''])]));
  hydrate(panel);
}

/* ---------- Démarrage ---------- */
document.addEventListener('keydown', (ev) => {
  if (ev.key === '/' && !/input|textarea|select/i.test(document.activeElement?.tagName || '')) {
    const search = $('#filter');
    if (search) { ev.preventDefault(); search.focus(); }
  }
});

async function boot() {
  let health;
  try {
    health = await fetch('/api/health').then((r) => r.json());
  } catch {
    $('#boot').innerHTML = '<div class="auth-card"><h1>Serveur injoignable</h1><p class="muted">Vérifiez votre connexion puis rechargez la page.</p></div>';
    return;
  }
  state.mode = health.mode;
  const saved = localStorage.getItem('pilotis.theme');
  if (saved) document.documentElement.dataset.theme = saved;
  state.branding = await fetch('/api/branding').then((r) => r.json()).catch(() => ({ appName: 'Pilotis', primaryColor: '#0f5c4f', accentColor: '#c8842a', hasLogo: false }));
  applyBranding(state.branding);
  if (!health.configured) return renderSetup();
  if (state.token) {
    try {
      await loadMe();
      return undefined;
    } catch (err) {
      if (state.token !== null) renderLogin(err.message);
      return undefined;
    }
  }
  return renderLogin();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
boot();
