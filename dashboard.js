import { money, monthOf, addDays } from '../server/dates.js';

/* Tableau de bord transverse : lit tous les modules, n'écrit rien. */
export default {
  id: 'dashboard',
  label: 'Tableau de bord',
  icon: '📊',
  collections: {},
  reports: {
    dashboard(ctx, { date }) {
      const day = date || ctx.today;
      const month = monthOf(day);
      const inMonth = (d) => typeof d === 'string' && d.startsWith(month);
      const invoices = ctx.list('invoices');
      const payments = ctx.list('payments');
      const confirmed = invoices.filter((i) => i.status === 'confirmed');
      const paidOf = (id) => money(payments.filter((p) => p.invoice === id).reduce((a, p) => a + p.amount, 0));
      const openOf = (i) => money(i.total - paidOf(i.id));
      const overdue = confirmed.filter((i) => openOf(i) > 0.001 && i.dueDate && i.dueDate < day);
      const receivables = money(confirmed.reduce((a, i) => a + openOf(i), 0));
      const revenueMonth = money(confirmed.filter((i) => inMonth(i.confirmedOn)).reduce((a, i) => a + i.total, 0));

      const orders = ctx.list('purchase_orders');
      const purchasesMonth = money(orders.filter((o) => o.status === 'received' && inMonth(o.receivedOn))
        .reduce((a, o) => a + o.total, 0));
      const moves = ctx.list('stock_moves');
      const stockRows = ctx.list('articles').map((a) => {
        const stock = moves.filter((m) => m.article === a.id).reduce((acc, m) => acc + m.delta, 0);
        return { id: a.id, name: a.name, stock, threshold: a.threshold || 0, value: money(stock * (a.purchasePrice || 0)) };
      });
      const lowStock = stockRows.filter((r) => r.stock <= r.threshold).sort((a, b) => a.stock - b.stock).slice(0, 10);
      const stockValue = money(stockRows.reduce((a, r) => a + r.value, 0));

      const transactions = ctx.list('transactions');
      const cash = money(transactions.reduce((a, t) => a + (t.type === 'entrée' ? t.amount : -t.amount), 0));
      const active = ctx.list('employees').filter((e) => e.status !== 'parti').length;
      const sheetsToday = ctx.list('timesheets').filter((t) => t.date === day);
      const presentToday = sheetsToday.filter((t) => t.status === 'présent').length;
      const payroll = ctx.report('payroll', { month });

      const series = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(`${month}-01T00:00:00Z`);
        d.setUTCMonth(d.getUTCMonth() - i);
        const key = d.toISOString().slice(0, 7);
        series.push({
          month: key,
          revenue: money(confirmed.filter((x) => x.confirmedOn && x.confirmedOn.startsWith(key))
            .reduce((a, x) => a + x.total, 0)),
          expenses: money(transactions.filter((t) => t.type === 'sortie' && (t.date || '').startsWith(key))
            .reduce((a, t) => a + t.amount, 0)),
        });
      }

      const alerts = [];
      if (overdue.length) alerts.push({ level: 'warn', text: `${overdue.length} facture(s) en retard de paiement.` });
      if (lowStock.length) {
        const out = lowStock.filter((r) => r.stock <= 0).length;
        alerts.push({ level: 'warn', text: `${lowStock.length} article(s) sous leur seuil dont ${out} en rupture.` });
      }
      const waiting = orders.filter((o) => o.status === 'ordered').length;
      if (waiting) alerts.push({ level: 'info', text: `${waiting} commande(s) fournisseur en attente de réception.` });
      const unrecorded = active - sheetsToday.length;
      const restDay = new Date(`${day}T12:00:00Z`).getUTCDay() === 0 && sheetsToday.length === 0;
      if (active && unrecorded > 0 && !restDay) alerts.push({ level: 'info', text: `${unrecorded} présence(s) non renseignée(s) pour cette date.` });
      if (cash < 0) alerts.push({ level: 'warn', text: 'Trésorerie négative.' });
      if (!alerts.length) alerts.push({ level: 'ok', text: 'Aucune alerte : tout est en ordre.' });

      return {
        date: day,
        month,
        currency: ctx.settings().currency,
        kpis: {
          revenueMonth,
          purchasesMonth,
          receivables,
          overdue: overdue.length,
          stockValue,
          cash,
          headcount: active,
          presentToday,
          payrollMonth: payroll.totals.total,
        },
        series,
        lowStock,
        alerts,
        activity: ctx.recentAudit(8),
      };
    },
  },
};
