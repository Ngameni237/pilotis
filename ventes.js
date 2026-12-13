import { money } from '../server/dates.js';
import { RuleError } from '../server/errors.js';

const lineTotal = (l) => money((Number(l.qty) || 0) * (Number(l.unitPrice) || 0));
const sumBy = (rows, fn) => money(rows.reduce((a, r) => a + fn(r), 0));
const LINE_FIELDS = [
  { key: 'articleId', label: 'Article', type: 'ref', ref: 'articles' },
  { key: 'description', label: 'Désignation', type: 'text', max: 200 },
  { key: 'qty', label: 'Quantité', type: 'number', required: true, min: 0 },
  { key: 'unitPrice', label: 'Prix unitaire', type: 'money', required: true, min: 0 },
];

/* Normalise une ligne : désignation reprise de l'article, quantité strictement positive. */
const normLine = (ctx) => (line) => {
  const out = { ...line };
  if (out.articleId) out.description = out.description || ctx.get('articles', out.articleId).name;
  if (!out.description) throw new RuleError('Chaque ligne doit avoir une désignation ou un article.', 422);
  if (!(out.qty > 0)) throw new RuleError('La quantité de chaque ligne doit être supérieure à 0.', 422);
  return out;
};

const paidOf = (ctx, invoiceId) => sumBy(ctx.list('payments').filter((p) => p.invoice === invoiceId), (p) => p.amount);

