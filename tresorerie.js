import { money, monthOf } from '../server/dates.js';

/* Trésorerie : écritures comptables. Une écriture ne se modifie ni ne se supprime :
   une erreur se corrige par une écriture inverse (principe de traçabilité). */
const signed = (t) => (t.type === 'entrée' ? t.amount : -t.amount);
const sum = (rows) => money(rows.reduce((a, t) => a + signed(t), 0));

export default {
  id: 'tresorerie',
  label: 'Trésorerie',
  icon: '🏦',
  collections: {
    transactions: {
      label: 'Écritures',
      singular: 'écriture',
      title: 'label',
      columns: ['date', 'label', 'category', 'account', 'type', 'amount'],
      help: 'Les encaissements clients et les règlements fournisseurs sont créés automatiquement. Les dépenses diverses (loyer, électricité…) s’ajoutent ici.',
      updatable: false,
      deletable: false,
      fields: [
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'type', label: 'Sens', type: 'select', options: ['entrée', 'sortie'], required: true },
        { key: 'amount', label: 'Montant', type: 'money', required: true, min: 0.01 },
        { key: 'label', label: 'Libellé', type: 'text', required: true, max: 200 },
        { key: 'category', label: 'Catégorie', type: 'select', options: ['ventes', 'achats', 'salaires', 'charges', 'autre'], required: true },
        { key: 'account', label: 'Compte', type: 'select', options: ['caisse', 'banque'], required: true },
      ],
    },
  },
  hooks: {
    transactions: {
      beforeSave(ctx, data) {
        data.date = data.date || ctx.today;
        return data;
      },
    },
  },
  reports: {
    /* Soldes par compte et solde total. */
    cash(ctx) {
      const all = ctx.list('transactions');
      const accounts = ['caisse', 'banque'].map((account) => ({
        account,
        balance: sum(all.filter((t) => t.account === account)),
      }));
      return { accounts, total: sum(all) };
    },
    /* Compte de résultat simplifié du mois. */
    pnl(ctx, { month }) {
      const m = month || monthOf(ctx.today);
      const rows = ctx.list('transactions').filter((t) => (t.date || '').startsWith(m));
      const revenue = money(rows.filter((t) => t.type === 'entrée').reduce((a, t) => a + t.amount, 0));
      const byCategory = {};
      for (const t of rows.filter((x) => x.type === 'sortie')) {
        byCategory[t.category] = money((byCategory[t.category] || 0) + t.amount);
      }
      const expenses = money(Object.values(byCategory).reduce((a, b) => a + b, 0));
      return { month: m, revenue, expenses, result: money(revenue - expenses), byCategory };
    },
  },
};
