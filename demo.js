import { addDays, todayKey } from './dates.js';

/* Données fictives : passent par les mêmes règles que la saisie réelle (validation, stock, trésorerie). */
export function seedDemo(kernel) {
  const today = todayKey();
  kernel.writeSettings({ companyName: 'Pilotis Démo SARL', legalName: 'Entreprise fictive SARL', currency: 'FCFA', taxRate: 19.25 });
  const PASSWORD = 'demo1234';
  kernel.runSystem((ctx) => {
    [['admin', 'Administrateur', 'admin'], ['direction', 'Direction', 'direction'], ['rh', 'Responsable RH', 'rh'],
      ['stock', 'Magasinier', 'stock'], ['ventes', 'Commercial', 'ventes'], ['achats', 'Acheteur', 'achats'],
      ['caissier', 'Caissière', 'caissier'], ['lecture', 'Consultation', 'lecture']]
      .forEach(([login, name, role]) => ctx.insert('users', { login, name, role, password: PASSWORD }));
  });
  const api = kernel.as(kernel.findUser('admin'));

  const customers = [['Boutique Lumière', 'Douala', 30], ['Épicerie du Centre', 'Yaoundé', 15],
    ['Supermarché Kin Plaza', 'Bafoussam', 45], ['Café Ngaliema', 'Yaoundé', 30],
    ['Hôtel Les Acacias', 'Garoua', 60], ['Grossiste Matadi', 'Kribi', 30]]
    .map(([name, city, paymentDays], i) => api.create('customers', { name, city, paymentDays, phone: `+237 6 99 00 00 0${i}` }).id);

  const suppliers = ['Sucrerie du Nord', 'Laitier Coop', 'Emballages Pro', 'Transports Rapides']
    .map((name, i) => api.create('suppliers', { name, city: 'Douala', phone: `+237 6 98 00 00 0${i}` }).id);

  const articleDefs = [
    ['Bonbon au lait classique', 'BAL-01', 'kg', 1800, 2600, 40],
    ['Bonbon au lait vanille', 'BAL-02', 'kg', 1900, 2800, 30],
    ['Sucre blanc', 'SUC-01', 'kg', 900, 1300, 60],
    ['Lait en poudre', 'LAI-01', 'kg', 4200, 5600, 25],
    ['Emballage papier', 'EMB-01', 'carton', 12000, 0, 10],
    ['Sachet 250 g', 'EMB-02', 'pièce', 150, 0, 200],
    ['Colorant alimentaire', 'COL-01', 'boîte', 3500, 0, 8],
    ['Carton de livraison', 'EMB-03', 'pièce', 900, 0, 50],
  ];
  const articles = articleDefs.map(([name, sku, unit, purchasePrice, salePrice, threshold]) => {
    const a = api.create('articles', { name, sku, unit, purchasePrice, salePrice, threshold, category: 'Matières et emballages' });
    api.create('stock_moves', { article: a.id, type: 'entrée', qty: 150, reason: 'Stock initial' });
    return a;
  });

  const staff = ['Amina Kone', 'Jean Mbemba', 'Chloé Dupuis', 'Paul Nzeza', 'Grace Okito', 'Bruno Lenga', 'Sarah Tshimanga',
    'Yannick Ilunga', 'Marie Kalala', 'David Mukendi', 'Fatou Diallo', 'Éric Ngoy', 'Lucie Kabeya', 'Moïse Mwamba', 'Nadia Lusamba'];
  const employees = staff.map((name, i) => api.create('employees', {
    name, role: i % 4 === 0 ? 'Masseur' : 'Rouleur', hourlyRate: i % 4 === 0 ? 3000 : 2500,
    hiredOn: addDays(today, -400 - i * 25), phone: `+237 6 97 00 00 ${10 + i}`, status: 'actif',
  }).id);

  for (let d = 45; d >= 0; d--) {
    const date = addDays(today, -d);
    if (new Date(`${date}T00:00:00Z`).getUTCDay() === 0) continue;
    employees.forEach((id, i) => {
      const h = (i * 31 + d * 17) % 100;
      if (d === 0 && i % 4 === 3) return; // aujourd'hui : présences encore à saisir
      const status = h < 4 ? 'absent' : h < 7 ? 'congé' : 'présent';
      api.create('timesheets', {
        employee: id, date, status, hours: status === 'présent' ? (h % 3 === 0 ? 9 : 8) : 0,
        overtime: status === 'présent' && h % 9 === 0 ? 2 : 0,
      });
    });
  }

  customers.forEach((customer, i) => {
    for (let k = 0; k < 2; k++) {
      const lines = [0, 1, 2].slice(0, 2 + ((i + k) % 2)).map((j) => {
        const article = articles[(i + k + j) % articles.length];
        return { articleId: article.id, qty: 4 + ((i * 3 + k + j) % 9), unitPrice: article.salePrice || 2000 };
      });
      const inv = api.create('invoices', { customer, date: addDays(today, -(i * 4 + k * 9 + 2)), dueDate: addDays(today, -(i * 4 + k * 9 + 2) + 15), lines, notes: '' });
      if (i < 5) {
        api.action('invoices', inv.id, 'confirm');
        if ((i + k) % 3 === 0) api.action('invoices', inv.id, 'pay', { method: 'Virement' });
        else if ((i + k) % 3 === 1) api.action('invoices', inv.id, 'pay', { amount: 1000, method: 'Espèces' });
      }
    }
  });

  [[0, 'Sucrerie du Nord'], [2, 'Emballages Pro']].forEach(([s]) => {
    const po = api.create('purchase_orders', {
      supplier: suppliers[s], date: addDays(today, -20), lines: [
        { articleId: articles[s === 0 ? 2 : 5].id, qty: 40, unitPrice: articles[s === 0 ? 2 : 5].purchasePrice },
      ],
    });
    api.action('purchase_orders', po.id, 'order');
    api.action('purchase_orders', po.id, 'receive');
    api.action('purchase_orders', po.id, 'pay', { account: 'banque' });
  });
  const pending = api.create('purchase_orders', { supplier: suppliers[1], lines: [{ articleId: articles[3].id, qty: 10, unitPrice: articles[3].purchasePrice }] });
  api.action('purchase_orders', pending.id, 'order');

  api.create('transactions', { date: addDays(today, -200), type: 'entrée', amount: 5000000, label: 'Apport de capital initial', category: 'autre', account: 'banque' });
  // Historique : loyers mensuels et dates de confirmation étalées sur six mois (pour les graphiques).
  for (let m = 1; m <= 5; m++) {
    const first = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
    first.setUTCMonth(first.getUTCMonth() - m);
    api.create('transactions', { date: first.toISOString().slice(0, 10), type: 'sortie', amount: 150000, label: 'Loyer atelier', category: 'charges', account: 'banque' });
  }
  kernel.runSystem((ctx) => {
    ctx.list('invoices').filter((i) => i.status === 'confirmed').forEach((inv, k) => {
      const back = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
      back.setUTCMonth(back.getUTCMonth() - (k % 6));
      ctx.setField('invoices', inv.id, { confirmedOn: back.toISOString().slice(0, 10) });
    });
  });
  /* Historique sur six mois : factures confirmées à des dates passées, loyers et charges mensuels. */
  kernel.runSystem((ctx) => {
    ctx.list('invoices').filter((i) => i.status === 'confirmed').forEach((inv, k) => {
      ctx.setField('invoices', inv.id, { confirmedOn: addDays(today, -(k * 13) - 3) });
    });
  });
  for (let m = 0; m < 6; m++) {
    const first = addDays(today, -(m * 30) - 20);
    api.create('transactions', { date: first, type: 'sortie', amount: 150000, label: 'Loyer atelier', category: 'charges', account: 'banque' });
    api.create('transactions', { date: addDays(first, 3), type: 'sortie', amount: 30000, label: 'Électricité', category: 'charges', account: 'caisse' });
  }
  api.create('transactions', { date: addDays(today, -1), type: 'entrée', amount: 500000, label: 'Apport de trésorerie', category: 'autre', account: 'banque' });
}