/* Ventes : clients, factures (confirmation = sortie de stock), encaissements (= entrée de trésorerie). */
export default {
  id: 'ventes',
  label: 'Ventes',
  icon: '🧾',
  collections: {
    customers: {
      label: 'Clients',
      singular: 'client',
      title: 'name',
      columns: ['name', 'phone', 'city', 'paymentDays'],
      fields: [
        { key: 'name', label: 'Nom', type: 'text', required: true, max: 120 },
        { key: 'phone', label: 'Téléphone', type: 'text', max: 40 },
        { key: 'email', label: 'E-mail', type: 'email', max: 120 },
        { key: 'city', label: 'Ville', type: 'text', max: 60 },
        { key: 'address', label: 'Adresse', type: 'textarea', max: 300 },
        { key: 'paymentDays', label: 'Délai de paiement (jours)', type: 'number', min: 0, max: 365, default: 30 },
      ],
    },
    invoices: {
      label: 'Factures',
      singular: 'facture',
      title: 'number',
      number: { prefix: 'FAC', setting: 'invoicePrefix' },
      columns: ['number', 'customerName', 'date', 'dueDate', 'total', 'due', 'statusLabel'],
      help: 'Une facture brouillon est modifiable. La confirmer sort automatiquement le stock des articles vendus. Une facture confirmée n’accepte plus que les notes et l’échéance.',
      updatable: (prev) => (prev.status === 'draft' ? null : ['notes', 'dueDate']),
      actions: [
        { name: 'confirm', label: 'Confirmer', when: 'draft' },
        { name: 'pay', label: 'Encaisser', when: 'confirmed' },
      ],
      fields: [
        { key: 'customer', label: 'Client', type: 'ref', ref: 'customers', required: true },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'dueDate', label: 'Échéance', type: 'date' },
        { key: 'lines', label: 'Lignes', type: 'lines', required: true, lineFields: LINE_FIELDS },
        { key: 'notes', label: 'Notes', type: 'textarea', max: 1000 },
        { key: 'subtotal', label: 'Sous-total', type: 'money', computed: true },
        { key: 'tax', label: 'TVA', type: 'money', computed: true },
        { key: 'total', label: 'Total', type: 'money', computed: true },
        { key: 'status', label: 'Statut', type: 'select', options: ['draft', 'confirmed'], computed: true },
      ],
    },
    payments: {
      label: 'Encaissements',
      singular: 'encaissement',
      title: 'method',
      columns: ['date', 'invoiceNumber', 'amount', 'method'],
      help: 'Un encaissement ne se modifie pas. Il crée automatiquement une entrée en trésorerie.',
      updatable: false,
      deletable: false,
      fields: [
        { key: 'invoice', label: 'Facture', type: 'ref', ref: 'invoices', required: true },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'amount', label: 'Montant', type: 'money', required: true, min: 0.01 },
        { key: 'method', label: 'Mode', type: 'select', list: 'paymentMethods', required: true },
      ],
    },
  },
  hooks: {
    customers: {
      canDelete(ctx, rec) {
        if (ctx.list('invoices').some((i) => i.customer === rec.id)) {
          throw new RuleError('Ce client a des factures : impossible de le supprimer.', 409);
        }
      },
    },
    invoices: {
      beforeSave(ctx, data, prev) {
        data.date = data.date || ctx.today;
        if (prev && prev.status !== 'draft') {
          // Facture confirmée : montants figés, seules les notes et l'échéance évoluent.
          return { ...data, status: prev.status, subtotal: prev.subtotal, tax: prev.tax, total: prev.total };
        }
        data.status = 'draft';
        data.lines = data.lines.map(normLine(ctx));
        data.subtotal = sumBy(data.lines, lineTotal);
        const settings = ctx.settings();
        const rawTax = data.subtotal * (settings.taxRate || 0) / 100;
        // FCFA : pas de centimes sur les factures, la TVA est arrondie à l'unité.
        data.tax = /FCFA|XAF/i.test(settings.currency) ? Math.round(rawTax) : money(rawTax);
        data.total = money(data.subtotal + data.tax);
        return data;
      },
      canDelete(ctx, rec) {
        if (rec.status !== 'draft') throw new RuleError('Une facture confirmée ne peut pas être supprimée.', 409);
      },
      enrich(ctx, rec) {
        const paid = paidOf(ctx, rec.id);
        const due = money(rec.total - paid);
        let statusLabel = 'Brouillon';
        if (rec.status === 'confirmed') {
          if (due <= 0) statusLabel = 'Payée';
          else if (rec.dueDate && rec.dueDate < ctx.today) statusLabel = 'En retard';
          else statusLabel = paid > 0 ? 'Partielle' : 'Envoyée';
        }
        return { customerName: ctx.get('customers', rec.customer)?.name ?? '', paid, due, statusLabel };
      },
      actions: {
        confirm(ctx, rec) {
          if (rec.status !== 'draft') throw new RuleError('Cette facture est déjà confirmée.', 409);
          if (!rec.lines.length) throw new RuleError('Ajoutez au moins une ligne avant de confirmer.', 422);
          for (const line of rec.lines) {
            if (line.articleId) {
              ctx.insert('stock_moves', { article: line.articleId, type: 'sortie', qty: line.qty, reason: 'Vente', reference: rec.id });
            }
          }
          ctx.setField('invoices', rec.id, { status: 'confirmed', confirmedOn: ctx.today });
        },
        pay(ctx, rec, params) {
          if (rec.status !== 'confirmed') throw new RuleError('Seule une facture confirmée peut être encaissée.', 409);
          const due = money(rec.total - paidOf(ctx, rec.id));
          const amount = params.amount ?? due;
          ctx.insert('payments', { invoice: rec.id, date: params.date || ctx.today, amount, method: params.method || 'Espèces' });
        },
      },
    },
    payments: {
      beforeSave(ctx, data) {
        const invoice = ctx.get('invoices', data.invoice);
        if (invoice.status !== 'confirmed') throw new RuleError('La facture doit être confirmée avant tout encaissement.', 409);
        const due = money(invoice.total - paidOf(ctx, invoice.id));
        if (data.amount > due + 0.001) throw new RuleError(`Montant supérieur au solde dû (${due}).`, 422);
        data.date = data.date || ctx.today;
        return data;
      },
      afterCreate(ctx, rec) {
        const invoice = ctx.get('invoices', rec.invoice);
        ctx.insert('transactions', {
          date: rec.date,
          type: 'entrée',
          amount: rec.amount,
          label: `Encaissement ${invoice.number}`,
          category: 'ventes',
          account: rec.method === 'Espèces' ? 'caisse' : 'banque',
        });
      },
      enrich(ctx, rec) {
        return { invoiceNumber: ctx.get('invoices', rec.invoice)?.number ?? '' };
      },
    },
  },
};
