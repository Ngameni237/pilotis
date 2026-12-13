import { money } from '../server/dates.js';
import { RuleError } from '../server/errors.js';

/* Stock = somme des mouvements signés : jamais de quantité saisie directement. */
export const stockOf = (ctx, articleId) => ctx.list('stock_moves')
  .filter((m) => m.article === articleId)
  .reduce((acc, m) => acc + m.delta, 0);

export default {
  id: 'stock',
  label: 'Stock',
  icon: '📦',
  collections: {
    articles: {
      label: 'Articles',
      singular: 'article',
      title: 'name',
      columns: ['sku', 'name', 'unit', 'stock', 'threshold', 'stockStatus'],
      help: 'Le stock se calcule à partir des mouvements. Un article avec mouvements ne peut pas être supprimé.',
      fields: [
        { key: 'name', label: 'Désignation', type: 'text', required: true, max: 120 },
        { key: 'sku', label: 'Référence', type: 'text', max: 40 },
        { key: 'category', label: 'Catégorie', type: 'text', max: 60 },
        { key: 'unit', label: 'Unité', type: 'select', list: 'units', default: 'pièce' },
        { key: 'purchasePrice', label: "Prix d'achat", type: 'money', min: 0, default: 0 },
        { key: 'salePrice', label: 'Prix de vente', type: 'money', min: 0, default: 0 },
        { key: 'threshold', label: "Seuil d'alerte", type: 'number', min: 0, default: 0 },
      ],
    },
    stock_moves: {
      label: 'Mouvements de stock',
      singular: 'mouvement',
      title: 'reason',
      columns: ['date', 'articleName', 'type', 'qty', 'reason', 'reference'],
      help: 'Entrée : réception. Sortie : consommation ou vente. Ajustement : correction d’inventaire (valeur signée).',
      updatable: false,
      deletable: false,
      fields: [
        { key: 'article', label: 'Article', type: 'ref', ref: 'articles', required: true },
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'type', label: 'Type', type: 'select', options: ['entrée', 'sortie', 'ajustement'], required: true },
        { key: 'qty', label: 'Quantité', type: 'number', required: true },
        { key: 'reason', label: 'Motif', type: 'text', max: 120 },
        { key: 'reference', label: 'Référence document', type: 'text', max: 40 },
        { key: 'delta', label: 'Variation', type: 'number', computed: true },
      ],
    },
  },
  hooks: {
    articles: {
      canDelete(ctx, rec) {
        if (ctx.list('stock_moves').some((m) => m.article === rec.id)) {
          throw new RuleError('Cet article a des mouvements de stock : impossible de le supprimer.', 409);
        }
      },
      enrich(ctx, rec) {
        const stock = stockOf(ctx, rec.id);
        const threshold = rec.threshold || 0;
        const stockStatus = stock <= 0 ? 'Rupture' : stock <= threshold ? 'Seuil' : 'OK';
        return { stock, stockStatus, stockValue: money(stock * (rec.purchasePrice || 0)) };
      },
    },
    stock_moves: {
      beforeSave(ctx, data) {
        const article = ctx.get('articles', data.article);
        if (!data.qty) throw new RuleError('La quantité doit être différente de zéro.', 422);
        if (data.type !== 'ajustement' && data.qty < 0) throw new RuleError('Quantité positive attendue pour une entrée ou une sortie.', 422);
        data.date = data.date || ctx.today;
        data.delta = data.type === 'sortie' ? -data.qty : data.qty;
        if (data.delta < 0) {
          const available = stockOf(ctx, data.article);
          if (available + data.delta < 0) {
            throw new RuleError(`Stock insuffisant pour « ${article.name} » : ${available} disponible(s), ${-data.delta} demandé(s).`, 409);
          }
        }
        return data;
      },
      enrich(ctx, rec) {
        return { articleName: ctx.get('articles', rec.article)?.name ?? '' };
      },
    },
  },
};
