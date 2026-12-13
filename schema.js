import { RuleError } from './errors.js';
import { validDate, money } from './dates.js';

/* Validation déclarative : chaque module décrit ses champs, le noyau les applique partout. */
export function validate(fields, input, { partial = false } = {}) {
  const out = {};
  const errors = [];
  const body = input && typeof input === 'object' ? input : {};
  for (const f of fields) {
    if (f.computed) continue;
    if (!(f.key in body)) {
      if (!partial) {
        if (f.required && f.default === undefined) errors.push(`${f.label} est obligatoire.`);
        else if (f.default !== undefined) out[f.key] = f.default;
      }
      continue;
    }
    if (f.type === 'password' && partial && body[f.key] === '') continue; // « inchangé »
    try {
      out[f.key] = coerce(f, body[f.key]);
      if (f.required && (out[f.key] === null || out[f.key] === '')) errors.push(`${f.label} est obligatoire.`);
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (errors.length) throw new RuleError(errors.join(' '), 422);
  return out;
}

function coerce(f, v) {
  switch (f.type) {
    case 'text':
    case 'textarea':
    case 'email':
    case 'password':
      if (v == null) return '';
      return String(v).trim().slice(0, f.max ?? 500);
    case 'number':
    case 'money': {
      if (v === '' || v == null) return null;
      const n = Number(v);
      if (!Number.isFinite(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
        throw new RuleError(`${f.label} : valeur invalide.`, 422);
      }
      return f.type === 'money' ? money(n) : n;
    }
    case 'date':
      if (v === '' || v == null) return null;
      if (!validDate(v)) throw new RuleError(`${f.label} : date invalide (AAAA-MM-JJ).`, 422);
      return v;
    case 'bool':
      return Boolean(v);
    case 'select':
      if (v === '' || v == null) return null;
      if (!f.options.includes(v)) throw new RuleError(`${f.label} : valeur non autorisée.`, 422);
      return v;
    case 'ref':
      return v === '' || v == null ? null : String(v);
    case 'lines': {
      if (!Array.isArray(v)) throw new RuleError(`${f.label} : liste attendue.`, 422);
      if (v.length > 200) throw new RuleError(`${f.label} : 200 lignes maximum.`, 422);
      return v.map((line, i) => {
        const out = {};
        for (const lf of f.lineFields) {
          try {
            out[lf.key] = coerce(lf, line?.[lf.key]);
          } catch (err) {
            throw new RuleError(`Ligne ${i + 1} : ${err.message}`, 422);
          }
          if (lf.required && (out[lf.key] === null || out[lf.key] === '')) {
            throw new RuleError(`Ligne ${i + 1} : ${lf.label} est obligatoire.`, 422);
          }
        }
        return out;
      });
    }
    default:
      throw new RuleError(`Type de champ inconnu : ${f.type}`, 500);
  }
}
