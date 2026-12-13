import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/index.js';

let kernel;
let admin;
let api;
const TODAY = new Date().toISOString().slice(0, 10);

before(async () => {
  const app = await createApp({ dbFile: ':memory:', mode: 'production' });
  kernel = app.kernel;
  kernel.writeSettings({ companyName: 'Test SARL', currency: 'FCFA', taxRate: 19.25, overtimeMultiplier: 1.5 });
  kernel.runSystem((ctx) => {
    ctx.insert('users', { login: 'admin', name: 'Admin', role: 'admin', password: 'motdepasse1' });
    ctx.insert('users', { login: 'lecteur', name: 'Lecteur', role: 'lecture', password: 'motdepasse1' });
    ctx.insert('users', { login: 'caisse', name: 'Caisse', role: 'caissier', password: 'motdepasse1' });
  });
  admin = kernel.findUser('admin');
  api = kernel.as(admin);
});

const newCustomer = () => api.create('customers', { name: `Client ${Math.random()}`, paymentDays: 30 });
const newArticle = (qty = 10, price = 1000) => {
  const a = api.create('articles', { name: `Article ${Math.random()}`, unit: 'pièce', purchasePrice: 500, salePrice: price, threshold: 2 });
  api.create('stock_moves', { article: a.id, type: 'entrée', qty, reason: 'Test' });
  return a;
};
const invoice = (customer, lines) => api.create('invoices', { customer: customer.id, lines });

test('installation : mots de passe jamais exposés, comptes distincts', () => {
  const users = api.list('users');
  assert.equal(users.length, 3);
  assert.ok(users.every((u) => u.passwordHash === undefined));
  assert.equal(kernel.findUser('ADMIN').login, 'admin', 'identifiant insensible à la casse');
});

test('validation : champs obligatoires et types vérifiés', () => {
  assert.throws(() => api.create('customers', { name: '' }), /Nom complet|Nom est obligatoire/);
  assert.throws(() => api.create('employees', { name: 'X', role: 'Inconnu', hourlyRate: 1, hiredOn: '2026-01-01' }), /valeur non autorisée/);
  assert.throws(() => api.create('employees', { name: 'X', role: 'Rouleur', hourlyRate: -1, hiredOn: '2026-01-01' }), /invalide/);
  assert.throws(() => api.create('employees', { name: 'X', role: 'Rouleur', hourlyRate: 1, hiredOn: '2026-02-30' }), /date invalide/);
});

test('permissions : lecture seule et rôles limités', () => {
  const reader = kernel.as(kernel.findUser('lecteur'));
  assert.ok(reader.list('customers'));
  assert.throws(() => reader.create('customers', { name: 'Refusé' }), /Accès refusé/);
  const cashier = kernel.as(kernel.findUser('caisse'));
  assert.throws(() => cashier.create('articles', { name: 'Refusé' }), /Accès refusé/);
  assert.throws(() => cashier.list('users'), /Accès refusé/);
  assert.throws(() => reader.audit(), /Accès refusé/);
});

test('numérotation automatique des factures', () => {
  const c = newCustomer();
  const a = newArticle();
  const f1 = invoice(c, [{ articleId: a.id, qty: 1, unitPrice: 1000 }]);
  const f2 = invoice(c, [{ articleId: a.id, qty: 1, unitPrice: 1000 }]);
  const year = new Date().getFullYear();
  assert.equal(f1.number, f1.id);
  assert.match(f1.id, new RegExp(`^FAC-${year}-\\d{4}$`));
  assert.notEqual(f1.id, f2.id);
  assert.equal(f2.id.slice(-4), String(Number(f1.id.slice(-4)) + 1).padStart(4, '0'));
});

test('facture : totaux calculés, désignation reprise de l\'article', () => {
  const c = newCustomer();
  const a = newArticle();
  const f = invoice(c, [{ articleId: a.id, qty: 3, unitPrice: 1000 }, { description: 'Livraison', qty: 1, unitPrice: 5000 }]);
  assert.equal(f.subtotal, 8000);
  assert.equal(f.tax, 1540, 'TVA 19,25 %');
  assert.equal(f.total, 9540);
  assert.equal(f.lines[0].description, a.name);
  assert.equal(f.statusLabel, 'Brouillon');
});

test('confirmation : sortie de stock, refus si stock insuffisant (atomique)', () => {
  const c = newCustomer();
  const a = newArticle(10);
  const ok = invoice(c, [{ articleId: a.id, qty: 4, unitPrice: 1000 }]);
  api.action('invoices', ok.id, 'confirm');
  assert.equal(api.get('articles', a.id).stock, 6);
  const big = invoice(c, [{ articleId: a.id, qty: 7, unitPrice: 1000 }]);
  assert.throws(() => api.action('invoices', big.id, 'confirm'), /Stock insuffisant/);
  assert.equal(api.get('invoices', big.id).status, 'draft', 'la facture reste brouillon');
  assert.equal(api.get('articles', a.id).stock, 6, 'aucun mouvement partiel');
});

