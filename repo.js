/* Accès générique aux enregistrements (synchrone : appelé dans une transaction du noyau). */
export function createRepo(db) {
  const getStmt = db.prepare('SELECT data FROM records WHERE collection = ? AND id = ?');
  const listStmt = db.prepare('SELECT id, data FROM records WHERE collection = ? ORDER BY rowid');
  const upsertStmt = db.prepare(`INSERT INTO records (collection, id, data, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`);
  const deleteStmt = db.prepare('DELETE FROM records WHERE collection = ? AND id = ?');
  const counterStmt = db.prepare(`INSERT INTO counters (name, value) VALUES (?, 1)
    ON CONFLICT (name) DO UPDATE SET value = value + 1`);
  const counterGet = db.prepare('SELECT value FROM counters WHERE name = ?');

  return {
    get(collection, id) {
      const row = getStmt.get(collection, String(id));
      return row ? { id: String(id), ...JSON.parse(row.data) } : null;
    },
    list(collection) {
      return listStmt.all(collection).map((r) => ({ id: r.id, ...JSON.parse(r.data) }));
    },
    put(collection, id, data, now) {
      upsertStmt.run(collection, String(id), JSON.stringify(data), now, now);
    },
    remove(collection, id) {
      deleteStmt.run(collection, String(id));
    },
    nextSequence(name) {
      counterStmt.run(name);
      return counterGet.get(name).value;
    },
  };
}
