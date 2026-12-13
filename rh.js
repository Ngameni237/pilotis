import { money } from '../server/dates.js';
import { RuleError } from '../server/errors.js';

export const POSTES = ['Rouleur', 'Masseur', 'Agent de production', 'Administratif', 'Commercial', 'Autre'];
const sum = (rows, key) => rows.reduce((a, r) => a + (Number(r[key]) || 0), 0);

/* Ressources humaines : employés, feuilles de présence, paie mensuelle. */
export default {
  id: 'rh',
  label: 'Ressources humaines',
  icon: '👥',
  collections: {
    employees: {
      label: 'Employés',
      singular: 'employé',
      title: 'name',
      columns: ['name', 'role', 'hourlyRate', 'hiredOn', 'status'],
      help: 'Un employé qui a des présences ne peut pas être supprimé : passez-le au statut « parti ».',
      fields: [
        { key: 'name', label: 'Nom complet', type: 'text', required: true, max: 100 },
        { key: 'role', label: 'Poste', type: 'select', options: POSTES, required: true },
        { key: 'hourlyRate', label: 'Taux horaire', type: 'money', required: true, min: 0 },
        { key: 'hiredOn', label: "Date d'embauche", type: 'date', required: true },
        { key: 'phone', label: 'Téléphone', type: 'text', max: 40 },
        { key: 'status', label: 'Statut', type: 'select', options: ['actif', 'parti'], default: 'actif' },
      ],
    },
    timesheets: {
      label: 'Présences',
      singular: 'présence',
      title: 'date',
      columns: ['date', 'employeeName', 'status', 'hours', 'overtime'],
      help: 'Une seule feuille par employé et par jour : enregistrer à nouveau met à jour la feuille existante.',
      idFrom: (d) => `${d.date}_${d.employee}`,
      upsert: true,
      fields: [
        { key: 'employee', label: 'Employé', type: 'ref', ref: 'employees', required: true },
        { key: 'date', label: 'Date', type: 'date', required: true },
        { key: 'status', label: 'Statut', type: 'select', options: ['présent', 'absent', 'congé'], required: true, default: 'présent' },
        { key: 'hours', label: 'Heures travaillées', type: 'number', min: 0, max: 24 },
        { key: 'overtime', label: 'Heures supplémentaires', type: 'number', min: 0, max: 12, default: 0 },
        { key: 'note', label: 'Note', type: 'text', max: 200 },
      ],
    },
  },
  hooks: {
    employees: {
      canDelete(ctx, rec) {
        if (ctx.list('timesheets').some((t) => t.employee === rec.id)) {
          throw new RuleError('Cet employé a des présences enregistrées : passez-le au statut « parti ».', 409);
        }
      },
    },
    timesheets: {
      beforeSave(ctx, data) {
        if (data.status !== 'présent') {
          data.hours = 0;
          data.overtime = 0;
        } else if (data.hours == null) {
          data.hours = 8;
        }
        if (data.overtime == null) data.overtime = 0;
        return data;
      },
      enrich(ctx, rec) {
        return { employeeName: ctx.get('employees', rec.employee)?.name ?? '' };
      },
    },
  },
  reports: {
    /* Paie du mois (Cameroun) : brut = heures × taux + heures supplémentaires majorées ;
       retenues CNPS salariales (plafonnées) ; IRPP selon le barème configuré ; net ; charges patronales. */
    payroll(ctx, { month }) {
      const m = month || ctx.today.slice(0, 7);
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) throw new RuleError('Mois invalide (AAAA-MM).', 422);
      const settings = ctx.settings();
      const multiplier = settings.overtimeMultiplier;
      const pay = settings.payroll;
      const employerRate = pay.cnpsEmployerPension + pay.cnpsFamilyAllowance + pay.cnpsOccupationalRisk;
      const sheets = ctx.list('timesheets').filter((t) => t.date.startsWith(m));
      const lines = ctx.list('employees')
        .map((e) => {
          const mine = sheets.filter((t) => t.employee === e.id);
          const worked = mine.filter((t) => t.status === 'présent');
          const hours = sum(worked, 'hours');
          const overtime = sum(mine, 'overtime');
          const normalPay = money(hours * e.hourlyRate);
          const overtimePay = money(overtime * e.hourlyRate * multiplier);
          const gross = money(normalPay + overtimePay);
          const cnpsBase = Math.min(gross, pay.cnpsCeiling);
          const cnpsEmployee = money(cnpsBase * pay.cnpsEmployeePension / 100);
          const irppAmount = irpp(gross - cnpsEmployee, pay.irppBrackets);
          const net = money(gross - cnpsEmployee - irppAmount);
          const employerCharges = money(cnpsBase * employerRate / 100);
          return {
            id: e.id,
            name: e.name,
            role: e.role,
            rate: e.hourlyRate,
            days: worked.length,
            absences: mine.filter((t) => t.status === 'absent').length,
            leaves: mine.filter((t) => t.status === 'congé').length,
            hours,
            overtime,
            normalPay,
            overtimePay,
            total: gross,
            cnpsEmployee,
            irpp: irppAmount,
            net,
            employerCharges,
            totalCost: money(gross + employerCharges),
          };
        })
        .filter((l) => l.days || l.absences || l.leaves)
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      const totals = Object.fromEntries(['normalPay', 'overtimePay', 'total', 'cnpsEmployee', 'irpp', 'net', 'employerCharges', 'totalCost']
        .map((k) => [k, money(sum(lines, k))]));
      const warnings = [];
      if (!pay.verified) warnings.push('Taux de paie non vérifiés : à valider avec votre expert-comptable (paramètres).');
      if (!pay.irppBrackets.length) warnings.push('Barème IRPP non configuré : l’impôt sur le revenu est compté à 0.');
      return { month: m, multiplier, rates: pay, lines, totals, warnings };
    },
  },
};

/* Impôt progressif par tranches : chaque tranche n'est taxée qu'à son taux. */
export function irpp(taxable, brackets) {
  if (!brackets || !brackets.length || taxable <= 0) return 0;
  let tax = 0;
  let lower = 0;
  for (const b of brackets) {
    const upper = b.upTo ?? Infinity;
    if (taxable <= lower) break;
    tax += (Math.min(taxable, upper) - lower) * b.rate / 100;
    lower = upper;
  }
  return money(tax);
}
