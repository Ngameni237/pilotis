import { RuleError } from '../server/errors.js';
import { hashPassword } from '../server/security.js';

export const ROLE_LABELS = {
  admin: 'Administrateur',
  direction: 'Direction',
  rh: 'Ressources humaines',
  stock: 'Magasinier',
  ventes: 'Ventes',
  achats: 'Achats',
  caissier: 'Caisse / trésorerie',
  lecture: 'Lecture seule',
};

/* Droits par rôle : niveau 'write' (lecture + écriture), 'read' ou absent (aucun accès). */
export const ROLES = {
  admin: { '*': 'write' },
  direction: { '*': 'write', administration: 'read' },
  rh: { rh: 'write', tresorerie: 'read' },
  stock: { stock: 'write', achats: 'read' },
  ventes: { ventes: 'write', stock: 'read', tresorerie: 'read' },
  achats: { achats: 'write', stock: 'read' },
  caissier: { tresorerie: 'write', ventes: 'read', achats: 'read' },
  lecture: { rh: 'read', stock: 'read', ventes: 'read', achats: 'read', tresorerie: 'read' },
};

/* Administration : comptes utilisateurs. Paramètres et journal sont gérés par le noyau. */
export default {
  id: 'administration',
  label: 'Administration',
  icon: '⚙️',
  collections: {
    users: {
      label: 'Utilisateurs',
      singular: 'utilisateur',
      title: 'name',
      columns: ['login', 'name', 'roleLabel', 'active'],
      help: 'Chaque utilisateur n’accède qu’aux modules de son rôle. Les mots de passe ne sont jamais affichés.',
      secret: ['passwordHash'],
      fields: [
        { key: 'login', label: 'Identifiant', type: 'text', required: true, max: 40 },
        { key: 'name', label: 'Nom affiché', type: 'text', required: true, max: 100 },
        { key: 'role', label: 'Rôle', type: 'select', options: Object.keys(ROLE_LABELS), required: true },
        { key: 'password', label: 'Mot de passe', type: 'password', required: true, max: 200 },
        { key: 'active', label: 'Compte actif', type: 'bool', default: true },
      ],
    },
  },
  hooks: {
    users: {
      beforeSave(ctx, data, prev, id) {
        const wanted = data.login.toLowerCase();
        if (ctx.list('users').some((u) => u.login.toLowerCase() === wanted && u.id !== id)) {
          throw new RuleError('Cet identifiant est déjà utilisé.', 409);
        }
        const minLength = ctx.settings().security.minPasswordLength;
        if (data.active === false && data.role === 'admin') {
          const otherActiveAdmins = ctx.list('users').filter((u) => u.role === 'admin' && u.active !== false && u.id !== id);
          if (!otherActiveAdmins.length) throw new RuleError('Il doit rester au moins un administrateur actif.', 409);
        }
        if (data.password !== undefined) {
          if (data.password && data.password.length < minLength) throw new RuleError(`Mot de passe : ${minLength} caractères minimum.`, 422);
          if (data.password) data.passwordHash = hashPassword(data.password);
          delete data.password;
        }
        return data;
      },
      canDelete(ctx, rec) {
        if (ctx.user?.login === rec.login) throw new RuleError('Vous ne pouvez pas supprimer votre propre compte.', 409);
        const admins = ctx.list('users').filter((u) => u.role === 'admin');
        if (rec.role === 'admin' && admins.length <= 1) throw new RuleError('Il doit rester au moins un administrateur.', 409);
      },
      enrich(ctx, rec) {
        return { roleLabel: ROLE_LABELS[rec.role] ?? rec.role };
      },
    },
  },
};
