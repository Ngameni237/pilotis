import crypto from 'node:crypto';
import { RuleError } from './errors.js';

/* Mots de passe : scrypt (intégré à Node.js), jamais stockés en clair. */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt$${salt}$${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored || '').split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  return crypto.timingSafeEqual(crypto.scryptSync(String(password), salt, expected.length), expected);
}

export function checkPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 200) {
    throw new RuleError('Mot de passe : 8 caractères minimum.', 400);
  }
  return value;
}

export const newToken = () => crypto.randomBytes(32).toString('hex');