test('encaissements : solde, interdiction de sur-encaisser, trésorerie', () => {
  const c = newCustomer();
  const a = newArticle(50, 1000);
  const f = invoice(c, [{ articleId: a.id, qty: 10, unitPrice: 1000 }]);
  assert.throws(() => api.action('invoices', f.id, 'pay', { amount: 100 }), /confirmée/);
  api.action('invoices', f.id, 'confirm');
  api.action('invoices', f.id, 'pay', { amount: 4000, method: 'Espèces' });
  assert.equal(api.get('invoices', f.id).statusLabel, 'Partielle');
  assert.throws(() => api.action('invoices', f.id, 'pay', { amount: 99999 }), /solde dû/);
  api.action('invoices', f.id, 'pay', {});
  const paid = api.get('invoices', f.id);
  assert.equal(paid.statusLabel, 'Payée');
  assert.equal(paid.due, 0);
  const cashEntries = kernel.as(admin).list('transactions').filter((t) => t.label === `Encaissement ${f.id}`);
  assert.equal(cashEntries.length, 2);
  assert.ok(cashEntries.every((t) => t.type === 'entrée' && t.category === 'ventes'));
});

test('facture confirmée : montants figés, seules notes et échéance modifiables', () => {
  const c = newCustomer();
  const a = newArticle();
  const f = invoice(c, [{ articleId: a.id, qty: 1, unitPrice: 1000 }]);
  api.action('invoices', f.id, 'confirm');
  assert.throws(() => api.update('invoices', f.id, { lines: [{ qty: 9, unitPrice: 1, description: 'x' }] }), /non modifiable/);
  const updated = api.update('invoices', f.id, { notes: 'Merci' });
  assert.equal(updated.notes, 'Merci');
  assert.equal(updated.total, 1193, 'montant figé à la confirmation, TVA incluse, arrondi au FCFA');
});

test('achats : commande, réception (entrée de stock), règlement (sortie de trésorerie)', () => {
  const s = api.create('suppliers', { name: `Fournisseur ${Math.random()}` });
  const a = api.create('articles', { name: `Article ${Math.random()}`, unit: 'pièce', purchasePrice: 300, salePrice: 0, threshold: 0 });
  const po = api.create('purchase_orders', { supplier: s.id, lines: [{ articleId: a.id, qty: 20, unitPrice: 300 }] });
  assert.equal(po.total, 6000);
  assert.throws(() => api.action('purchase_orders', po.id, 'receive'), /passée/);
  api.action('purchase_orders', po.id, 'order');
  api.action('purchase_orders', po.id, 'receive');
  assert.equal(api.get('articles', a.id).stock, 20);
  assert.throws(() => api.action('purchase_orders', po.id, 'receive'), /passée/);
  api.action('purchase_orders', po.id, 'pay', { account: 'caisse' });
  assert.throws(() => api.action('purchase_orders', po.id, 'pay', {}), /déjà réglée/);
  const out = api.list('transactions').find((t) => t.label === `Règlement ${po.id}`);
  assert.equal(out.type, 'sortie');
  assert.equal(out.amount, 6000);
});

test('écritures de trésorerie : immuables (correction par écriture inverse)', () => {
  const t = api.create('transactions', { type: 'sortie', amount: 500, label: 'Frais', category: 'charges', account: 'caisse' });
  assert.throws(() => api.update('transactions', t.id, { amount: 1 }), /ne peut pas être modifié/);
  assert.throws(() => api.remove('transactions', t.id), /conservez/);
});

test('présences : une feuille par employé et par jour, absence = 0 heure', () => {
  const e = api.create('employees', { name: `Employé ${Math.random()}`, role: 'Rouleur', hourlyRate: 2500, hiredOn: '2025-01-01' });
  api.create('timesheets', { employee: e.id, date: TODAY, status: 'présent' });
  const again = api.create('timesheets', { employee: e.id, date: TODAY, status: 'absent' });
  assert.equal(again.hours, 0);
  const all = api.list('timesheets').filter((t) => t.employee === e.id);
  assert.equal(all.length, 1, 'mise à jour, pas de doublon');
  assert.throws(() => api.remove('employees', e.id), /présences enregistrées/);
});

