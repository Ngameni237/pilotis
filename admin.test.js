import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/index.js';

const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'pilotis-admin-'));
let app;
let base;
let admin;

const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

async function call(method, p, body, token = admin) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const ct = res.headers.get('content-type') || '';
  const data = res.status === 204 ? null : ct.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
  return { status: res.status, data, headers: res.headers };
}
const login = async (login_, password) => (await call('POST', '/api/login', { login: login_, password }, null));

before(async () => {
  app = await createApp({ dbFile: path.join(DIR, 'a.db'), mode: 'production', backupDir: path.join(DIR, 'sauvegardes') });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${app.server.address().port}`;
  const setup = await call('POST', '/api/setup', {
    company: { companyName: 'Atelier Douala', legalName: 'Atelier SARL', currency: 'FCFA' },
    admin: { login: 'admin', name: 'Administrateur', password: 'motdepasse-admin' },
  }, null);
  admin = setup.data.token;
});
after(async () => {
  await new Promise((r) => app.server.close(r));
  app.db.close();
  fs.rmSync(DIR, { recursive: true, force: true });
});

test('identité : nom et couleurs modifiables, valeurs invalides refusées', async () => {
  const bad = await call('PUT', '/api/settings', { primaryColor: 'rouge' });
  assert.equal(bad.status, 422);
  const ok = await call('PUT', '/api/settings', { appName: 'Atelier Pilote', primaryColor: '#1d4ed8', accentColor: '#f59e0b', documentFooter: 'Merci de votre confiance' });
  assert.equal(ok.status, 200);
  const branding = await (await fetch(`${base}/api/branding`)).json();
  assert.equal(branding.appName, 'Atelier Pilote');
  assert.equal(branding.primaryColor, '#1d4ed8');
  assert.equal(branding.hasLogo, false);
});

test('logo : PNG accepté, SVG et faux PNG refusés, suppression', async () => {
  assert.equal((await call('GET', '/api/branding/logo', undefined, null)).status, 404);
  const png = await call('PUT', '/api/admin/logo', { data: PNG_1PX.toString('base64') });
  assert.equal(png.status, 200);
  const served = await call('GET', '/api/branding/logo', undefined, null);
  assert.equal(served.status, 200);
  assert.equal(served.headers.get('content-type'), 'image/png');
  assert.ok(served.data.equals(PNG_1PX));
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  assert.equal((await call('PUT', '/api/admin/logo', { data: svg.toString('base64') })).status, 422, 'SVG refusé');
  assert.equal((await call('PUT', '/api/admin/logo', { data: Buffer.from('pas une image').toString('base64') })).status, 422, 'faux PNG refusé');
  assert.equal((await call('DELETE', '/api/admin/logo')).status, 204);
  assert.equal((await call('GET', '/api/branding/logo', undefined, null)).status, 404);
});

test('utilisateurs : création, désactivation, révocation, réinitialisation', async () => {
  const created = await call('POST', '/api/c/users', { login: 'vente1', name: 'Vendeur', role: 'ventes', password: 'motdepasse-vente' });
  assert.equal(created.status, 201);
  const vente = await login('vente1', 'motdepasse-vente');
  assert.equal(vente.status, 200);
  assert.equal((await call('GET', '/api/me', undefined, vente.data.token)).status, 200);

  assert.equal((await call('POST', `/api/admin/users/${created.data.id}/sessions`)).status, 404, 'route inconnue ignorée');
  assert.equal((await call('DELETE', `/api/admin/users/${created.data.id}/sessions`)).status, 204);
  assert.equal((await call('GET', '/api/me', undefined, vente.data.token)).status, 401, 'session révoquée');

  await call('PATCH', `/api/c/users/${created.data.id}`, { active: false });
  assert.equal((await login('vente1', 'motdepasse-vente')).status, 403, 'compte désactivé');
  await call('PATCH', `/api/c/users/${created.data.id}`, { active: true });

  const reset = await call('POST', `/api/admin/users/${created.data.id}/password`, { password: 'nouveau-mot-2026' });
  assert.equal(reset.status, 200);
  assert.equal((await login('vente1', 'motdepasse-vente')).status, 401, 'ancien mot de passe refusé');
  assert.equal((await login('vente1', 'nouveau-mot-2026')).status, 200);

  const users = (await call('GET', '/api/c/users')).data;
  const me = users.find((u) => u.login === 'admin');
  assert.equal(await call('PATCH', `/api/c/users/${me.id}`, { active: false }).then((r) => r.status), 409, 'dernier administrateur protégé');
  assert.ok(users.every((u) => u.passwordHash === undefined), 'aucun hash exposé');
});

test('modules : désactivation bloque l\'accès, réactivation rétablit', async () => {
  assert.equal((await call('PUT', '/api/admin/modules', { disabled: ['achats'] })).status, 200);
  const me = (await call('GET', '/api/me')).data;
  assert.ok(!me.modules.some((m) => m.id === 'achats'));
  assert.equal((await call('POST', '/api/c/suppliers', { name: 'Refusé' })).status, 403);
  assert.equal((await call('PUT', '/api/admin/modules', { disabled: ['administration'] })).status, 422, 'administration verrouillée');
  await call('PUT', '/api/admin/modules', { disabled: [] });
  assert.equal((await call('POST', '/api/c/suppliers', { name: 'Fournisseur test' })).status, 201);
});

test('rôles : matrice personnalisable, admin verrouillé', async () => {
  const roles = (await call('GET', '/api/admin/roles')).data;
  assert.ok(roles.access.lecture.stock === 'read');
  await call('POST', '/api/c/users', { login: 'lecteur', name: 'Lecteur', role: 'lecture', password: 'motdepasse-lecteur' });
  const reader = (await login('lecteur', 'motdepasse-lecteur')).data.token;
  assert.equal((await call('POST', '/api/c/articles', { name: 'Refusé', unit: 'pièce' }, reader)).status, 403);
  assert.equal((await call('PUT', '/api/admin/roles', { roles: { lecture: { stock: 'write' } } })).status, 200);
  assert.equal((await call('POST', '/api/c/articles', { name: 'Autorisé', unit: 'pièce' }, reader)).status, 201);
  assert.equal((await call('PUT', '/api/admin/roles', { roles: { admin: { stock: 'none' } } })).status, 422, 'rôle admin non modifiable');
  await call('PUT', '/api/admin/roles', { roles: { lecture: { stock: 'read' } } });
});

test('numérotation et listes de valeurs : configurables', async () => {
  await call('PUT', '/api/settings', { numbering: { invoicePrefix: 'FACT', orderPrefix: 'BC' }, lists: { paymentMethods: ['Espèces', 'Wave'], units: ['pièce', 'sac'] } });
  assert.equal((await call('PUT', '/api/settings', { numbering: { invoicePrefix: 'fact' } })).status, 422, 'préfixe en majuscules');
  const c = (await call('POST', '/api/c/customers', { name: 'Client numéroté' })).data;
  const a = (await call('POST', '/api/c/articles', { name: 'Sac test', unit: 'sac' })).data;
  await call('POST', '/api/c/stock_moves', { article: a.id, type: 'entrée', qty: 5 });
  const inv = (await call('POST', '/api/c/invoices', { customer: c.id, lines: [{ articleId: a.id, qty: 1, unitPrice: 1000 }] })).data;
  assert.match(inv.id, /^FACT-\d{4}-\d{4}$/);
  const meta = (await call('GET', '/api/me')).data.modules.find((m) => m.id === 'ventes').collections.find((x) => x.name === 'payments');
  assert.deepEqual(meta.fields.find((f) => f.key === 'method').options, ['Espèces', 'Wave']);
  assert.equal((await call('POST', `/api/c/invoices/${inv.id}/actions/confirm`, {})).status, 200);
  const pay = await call('POST', `/api/c/payments`, { invoice: inv.id, amount: 1000, method: 'Orange Money' });
  assert.equal(pay.status, 422, 'mode retiré de la liste refusé');
  assert.equal((await call('POST', `/api/c/payments`, { invoice: inv.id, amount: 1000, method: 'Wave' })).status, 201);
  await call('PUT', '/api/settings', { numbering: { invoicePrefix: 'FAC', orderPrefix: 'CMD' }, lists: { paymentMethods: ['Espèces', 'Orange Money', 'MTN MoMo', 'Virement', 'Chèque'], units: ['pièce', 'kg', 'litre', 'carton', 'boîte'] } });
});

test('maintenance : bloque les non-administrateurs, pas l\'administrateur', async () => {
  await call('PUT', '/api/settings', { maintenance: { enabled: true, message: 'Migration en cours' } });
  const blocked = await login('vente1', 'nouveau-mot-2026');
  assert.equal(blocked.status, 503);
  assert.match(blocked.data.error, /Migration/);
  assert.equal((await login('admin', 'motdepasse-admin')).status, 200);
  await call('PUT', '/api/settings', { maintenance: { enabled: false, message: '' } });
});

test('sessions : liste et fermeture par référence', async () => {
  await login('lecteur', 'motdepasse-lecteur');
  const sessions = (await call('GET', '/api/admin/sessions')).data;
  assert.ok(sessions.length >= 2);
  const target = sessions.find((s) => s.login === 'lecteur');
  assert.equal((await call('DELETE', `/api/admin/sessions/${target.ref}`)).status, 204);
  assert.ok(!(await call('GET', '/api/admin/sessions')).data.some((s) => s.ref === target.ref));
});

test('sauvegardes : création, liste, téléchargement d\'une base SQLite valide', async () => {
  const created = await call('POST', '/api/admin/backups');
  assert.equal(created.status, 201);
  const list = (await call('GET', '/api/admin/backups')).data;
  assert.ok(list.some((b) => b.name === created.data.name));
  const file = await call('GET', `/api/admin/backups/${created.data.name}`);
  assert.equal(file.status, 200);
  assert.equal(file.data.subarray(0, 15).toString('latin1'), 'SQLite format 3');
  assert.equal((await call('GET', '/api/admin/backups/../a.db')).status, 404, 'nom de fichier contrôlé');
});

test('journal filtrable et état du système', async () => {
  const byAction = (await call('GET', '/api/audit?action=sessions')).data;
  assert.ok(byAction.every((e) => e.action.includes('session')));
  const byActor = (await call('GET', '/api/audit?actor=admin&limit=50')).data;
  assert.ok(byActor.length > 0 && byActor.every((e) => e.actor === 'admin'));
  const sys = (await call('GET', '/api/admin/system')).data;
  assert.ok(sys.records.users >= 3);
  assert.equal(sys.mode, 'production');
});
