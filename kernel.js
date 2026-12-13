import { RuleError } from './errors.js';
import { validate } from './schema.js';
import { createRepo } from './repo.js';
import { todayKey } from './dates.js';

const LEVEL = { none: 0, read: 1, write: 2 };
const ROLE_KEYS = ['admin', 'direction', 'rh', 'stock', 'ventes', 'achats', 'caissier', 'lecture'];
/* Paramètres par défaut pour le Cameroun. Les taux de paie sont à VALIDER avant usage réel
   (voir docs/CAMEROUN.md) : ils peuvent changer par loi de finances. */
const SETTINGS_DEFAULTS = {
  companyName: 'Mon entreprise', legalName: '', currency: 'FCFA', country: 'Cameroun',
  appName: 'Pilotis', primaryColor: '#0f5c4f', accentColor: '#c8842a', hasLogo: false,
  documentFooter: '',
  taxRate: 19.25,
  overtimeMultiplier: 1.5,
  numbering: { invoicePrefix: 'FAC', orderPrefix: 'CMD' },
  lists: {
    paymentMethods: ['Espèces', 'Orange Money', 'MTN MoMo', 'Virement', 'Chèque'],
    units: ['pièce', 'kg', 'litre', 'carton', 'boîte'],
  },
  disabledModules: [],
  roles: {},
  security: { sessionHours: 12, minPasswordLength: 8 },
  maintenance: { enabled: false, message: 'Maintenance en cours. Merci de patienter.' },
  payroll: {
    cnpsEmployeePension: 4.2,
    cnpsEmployerPension: 4.2,
    cnpsFamilyAllowance: 7,
    cnpsOccupationalRisk: 1.75,
    cnpsCeiling: 750000,
    irppBrackets: [],
    verified: false,
  },
};

const HEX = /^#[0-9a-fA-F]{6}$/;
const PREFIX = /^[A-Z]{2,6}$/;

