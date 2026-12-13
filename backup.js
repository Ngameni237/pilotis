import fs from 'node:fs';
import path from 'node:path';

/* Sauvegarde cohérente de la base (VACUUM INTO : copie propre, sans arrêter l'application). */
export function backupNow(db, dir, label = 'auto') {
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const file = path.join(dir, `pilotis-${label}-${stamp}.db`);
  db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
  return file;
}

/* Conserve les `keep` sauvegardes les plus récentes. */
export function pruneBackups(dir, keep) {
  if (!fs.existsSync(dir)) return [];
  const files = fs.readdirSync(dir)
    .filter((f) => /^pilotis-.*\.db$/.test(f))
    .map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  const removed = files.slice(keep).map(({ f }) => f);
  for (const f of removed) fs.rmSync(path.join(dir, f));
  return removed;
}

/* Sauvegarde planifiée ; le minuteur est `unref` pour ne pas bloquer l'arrêt. */
export function scheduleBackups(db, { dir, keep, everyHours, log }) {
  const run = () => {
    try {
      const file = backupNow(db, dir, 'auto');
      pruneBackups(dir, keep);
      log('info', 'Sauvegarde automatique créée', { file });
    } catch (err) {
      log('error', 'Échec de la sauvegarde automatique', { error: err.message });
    }
  };
  const timer = setInterval(run, everyHours * 3600 * 1000);
  timer.unref();
  return { runNow: run, stop: () => clearInterval(timer) };
}
