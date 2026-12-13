import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/index.js';

test('parcours HTTP complet en mode démonstration', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pilotis-'));
  const app = await createApp({ dbFile: path.join(dir, 'p.db'), mode: 'demo' });
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = async (method, p, body, token) => {
    const res = await fetch(base + p, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, data: text ? JSON.parse(text) : null };
  };
  try {
    const health = await call('GET', '/api/health');
    assert.equal(health.data.configured, true);
    assert.equal(health.data.mode, 'demo');

    assert.equal((await call('GET', '/api/me')).status, 401);
    assert.equal((await call('POST', '/api/login', { login: 'admin', password: 'mauvais' })).status, 401);
    const login = await call('POST', '/api/login', { login: 'admin', password: 'demo1234' });
    const t = login.data.token;

    const me = await call('GET', '/api/me', undefined, t);
    assert.equal(me.data.user.role, 'admin');
    assert.ok(me.data.modules.some((m) => m.id === 'ventes'));

    const dash = await call('GET', '/api/reports/dashboard', undefined, t);
    assert.equal(dash.data.series.length, 6);
    assert.ok(dash.data.kpis.headcount >= 15);

    const invoices = await call('GET', '/api/c/invoices', undefined, t);
    assert.ok(invoices.data.length >= 5);
    assert.match(invoices.data[0].number, /^FAC-\d{4}-\d{4}$/);

    const created = await call('POST', '/api/c/customers', { name: 'Nouveau client HTTP' }, t);
    assert.equal(created.status, 201);
    const bad = await call('POST', '/api/c/customers', { name: '' }, t);
    assert.equal(bad.status, 422);

    const payroll = await call('GET', '/api/reports/payroll', undefined, t);
    assert.ok(payroll.data.lines.length >= 1);

    const lecteur = await call('POST', '/api/login', { login: 'lecture', password: 'demo1234' });
    const refused = await call('POST', '/api/c/customers', { name: 'Refusé' }, lecteur.data.token);
    assert.equal(refused.status, 403);

    const xss = await call('POST', '/api/c/customers', { name: '<img src=x onerror=alert(1)>' }, t);
    assert.equal(xss.status, 201, 'le texte est stocké tel quel et échappé à l\'affichage');

    assert.equal((await call('POST', '/api/logout', undefined, t)).status, 204);
    assert.equal((await call('GET', '/api/me', undefined, t)).status, 401);
    const page = await fetch(base + '/');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
  } finally {
    await new Promise((r) => app.server.close(r));
    app.db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