/* Valide les paramètres modifiables. `moduleIds` sert à refuser les modules inconnus. */
export function validateSettings(values, moduleIds = []) {
  const out = { ...values };
  const fail = (msg) => {
    throw new RuleError(msg, 422);
  };
  const pct = (v, label, max = 100) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > max) fail(`${label} : valeur entre 0 et ${max}.`);
    return n;
  };
  if ('appName' in out) {
    const v = String(out.appName ?? '').trim();
    if (!v || v.length > 60) fail('Nom de l’application : 1 à 60 caractères.');
    out.appName = v;
  }
  for (const key of ['primaryColor', 'accentColor']) {
    if (key in out && !HEX.test(out[key])) fail('Couleur : format #RRGGBB attendu.');
  }
  if ('documentFooter' in out && String(out.documentFooter).length > 300) fail('Pied de document : 300 caractères maximum.');
  if ('taxRate' in out) out.taxRate = pct(out.taxRate, 'TVA');
  if ('overtimeMultiplier' in out) {
    const n = Number(out.overtimeMultiplier);
    if (!(n >= 1 && n <= 3)) fail('Majoration des heures supplémentaires : entre 1 et 3.');
    out.overtimeMultiplier = n;
  }
  if ('currency' in out && !String(out.currency).trim()) fail('Devise obligatoire.');
  if (out.numbering) {
    const n = out.numbering;
    for (const key of ['invoicePrefix', 'orderPrefix']) {
      if (key in n && !PREFIX.test(n[key])) fail('Préfixe de numérotation : 2 à 6 lettres majuscules.');
    }
    out.numbering = { invoicePrefix: n.invoicePrefix ?? 'FAC', orderPrefix: n.orderPrefix ?? 'CMD' };
  }
  if (out.lists) {
    const cleanList = (arr, label) => {
      if (!Array.isArray(arr) || !arr.length || arr.length > 50) fail(`${label} : entre 1 et 50 valeurs.`);
      const values = arr.map((v) => String(v).trim()).filter(Boolean);
      if (values.some((v) => v.length > 40)) fail(`${label} : 40 caractères maximum par valeur.`);
      return [...new Set(values)];
    };
    out.lists = {
      paymentMethods: cleanList(out.lists.paymentMethods, 'Modes de paiement'),
      units: cleanList(out.lists.units, 'Unités'),
    };
  }
  if (out.disabledModules) {
    if (!Array.isArray(out.disabledModules)) fail('Modules désactivés : liste attendue.');
    for (const id of out.disabledModules) {
      if (!moduleIds.includes(id)) fail(`Module inconnu : ${id}.`);
      if (id === 'administration' || id === 'dashboard') fail(`Le module « ${id} » ne peut pas être désactivé.`);
    }
    out.disabledModules = [...new Set(out.disabledModules)];
  }
  if (out.roles) {
    const clean = {};
    for (const [role, access] of Object.entries(out.roles)) {
      if (!ROLE_KEYS.includes(role) || role === 'admin') fail(`Rôle non modifiable : ${role}.`);
      clean[role] = {};
      for (const [mod, level] of Object.entries(access || {})) {
        if (!moduleIds.includes(mod) || mod === 'administration') fail(`Module inconnu pour le rôle ${role} : ${mod}.`);
        if (!['none', 'read', 'write'].includes(level)) fail('Niveau d’accès : none, read ou write.');
        clean[role][mod] = level;
      }
    }
    out.roles = clean;
  }
  if (out.security) {
    const sh = Number(out.security.sessionHours);
    const pl = Number(out.security.minPasswordLength);
    if (!(sh >= 1 && sh <= 168)) fail('Durée de session : entre 1 et 168 heures.');
    if (!(pl >= 8 && pl <= 64)) fail('Mot de passe minimum : entre 8 et 64 caractères.');
    out.security = { sessionHours: sh, minPasswordLength: pl };
  }
  if (out.maintenance) {
    const message = String(out.maintenance.message ?? '').slice(0, 200);
    out.maintenance = { enabled: Boolean(out.maintenance.enabled), message };
  }
  if (out.payroll) {
    const p = out.payroll;
    const next = {
      cnpsEmployeePension: pct(p.cnpsEmployeePension, 'CNPS salarié (vieillesse)'),
      cnpsEmployerPension: pct(p.cnpsEmployerPension, 'CNPS patronal (vieillesse)'),
      cnpsFamilyAllowance: pct(p.cnpsFamilyAllowance, 'CNPS allocations familiales'),
      cnpsOccupationalRisk: pct(p.cnpsOccupationalRisk, 'CNPS risques professionnels'),
      cnpsCeiling: Number(p.cnpsCeiling),
      irppBrackets: [],
      verified: Boolean(p.verified),
    };
    if (!(next.cnpsCeiling > 0)) fail('Plafond CNPS : montant positif attendu.');
    let previous = 0;
    for (const t of p.irppBrackets || []) {
      const upTo = t.upTo === null || t.upTo === '' || t.upTo === undefined ? null : Number(t.upTo);
      const rate = pct(t.rate, 'Taux IRPP');
      if (upTo !== null && !(upTo > previous)) fail('Tranches IRPP : les seuils doivent croître.');
      next.irppBrackets.push({ upTo, rate });
      if (upTo !== null) previous = upTo;
    }
    out.payroll = next;
  }
  return out;
}

