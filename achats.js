import { money } from '../server/dates.js';
import { RuleError } from '../server/errors.js';

const lineTotal = (l) => money((Number(l.qty) || 0) * (Number(l.unitPrice) || 0));
const sumBy = (rows, fn) => money(rows.reduce((a, r) => a + fn(r), 0));
const LINE_FIELDS = [
  { key: 'articleId', label: 'Article', type: 'ref', ref: 'articles' },
  { key: 'description', label: 'Désignation', type: 'text', max: 200 },
  { key: 'qty', label: 'Quantité', type: 'number', required: true, min: 0 },
  { key: 'unitPrice', label: "Prix d'achat unitaire", type: 'money', required: true, min: 0 },
];
const STATUS_LABEL = { draft: 'Brouillon', ordered: 'Commandée', received: 'Reçue' };

/* Achats : fournisseurs, commandes, réception (= entrée de stock), règlement (= sortie de trésorerie). */
export default {
  id: 'achats',
  label: 'Achats',
  icon: '🚚',
  collections: {
    suppliers: {
      label: 'Fournisseurs',
      singular: 'fournisseur',
      title: 'name',
      columns: ['name', 'phone', 'city'],
      fields: [
        { key: 'name', label: 'Nom', type: 'text', required: true, max: 120 },
        { key: 'phone', label: 'Téléphone', type: 'text', max: 40 },
        { key: 'email', label: 'E-mail', type: 'email', max: 120 },
        { key: 'city', label: 'Ville', type: 'text', max: 60 },
        { key: 'address', label: 'Adresse', type: 'textarea', max: 300 },
      ],
    },
    purchase_orders: {
      label: 'Commandes fournisseurs',
      singular: 'commande',
      title: 'number',
      number: { prefix: 'CMD', setting: 'orderPrefix' },
      columns: ['number', 'supplierName', 'date', 'total', 'statusLabel', 'paidLabel'],
      help: 'Cycle : brouillon → commandée → reçue (entrée de stock). Le règlement crée une sortie de trésorerie.',
      updatable: (prev) => (prev.status === 'draft' ? null : ['notes']),
      actions: [
        { name: 'order', label: 'Commander', when: 'draft' },
        { name: 'receive', label: 'Réceptionner', when: 'ordered' },
        { name: 'pay', label: 'Régler', when: 'received' },
      ],
      fields: [
        { key: 'supplier', label: 'Fournisseur', type: 'ref', ref: 'suppliers', required: true },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'lines', label: 'Lignes', type: 'lines', required: true, lineFields: LINE_FIELDS },
        { key: 'notes', label: 'Notes', type: 'textarea', max: 1000 },
        { key: 'total', label: 'Total', type: 'money', computed: true },
        { key: 'status', label: 'Statut', type: 'select', options: ['draft', 'ordered', 'received'], computed: true },
      ],
    },
  },
  hooks: {
    suppliers: {
      canDelete(ctx, rec) {
        if (ctx.list('purchase_orders').some((o) => o.supplier === rec.id)) {
          throw new RuleError('Ce fournisseur a des commandes : impossible de le supprimer.', 409);
        }
      },
    },
    purchase_orders: {
      beforeSave(ctx, data, prev) {
        data.date = data.date || ctx.today;
        if (prev && prev.status !== 'draft') {
          return { ...data, status: prev.status, total: prev.total };
        }
        data.status = 'draft';
        data.lines = data.lines.map((line) => {
          const out = { ...line };
          if (out.articleId) out.description = out.description || ctx.get('articles', out.articleId).name;
          if (!out.description) throw new RuleError('Chaque ligne doit avoir une désignation ou un article.', 422);
          if (!(out.qty > 0)) throw new RuleError('La quantité doit être supérieure à 0.', 422);
          return out;
        });
        data.total = sumBy(data.lines, lineTotal);
        return data;
      },
      canDelete(ctx, rec) {
        if (rec.status !== 'draft') throw new RuleError('Une commande passée ne peut pas être supprimée.', 409);
      },
      enrich(ctx, rec) {
        return {
          supplierName: ctx.get('suppliers', rec.supplier)?.name ?? '',
          statusLabel: STATUS_LABEL[rec.status],
          paidLabel: rec.paid ? 'Réglée' : rec.status === 'draft' ? '' : 'À régler',
        };
      },
      actions: {
        order(ctx, rec) {
          if (rec.status !== 'draft') throw new RuleError('La commande est déjà passée.', 409);
          ctx.setField('purchase_orders', rec.id, { status: 'ordered' });
        },
        receive(ctx, rec) {
          if (rec.status !== 'ordered') throw new RuleError('Seule une commande passée peut être réceptionnée.', 409);
          for (const line of rec.lines) {
            if (line.articleId) {
              ctx.insert('stock_moves', { article: line.articleId, type: 'entrée', qty: line.qty, reason: 'Achat', reference: rec.id });
            }
          }
          ctx.setField('purchase_orders', rec.id, { status: 'received', receivedOn: ctx.today });
        },
        pay(ctx, rec, params) {
          if (rec.status !== 'received') throw new RuleError('Réglez une commande une fois reçue.', 409);
          if (rec.paid) throw new RuleError('Cette commande est déjà réglée.', 409);
          ctx.insert('transactions', {
            date: params.date || ctx.today,
            type: 'sortie',
            amount: rec.total,
            label: `Règlement ${rec.number}`,
            category: 'achats',
            account: params.account || 'banque',
          });
          ctx.setField('purchase_orders', rec.id, { paid: true });
        },
      },
    },
  },
};
