import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { changeQty, checkout, initialize, saveProduct, settle } from '../src/data/shop.ts';
import { change, compactRupiah, report, ticks } from '../src/data/analytics.ts';

// Use the production queries with Node's embedded SQLite engine.
function connect(path = ':memory:') {
  const conn = new DatabaseSync(path);
  const db = {
    execSync: (sql) => conn.exec(sql),
    runSync(sql, ...v) {
      const { changes, lastInsertRowid } = conn.prepare(sql).run(...v);
      return { changes, lastInsertRowId: lastInsertRowid };
    },
    getFirstSync: (sql, ...v) => conn.prepare(sql).get(...v) ?? null,
    getAllSync: (sql, ...v) => conn.prepare(sql).all(...v),
    withTransactionSync(fn) {
      conn.exec('BEGIN');
      try {
        fn();
        conn.exec('COMMIT');
      } catch (e) {
        conn.exec('ROLLBACK');
        throw e;
      }
    },
    close: () => conn.close(),
  };
  initialize(db);
  return db;
}
// Fixed local "now" so day boundaries are deterministic in any time zone.
const now = new Date(2026, 11, 4, 15, 30);
const at = (daysAgo, hour, minute = 0) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute).toISOString();

function sell(db, items, when, method = 'cash') {
  for (const [id, qty] of items) for (let i = 0; i < qty; i++) changeQty(db, id, 1);
  const sale = checkout(db, method, method === 'debt' ? 'Bu Sri' : '');
  db.runSync('UPDATE sales SET created=? WHERE id=?', when, sale);
  return sale;
}
function shop() {
  const db = connect();
  const mi = saveProduct(db, { name: 'Mi goreng', category: 'Sembako', price: 3500, barcode: '' });
  const teh = saveProduct(db, { name: 'Teh botol', category: 'Minuman', price: 5000, barcode: '' });
  sell(db, [[mi, 2]], at(0, 8, 10)); // today 08:10, 7.000 cash
  sell(db, [[teh, 1]], at(0, 8, 50), 'debt'); // today 08:50, 5.000 debt
  sell(
    db,
    [
      [mi, 1],
      [teh, 1],
    ],
    at(0, 14),
  ); // today 14:00, 8.500 cash
  sell(db, [[teh, 2]], at(1, 23, 30)); // yesterday 23:30, 10.000
  sell(db, [[mi, 1]], at(1, 0, 5)); // yesterday 00:05, 3.500
  sell(db, [[mi, 4]], at(9, 10)); // 9 days ago, 14.000
  return { db, mi, teh };
}

test('today, yesterday and all-time totals follow local calendar days', () => {
  const { db } = shop();
  const r = report(db, '7', now);
  assert.deepEqual(r.today, { total: 20500, count: 3, cash: 15500, debt: 5000 });
  assert.deepEqual(r.yesterday, { total: 13500, count: 2, cash: 13500, debt: 0 });
  // At 15:30, only yesterday's 00:05 sale had happened by the same time of day.
  assert.equal(r.yesterdaySoFar, 3500);
  assert.equal(r.overall.total, 48000);
  assert.equal(r.overall.count, 6);
  assert.equal(r.overall.days, 3);
  assert.equal(r.overall.best.total, 20500);
});

test('hour axis spans the busy hours, compares today with yesterday, and keeps empty hours', () => {
  const { db } = shop();
  const { hours } = report(db, '7', now);
  assert.equal(hours[0].hour, 0);
  assert.equal(hours.at(-1).hour, 23);
  assert.equal(hours.length, 24);
  const h8 = hours.find((h) => h.hour === 8);
  assert.deepEqual([h8.today, h8.todayCount, h8.yesterday], [12000, 2, 0]);
  assert.equal(hours.find((h) => h.hour === 23).yesterday, 10000);
  assert.equal(hours.find((h) => h.hour === 12).today, 0);
});

test('range buckets include zero days, scope the split and the top products', () => {
  const { db, mi } = shop();
  const week = report(db, '7', now).range;
  assert.equal(week.unit, 'day');
  assert.equal(week.buckets.length, 7);
  assert.equal(week.buckets.at(-1).total, 20500);
  assert.equal(week.buckets[0].total, 0);
  assert.equal(week.total, 34000);
  assert.equal(report(db, '30', now).range.total, 48000);
  const top = report(db, '30', now).top;
  assert.equal(top[0].productId, mi);
  assert.deepEqual([top[0].qty, top[0].revenue], [8, 28000]);
  // Renamed products keep their history under the receipt name.
  const all = report(db, 'all', now).range;
  assert.equal(all.buckets.length, 10);
  assert.equal(all.total, 48000);
});

test('long histories roll up by month and settling a debt never changes sales totals', () => {
  const { db } = shop();
  const old = sell(db, [[1, 1]], at(70, 9), 'debt');
  const before = report(db, 'all', now);
  assert.equal(before.range.unit, 'month');
  assert.equal(
    before.range.buckets.reduce((n, b) => n + b.total, 0),
    before.overall.total,
  );
  settle(db, old);
  assert.equal(report(db, 'all', now).overall.total, before.overall.total);
});

test('empty shop and formatting helpers', () => {
  const r = report(connect(), 'all', now);
  assert.equal(r.overall.total, 0);
  assert.equal(r.range.buckets.length, 1);
  assert.equal(r.top.length, 0);
  assert.equal(change(150, 100), 50);
  assert.equal(change(5, 0), null);
  assert.equal(compactRupiah(3500), 'Rp3.500');
  assert.equal(compactRupiah(12500), 'Rp12,5rb');
  assert.equal(compactRupiah(1250000), 'Rp1,3jt');
  assert.deepEqual(ticks(20500), [10000, 20000, 30000]);
  assert.deepEqual(ticks(0), [1000, 2000, 3000]);
});