test('paie : heures × taux, heures supplémentaires majorées', () => {
  const month = TODAY.slice(0, 7);
  const e = api.create('employees', { name: `Paie ${Math.random()}`, role: 'Masseur', hourlyRate: 2500, hiredOn: '2025-01-01' });
  api.create('timesheets', { employee: e.id, date: `${month}-01`, status: 'présent', hours: 8, overtime: 2 });
  api.create('timesheets', { employee: e.id, date: `${month}-02`, status: 'présent', hours: 8, overtime: 0 });
  const p = api.report('payroll', { month });
  const line = p.lines.find((l) => l.id === e.id);
  assert.equal(line.days, 2);
  assert.equal(line.hours, 16);
  assert.equal(line.normalPay, 40000);
  assert.equal(line.overtimePay, 7500);
  assert.equal(line.total, 47500);
});

test('tableau de bord : indicateurs, série et alertes', () => {
  const d = api.report('dashboard', {});
  assert.equal(d.series.length, 6);
  assert.ok(d.kpis.stockValue >= 0);
  assert.ok(Array.isArray(d.alerts) && d.alerts.length >= 1);
  assert.ok(Array.isArray(d.activity));
});

test('journal : chaque action est tracée', () => {
  const entries = api.audit(500);
  assert.ok(entries.some((e) => e.action === 'action : confirm'));
  assert.ok(entries.some((e) => e.action === 'création' && e.collection === 'invoices'));
});

test('atomicité : une erreur en cours de route n\'enregistre rien', () => {
  const before = api.list('invoices').length;
  assert.throws(() => api.create('invoices', { customer: 'inexistant', lines: [] }), /introuvable/);
  assert.equal(api.list('invoices').length, before);
});

test('paie camerounaise : CNPS salariale plafonnée, IRPP progressif, net et coût patronal', async () => {
  const { irpp } = await import('../modules/rh.js');
  const brackets = [{ upTo: 100000, rate: 10 }, { upTo: 200000, rate: 20 }, { upTo: null, rate: 30 }];
  assert.equal(irpp(50000, brackets), 5000);
  assert.equal(irpp(150000, brackets), 10000 + 10000);
  assert.equal(irpp(250000, brackets), 10000 + 20000 + 15000);
  assert.equal(irpp(10000, []), 0, 'sans barème : 0');

  kernel.writeSettings({ payroll: { cnpsEmployeePension: 4.2, cnpsEmployerPension: 4.2, cnpsFamilyAllowance: 7,
    cnpsOccupationalRisk: 1.75, cnpsCeiling: 750000, irppBrackets: brackets, verified: true } });
  const month = TODAY.slice(0, 7);
  const e = api.create('employees', { name: `Cameroun ${Math.random()}`, role: 'Rouleur', hourlyRate: 1000, hiredOn: '2025-01-01' });
  for (let d = 1; d <= 25; d++) api.create('timesheets', { employee: e.id, date: `${month}-${String(d).padStart(2, '0')}`, status: 'présent', hours: 8, overtime: 0 });
  const p = api.report('payroll', { month });
  const line = p.lines.find((l) => l.id === e.id);
  assert.equal(line.total, 200000, 'brut');
  assert.equal(line.cnpsEmployee, 8400, 'CNPS 4,2 % sur 200 000 (plafond non atteint)');
  assert.equal(line.net, 200000 - 8400 - irpp(200000 - 8400, brackets));
  assert.equal(line.employerCharges, Math.round(200000 * 12.95) / 100);
  assert.equal(p.warnings.length, 0, 'taux vérifiés, barème présent : aucun avertissement');
  kernel.writeSettings({ payroll: { cnpsEmployeePension: 4.2, cnpsEmployerPension: 4.2, cnpsFamilyAllowance: 7,
    cnpsOccupationalRisk: 1.75, cnpsCeiling: 750000, irppBrackets: [], verified: false } });
  assert.ok(api.report('payroll', { month }).warnings.length >= 2, 'avertissements si non vérifié / sans barème');
});

test('paramètres : TVA, devise et tranches IRPP validées', () => {
  assert.throws(() => api.setSettings({ taxRate: 150 }), /TVA/);
  assert.throws(() => api.setSettings({ payroll: { cnpsEmployeePension: 4, cnpsEmployerPension: 4, cnpsFamilyAllowance: 7,
    cnpsOccupationalRisk: 1, cnpsCeiling: 750000, irppBrackets: [{ upTo: 200000, rate: 10 }, { upTo: 100000, rate: 20 }], verified: false } }), /croître/);
  assert.equal(api.settings().currency, 'FCFA', 'valeur par défaut camerounaise');
  assert.equal(api.settings().taxRate, 19.25);
});
