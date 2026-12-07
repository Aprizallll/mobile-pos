// Timing for the data paths that grow with the shop's history. Not part of `npm test`:
// timings vary by machine, so this prints numbers instead of asserting them.
// Run from mobile/: npm run bench
import { connect } from './sqlite.mjs';
import * as shop from '../src/data/shop.ts';
import { report } from '../src/data/analytics.ts';

const days = Number(process.env.DAYS ?? 365);
const perDay = Number(process.env.PER_DAY ?? 150);
const db = connect();
db.withTransactionSync(() => {
  for (let i = 1; i <= 300; i++)
    db.runSync(
      'INSERT INTO products(name,category,price,barcode) VALUES(?,?,?,?)',
      'Produk ' + i, 'Sembako', 1000 + i * 10, String(8990000000000 + i),
    );
  const start = new Date();
  start.setDate(start.getDate() - days + 1);
  start.setHours(7, 0, 0, 0);
  let id = 0;
  for (let d = 0; d < days; d++)
    for (let k = 0; k < perDay; k++) {
      id++;
      const items = [...new Set([(id * 7) % 300 + 1, (id * 13) % 300 + 1, (id * 29) % 300 + 1])];
      const debt = k % 10 === 0;
      const when = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d, 7, k * 5);
      db.runSync(
        'INSERT INTO sales(id,created,method,customer,total,settled) VALUES(?,?,?,?,?,?)',
        id, when.toISOString(), debt ? 'debt' : 'cash', debt ? 'Bu Sri' : null,
        items.reduce((n, p) => n + 1000 + p * 10, 0), debt && k % 20 === 0 ? when.toISOString() : null,
      );
      for (const p of items) db.runSync('INSERT INTO lines VALUES(?,?,?,?,?)', id, p, 'Produk ' + p, 1000 + p * 10, 1);
    }
  for (let p = 1; p <= 5; p++) db.runSync('INSERT INTO cart VALUES(?,?)', p, 2);
});

const time = (label, fn, n = 5) => {
  fn();
  const t = performance.now();
  for (let i = 0; i < n; i++) fn();
  console.log(label.padEnd(36), ((performance.now() - t) / n).toFixed(1).padStart(7) + ' ms');
};
const count = (sql) => db.getFirstSync(sql).n;
console.log(`${count('SELECT count(*) n FROM sales')} sales, ${count('SELECT count(*) n FROM lines')} lines (${days} days × ${perDay}/day)\n`);
for (const name of ['products', 'cart', 'history', 'debts', 'openDebtCount', 'hasSales'])
  if (shop[name]) time(name + '()', () => shop[name](db));
for (const range of ['7', '30', 'all']) time(`report('${range}')`, () => report(db, range));
