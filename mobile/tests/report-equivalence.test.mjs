import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { connect } from './sqlite.mjs';
import { report } from '../src/data/analytics.ts';
import { report as reference } from './report-reference.ts';

// Deterministic pseudo-random numbers, so a failure reproduces.
function random(seed) {
  return () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

// Few distinct prices, so products often tie on revenue and quantity and the tie-break is tested.
const price = (p) => 500 * ((p % 3) + 1);

/** A shop with sales scattered over `days`, at any minute of the day, around a fixed "now". */
function shop(seed, days, now) {
  const rnd = random(seed);
  const db = connect();
  db.withTransactionSync(() => {
    for (let p = 1; p <= 12; p++)
      db.runSync('INSERT INTO products(name,category,price,barcode) VALUES(?,?,?,NULL)', 'P' + p, 'Sembako', price(p));
    const times = [];
    const sales = Math.floor(rnd() * 60) + 1;
    for (let i = 0; i < sales; i++) {
      const at = new Date(now);
      at.setDate(at.getDate() - Math.floor(rnd() * days));
      at.setHours(Math.floor(rnd() * 24), Math.floor(rnd() * 60), Math.floor(rnd() * 60), Math.floor(rnd() * 1000));
      times.push(at.getTime());
    }
    // Boundaries random times would rarely hit: the same-time-yesterday cut-off, both ends of a day.
    const day = (offset, h, m, s = 0, ms = 0) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset, h, m, s, ms).getTime();
    const [h, m] = [now.getHours(), now.getMinutes()];
    times.push(day(1, h, m, 59, 999), day(1, h, m + 1), day(1, 0, 0), day(1, 23, 59, 59, 999), day(0, 0, 0));
    times.push(day(6, 0, 0), day(7, 23, 59, 59, 999), day(29, 0, 0), day(30, 23, 59, 59, 999));
    times.sort((a, b) => a - b); // ids follow time, as they do in the app
    times.forEach((t, i) => {
      const id = i + 1;
      const debt = rnd() < 0.2;
      const items = [...new Set([1, 2, 3].map(() => Math.floor(rnd() * 12) + 1))];
      const qty = items.map(() => Math.floor(rnd() * 3) + 1);
      const total = items.reduce((n, p, k) => n + price(p) * qty[k], 0);
      db.runSync(
        'INSERT INTO sales(id,created,method,customer,total,settled) VALUES(?,?,?,?,?,NULL)',
        id, new Date(t).toISOString(), debt ? 'debt' : 'cash', debt ? 'Bu Sri' : null, total,
      );
      // Occasionally a renamed product, so "latest receipt name wins" is exercised.
      items.forEach((p, k) =>
        db.runSync('INSERT INTO lines VALUES(?,?,?,?,?)', id, p, 'P' + p + (rnd() < 0.1 ? ' baru' : ''), price(p), qty[k]),
      );
    });
  });
  return db;
}

test('SQL report matches the reference implementation on random shops', () => {
  const nows = [new Date(2026, 11, 4, 15, 30), new Date(2026, 0, 1, 0, 2), new Date(2026, 2, 8, 23, 59)];
  let checked = 0;
  for (let seed = 1; seed <= 40; seed++)
    for (const now of nows) {
      const db = shop(seed, seed % 4 === 0 ? 400 : 45, now);
      for (const range of ['7', '30', 'all'])
        assert.deepEqual(report(db, range, now), reference(db, range, now), `seed ${seed}, now ${now.toISOString()}, range ${range}`);
      checked++;
    }
  assert.equal(checked, 120);
});

// Local days and hours depend on the time zone, and daylight-saving changes only exist in some.
// Re-run this file in zones that cover them, whatever zone the machine running the tests is in.
if (!process.env.REPORT_TZ)
  test('SQL report matches the reference in other time zones', () => {
    // Jakarta: the shop's zone. New York: daylight saving. Chatham: +12:45 with daylight saving.
    // Without NODE_TEST_CONTEXT: inherited from this runner, it makes the child silently run nothing.
    const { NODE_TEST_CONTEXT, ...env } = process.env;
    for (const zone of ['Asia/Jakarta', 'America/New_York', 'Pacific/Chatham']) {
      const run = spawnSync(
        process.execPath,
        ['--experimental-strip-types', '--test', fileURLToPath(import.meta.url)],
        { env: { ...env, TZ: zone, REPORT_TZ: zone }, encoding: 'utf8' },
      );
      assert.equal(run.status, 0, zone + ':\n' + run.stdout);
      assert.match(run.stdout, /# pass 1\n# fail 0/, zone + ' ran no tests:\n' + run.stdout);
    }
  });