export function createKernel({ db, modules, roles }) {
  const repo = createRepo(db);
  const collections = {};
  const reports = {};
  for (const mod of modules) {
    for (const [name, def] of Object.entries(mod.collections || {})) {
      collections[name] = { mod, def: { name, ...def }, hooks: mod.hooks?.[name] || {} };
    }
    for (const [name, fn] of Object.entries(mod.reports || {})) reports[name] = { mod, fn };
  }
  let depth = 0;

  /* ----- transactions : une requête = une transaction atomique ----- */
  function tx(fn) {
    if (depth > 0) return fn();
    db.exec('BEGIN IMMEDIATE');
    depth += 1;
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      if (/ux_|UNIQUE constraint/.test(err.message)) throw new RuleError('Doublon : cet élément existe déjà.', 409);
      throw err;
    } finally {
      depth -= 1;
    }
  }

  /* ----- réglages (clé/valeur) ----- */
  const readSettings = () => {
    const row = db.prepare("SELECT value FROM kv WHERE key = 'settings'").get();
    return { ...SETTINGS_DEFAULTS, ...(row ? JSON.parse(row.value) : {}) };
  };
  const writeSettings = (values) => {
    const next = { ...readSettings(), ...validateSettings(values, modules.map((m) => m.id)) };
    db.prepare(`INSERT INTO kv (key, value) VALUES ('settings', ?)
      ON CONFLICT (key) DO UPDATE SET value = excluded.value`).run(JSON.stringify(next));
    return next;
  };

  /* ----- permissions ----- */
  const levelOf = (user, moduleId) => {
    const settings = readSettings();
    if (moduleId !== 'administration' && moduleId !== 'dashboard' && settings.disabledModules.includes(moduleId)) return LEVEL.none;
    const base = roles[user?.role] || {};
    const custom = (settings.roles || {})[user?.role] || {};
    const map = { ...base, ...custom };
    const granted = map[moduleId] ?? map['*'] ?? 'none';
    if (moduleId === 'dashboard' && granted === 'none') return LEVEL.read;
    return LEVEL[granted];
  };
  const requireLevel = (user, mod, need) => {
    if (levelOf(user, mod.id) < LEVEL[need]) throw new RuleError('Accès refusé à ce module.', 403);
  };
  const entryOf = (c) => {
    const entry = collections[c];
    if (!entry) throw new RuleError('Collection inconnue.', 404);
    return entry;
  };

  /* ----- journal ----- */
  const audit = (actor, action, collection, recordId, summary = '') => {
    db.prepare('INSERT INTO audit (at, actor, action, collection, record_id, summary) VALUES (?, ?, ?, ?, ?, ?)')
      .run(new Date().toISOString(), actor, action, collection ?? null, recordId == null ? null : String(recordId), String(summary).slice(0, 300));
  };

  const summaryOf = (def, rec) => String(rec[def.title] ?? rec.name ?? rec.number ?? rec.id ?? '').slice(0, 120);

  /* Champs prêts à valider : les listes (`list`) prennent les valeurs des paramètres. */
  const fieldsOf = (def) => {
    const lists = readSettings().lists;
    return def.fields.map((f) => (f.list ? { ...f, options: lists[f.list] } : f));
  };

  /* ----- références : chaque identifiant lié doit exister ----- */
  function checkRefs(def, data) {
    for (const f of def.fields) {
      if (f.type === 'ref' && data[f.key] != null && !repo.get(f.ref, data[f.key])) {
        throw new RuleError(`${f.label} : élément introuvable.`, 422);
      }
      if (f.type === 'lines') {
        for (const lf of f.lineFields || []) {
          if (lf.type !== 'ref') continue;
          for (const line of data[f.key] || []) {
            if (line[lf.key] != null && !repo.get(lf.ref, line[lf.key])) {
              throw new RuleError(`${lf.label} : article introuvable.`, 422);
            }
          }
        }
      }
    }
  }

  /* ----- écritures ----- */
  function insertRecord(ctx, c, input) {
    const { def, hooks } = entryOf(c);
    let data = validate(fieldsOf(def), input);
    checkRefs(def, data);
    let id;
    if (def.idFrom) id = def.idFrom(data);
    else if (def.number) {
      const year = new Date().getFullYear();
      const prefix = def.number.setting ? readSettings().numbering[def.number.setting] : def.number.prefix;
      const seq = repo.nextSequence(`${prefix}-${year}`);
      id = `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
    } else id = String(repo.nextSequence(`seq:${c}`));
    if (def.upsert && repo.get(c, id)) return updateRecord(ctx, c, id, input);
    if (def.number) data.number = id;
    if (hooks.beforeSave) data = hooks.beforeSave(ctx, data, null, id) ?? data;
    repo.put(c, id, data, new Date().toISOString());
    const rec = repo.get(c, id);
    audit(ctx.actor, 'création', c, id, summaryOf(def, rec));
    hooks.afterCreate?.(ctx, rec);
    return repo.get(c, id);
  }

  function updateRecord(ctx, c, id, input) {
    const { def, hooks } = entryOf(c);
    const prev = repo.get(c, id);
    if (!prev) throw new RuleError('Élément introuvable.', 404);
    if (def.updatable === false) throw new RuleError('Cet enregistrement ne peut pas être modifié.', 409);
    const allowed = typeof def.updatable === 'function' ? def.updatable(prev) : null;
    if (allowed) {
      for (const k of Object.keys(input || {})) {
        if (!allowed.includes(k) && JSON.stringify(input[k]) !== JSON.stringify(prev[k])) {
          throw new RuleError(`Champ non modifiable à ce stade : ${k}.`, 409);
        }
      }
    }
    const { id: _ignored, ...stored } = prev;
    let data = { ...stored, ...validate(fieldsOf(def), input, { partial: true }) };
    checkRefs(def, data);
    if (hooks.beforeSave) data = hooks.beforeSave(ctx, data, prev, id) ?? data;
    repo.put(c, id, data, new Date().toISOString());
    const rec = repo.get(c, id);
    audit(ctx.actor, 'modification', c, id, summaryOf(def, rec));
    hooks.afterUpdate?.(ctx, rec, prev);
    return repo.get(c, id);
  }

  function removeRecord(ctx, c, id) {
    const { def, hooks } = entryOf(c);
    const rec = repo.get(c, id);
    if (!rec) throw new RuleError('Élément introuvable.', 404);
    if (def.deletable === false) throw new RuleError('Suppression impossible : conservez cet historique.', 409);
    hooks.canDelete?.(ctx, rec);
    repo.remove(c, id);
    audit(ctx.actor, 'suppression', c, id, summaryOf(def, rec));
  }

  function runAction(ctx, c, id, name, params) {
    const { hooks } = entryOf(c);
    const rec = repo.get(c, id);
    if (!rec) throw new RuleError('Élément introuvable.', 404);
    const fn = hooks.actions?.[name];
    if (!fn) throw new RuleError('Action inconnue.', 404);
    fn(ctx, rec, params || {});
    audit(ctx.actor, `action : ${name}`, c, id);
    return repo.get(c, id);
  }

  /* Vue : champs calculés par le module, champs secrets retirés. */
  function view(ctx, c, rec) {
    const { def, hooks } = entryOf(c);
    const out = { ...rec };
    for (const k of def.secret || []) delete out[k];
    return { ...out, ...(hooks.enrich?.(ctx, rec) || {}) };
  }

  /* Contexte passé aux hooks des modules : accès aux données et écritures système. */
  function makeCtx(user) {
    const ctx = {
      actor: user?.login || 'système',
      user,
      today: todayKey(),
      settings: readSettings,
      get: (c, id) => repo.get(c, id),
      list: (c) => repo.list(c),
      insert: (c, input) => insertRecord(ctx, c, input),
      update: (c, id, input) => updateRecord(ctx, c, id, input),
      setField: (c, id, fields) => {
        const rec = repo.get(c, id);
        repo.put(c, id, { ...rec, ...fields, id: undefined }, new Date().toISOString());
        return repo.get(c, id);
      },
      audit: (action, c, id, summary) => audit(ctx.actor, action, c, id, summary),
      report: (name, params) => reports[name].fn(ctx, params || {}),
      recentAudit: (n = 8) => db.prepare('SELECT at, actor, action, summary FROM audit ORDER BY id DESC LIMIT ?').all(n),
    };
    return ctx;
  }

  /* ----- API publique : toujours liée à un utilisateur (ou au système) ----- */
  function as(user) {
    const ctx = makeCtx(user);
    return {
      user,
      list(c) {
        const { mod } = entryOf(c);
        requireLevel(user, mod, 'read');
        return repo.list(c).map((r) => view(ctx, c, r));
      },
      get(c, id) {
        const { mod } = entryOf(c);
        requireLevel(user, mod, 'read');
        const rec = repo.get(c, id);
        if (!rec) throw new RuleError('Élément introuvable.', 404);
        return view(ctx, c, rec);
      },
      create: (c, input) => tx(() => {
        requireLevel(user, entryOf(c).mod, 'write');
        return view(ctx, c, insertRecord(ctx, c, input));
      }),
      update: (c, id, input) => tx(() => {
        requireLevel(user, entryOf(c).mod, 'write');
        return view(ctx, c, updateRecord(ctx, c, id, input));
      }),
      remove: (c, id) => tx(() => {
        requireLevel(user, entryOf(c).mod, 'write');
        removeRecord(ctx, c, id);
      }),
      action: (c, id, name, params) => tx(() => {
        requireLevel(user, entryOf(c).mod, 'write');
        return view(ctx, c, runAction(ctx, c, id, name, params));
      }),
      report(name, params) {
        const r = reports[name];
        if (!r) throw new RuleError('Rapport inconnu.', 404);
        requireLevel(user, r.mod, 'read');
        return r.fn(ctx, params || {});
      },
      audit: (filters = {}) => {
        requireLevel(user, modules.find((m) => m.id === 'administration'), 'read');
        const where = [];
        const args = [];
        if (filters.actor) { where.push('actor = ?'); args.push(filters.actor); }
        if (filters.action) { where.push('action LIKE ?'); args.push(`%${filters.action}%`); }
        if (filters.collection) { where.push('collection = ?'); args.push(filters.collection); }
        if (filters.from) { where.push('at >= ?'); args.push(filters.from); }
        if (filters.to) { where.push('at <= ?'); args.push(`${filters.to}T23:59:59.999Z`); }
        if (filters.q) { where.push('(summary LIKE ? OR action LIKE ? OR actor LIKE ?)'); args.push(`%${filters.q}%`, `%${filters.q}%`, `%${filters.q}%`); }
        const sql = `SELECT id, at, actor, action, collection, record_id, summary FROM audit${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY id DESC LIMIT ?`;
        return db.prepare(sql).all(...args, Math.min(Number(filters.limit) || 200, 1000));
      },
      settings: () => readSettings(),
      assertAdmin: (level = 'write') => requireLevel(user, modules.find((m) => m.id === 'administration'), level),
      effectiveRoles: () => effectiveRoles(),
      modulesStatus: () => {
        const disabled = readSettings().disabledModules;
        return modules.map((m) => ({ id: m.id, label: m.label, icon: m.icon, locked: m.id === 'administration' || m.id === 'dashboard', disabled: disabled.includes(m.id) }));
      },
      setSettings(values) {
        requireLevel(user, modules.find((m) => m.id === 'administration'), 'write');
        return tx(() => writeSettings(values));
      },
    };
  }

  /* Logo de l'application : stocké dans les réglages, servi publiquement (image seulement). */
  const logoApi = {
    get: () => { const row = db.prepare("SELECT value FROM kv WHERE key = 'logo'").get(); return row ? JSON.parse(row.value) : null; },
    set(mime, data) {
      db.prepare(`INSERT INTO kv (key, value) VALUES ('logo', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`)
        .run(JSON.stringify({ mime, data }));
      writeSettings({ hasLogo: true });
    },
    remove() {
      db.prepare("DELETE FROM kv WHERE key = 'logo'").run();
      writeSettings({ hasLogo: false });
    },
  };

  /* Matrice des droits effective (défauts + personnalisations), pour l'écran d'administration. */
  function effectiveRoles() {
    const settings = readSettings();
    const out = {};
    for (const role of ROLE_KEYS) {
      out[role] = {};
      for (const m of modules) {
        const map = { ...(roles[role] || {}), ...((settings.roles || {})[role] || {}) };
        const level = map[m.id] ?? map['*'] ?? 'none';
        out[role][m.id] = level;
      }
    }
    return out;
  }

  /* Description de l'interface : ce que chaque utilisateur peut voir et faire. */
  function meta(user) {
    return modules
      .filter((m) => levelOf(user, m.id) >= LEVEL.read)
      .map((m) => ({
        id: m.id,
        label: m.label,
        icon: m.icon,
        level: levelOf(user, m.id) === LEVEL.write ? 'write' : 'read',
        reports: Object.keys(m.reports || {}),
        collections: Object.entries(m.collections || {}).map(([name, def]) => ({
          name,
          label: def.label,
          singular: def.singular,
          title: def.title,
          help: def.help || '',
          columns: def.columns,
          fields: fieldsOf(def).map(({ key, label, type, required, options, ref, min, max, computed, lineFields }) => ({
            key, label, type, required: Boolean(required), options, ref, min, max, computed: Boolean(computed),
            lineFields: lineFields?.map(({ key: k, label: l, type: t, required: r, ref: rf, min: mn, max: mx }) => ({
              key: k, label: l, type: t, required: Boolean(r), ref: rf, min: mn, max: mx,
            })),
          })),
          actions: def.actions || [],
          creatable: def.creatable !== false,
          deletable: def.deletable !== false,
          updatable: def.updatable !== false,
        })),
      }));
  }

  /* Authentification : mot de passe vérifié, jamais renvoyé. */
  function findUser(login) {
    const wanted = String(login || '').trim().toLowerCase();
    return repo.list('users').find((u) => u.login.toLowerCase() === wanted) || null;
  }

  return {
    as, meta, tx, findUser, readSettings, writeSettings, collections, repo, db, modules, roles, logo: logoApi,
    system: () => makeCtx({ login: 'système', role: 'admin' }),
    runSystem: (fn) => tx(() => fn(makeCtx({ login: 'système', role: 'admin' }))),
    audit: (actor, action, c, id, summary) => audit(actor, action, c, id, summary),
  };
}
