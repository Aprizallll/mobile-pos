import test from 'node:test';
import assert from 'node:assert/strict';
import { connect } from './sqlite.mjs';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  cart,
  changeQty,
  checkout,
  debts,
  hasSales,
  history,
  initialize,
  lookup,
  openDebtCount,
  products,
  receipt,
  saleById,
  saveProduct,
  settle,
  totalCart,
} from '../src/data/shop.ts';
import { exportBackup, restoreBackup } from '../src/data/backup.ts';

const draft = { name: 'Mi goreng', category: 'Sembako', price: 3500, barcode: '8991234567897' };
const add = (db, extra = {}) => saveProduct(db, { ...draft, ...extra });

test('register and look up a scanned code, preserving leading zeroes and rejecting duplicates', () => {
  const db = connect();
  assert.equal(lookup(db, '123456789012'), null);
  const id = add(db, { barcode: '123456789012' });
  assert.equal(lookup(db, '0123456789012').id, id);
  assert.equal(lookup(db, '123456789012').price, 3500);
  assert.throws(() => add(db, { barcode: '0123456789012' }), /sudah dipakai/);
  add(db, { barcode: '00012345' });
  assert.equal(lookup(db, '00012345').barcode, '00012345');
  assert.equal(cart(db).length, 0);
});

test('unbarcoded products, whole-rupiah validation, and quantity controls', () => {
  const db = connect(),
    egg = add(db, { name: 'Telur', barcode: null }),
    rice = add(db, { name: 'Beras', barcode: '' });
  assert.throws(() => add(db, { price: 0.5 }), /harga/);
  assert.equal(products(db).length, 2);
  changeQty(db, egg, 1);
  changeQty(db, egg, 1);
  changeQty(db, rice, 1);
  assert.equal(totalCart(cart(db)), 10500);
  changeQty(db, rice, -1);
  changeQty(db, egg, -1);
  assert.equal(cart(db).length, 1);
  assert.equal(totalCart(cart(db)), 3500);
});

test('checkout is atomic, keeps original receipt prices, and rejects repeated submission', () => {
  const db = connect(),
    id = add(db);
  changeQty(db, id, 1);
  changeQty(db, id, 1);
  db.execSync(
    "CREATE TRIGGER fail_line BEFORE INSERT ON lines BEGIN SELECT RAISE(ABORT,'simulated failure'); END;",
  );
  assert.throws(() => checkout(db, 'cash'), /simulated failure/);
  assert.equal(history(db).length, 0);
  assert.equal(cart(db)[0].qty, 2);
  db.execSync('DROP TRIGGER fail_line');
  const sale = checkout(db, 'cash');
  assert.throws(() => checkout(db, 'cash'), /kosong/);
  saveProduct(db, { ...draft, name: 'Mi baru', price: 4000 }, id);
  assert.equal(history(db)[0].total, 7000);
  assert.equal(receipt(db, sale)[0].name, 'Mi goreng');
  assert.equal(receipt(db, sale)[0].price, 3500);
});

test('debt requires a customer and repayment never creates another sale', () => {
  const db = connect(),
    id = add(db);
  changeQty(db, id, 1);
  assert.throws(() => checkout(db, 'debt', '  '), /pelanggan/);
  const sale = checkout(db, 'debt', ' Bu Rina ');
  assert.equal(history(db)[0].customer, 'Bu Rina');
  settle(db, sale);
  const when = history(db)[0].settled;
  assert.ok(when);
  settle(db, sale);
  assert.equal(history(db)[0].settled, when);
  assert.equal(history(db).length, 1);
});

test('targeted sales queries agree with the full history', () => {
  const db = connect(),
    id = add(db);
  assert.equal(hasSales(db), false);
  assert.equal(saleById(db, 1), null);
  const sell = (method) => (changeQty(db, id, 1), checkout(db, method, 'Bu Rina'));
  const cash = sell('cash');
  const open = sell('debt');
  const paid = sell('debt');
  settle(db, paid);
  assert.equal(hasSales(db), true);
  assert.deepEqual(saleById(db, open), history(db).find((s) => s.id === open));
  // Utang lists only debt sales, newest first, and the badge counts the unpaid ones.
  assert.deepEqual(
    debts(db).map((s) => s.id),
    [paid, open],
  );
  assert.deepEqual(debts(db), history(db).filter((s) => s.method === 'debt'));
  assert.equal(openDebtCount(db), 1);
  assert.ok(!debts(db).some((s) => s.id === cash));
});

test('persist catalog and unfinished cart across close/reopen; preserve newer schema', () => {
  const dir = mkdtempSync(join(tmpdir(), 'toko-test-'));
  try {
    const path = join(dir, 'shop.db');
    let db = connect(path);
    const id = add(db);
    changeQty(db, id, 1);
    db.close();
    db = connect(path);
    assert.equal(cart(db)[0].id, id);
    db.execSync('PRAGMA user_version=3');
    assert.throws(() => initialize(db), /lebih baru/);
    assert.equal(products(db).length, 1);
    db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('restored backup retains a debt receipt, repayment, products, and open cart', () => {
  const db = connect(),
    id = add(db);
  changeQty(db, id, 1);
  settle(db, checkout(db, 'debt', 'Ibu'));
  changeQty(db, id, 1);
  const backup = exportBackup(db),
    fresh = connect();
  restoreBackup(fresh, backup);
  assert.equal(exportBackup(fresh), backup);
  assert.throws(() => restoreBackup(fresh, backup), /kosong/);
});
test('malformed or inconsistent backup rolls back all inserted rows', () => {
  const db = connect(),
    id = add(db);
  changeQty(db, id, 1);
  checkout(db, 'cash');
  const fresh = connect(),
    data = JSON.parse(exportBackup(db));
  data.sales[0].total++;
  assert.throws(() => restoreBackup(fresh, JSON.stringify(data)));
  assert.equal(products(fresh).length, 0);
  assert.equal(history(fresh).length, 0);
  assert.throws(() => restoreBackup(fresh, '{}'));
  assert.throws(() => restoreBackup(fresh, 'broken'));
  // Times must be in the exact UTC form the app writes: reports compare them as text.
  for (const created of ['2026-12-04 10:00', '2026-12-04T17:00:00+07:00', 'Dec 4 2026']) {
    const edited = JSON.parse(exportBackup(db));
    edited.sales[0].created = created;
    assert.throws(() => restoreBackup(fresh, JSON.stringify(edited)), /tidak valid/);
  }
  restoreBackup(fresh, exportBackup(db));
  assert.equal(history(fresh).length, 1);
});

const image =
  'data:image/png;base64,' +
  readFileSync(new URL('../../docs/fixtures/ean13-5901234123457.png', import.meta.url)).toString(
    'base64',
  );
test('upgrade an existing shop and attach, retain, replace and remove a catalog photo', () => {
  const db = connect(),
    id = add(db);
  changeQty(db, id, 1);
  db.execSync('DROP TABLE product_photos; PRAGMA user_version=1;');
  initialize(db);
  assert.equal(cart(db)[0].photoRevision, 0);
  saveProduct(db, { ...draft, photo: image }, id);
  assert.equal(lookup(db, draft.barcode).photoRevision, 1);
  saveProduct(db, { ...draft, price: 4500 }, id);
  assert.equal(db.getFirstSync('SELECT uri FROM product_photos').uri, image);
  saveProduct(db, { ...draft, photo: image }, id);
  assert.equal(products(db)[0].photoRevision, 2);
  assert.throws(() =>
    saveProduct(db, { ...draft, name: 'Rusak', photo: 'https://example.com/photo.jpg' }, id),
  );
  assert.equal(cart(db)[0].name, draft.name);
  saveProduct(db, { ...draft, photo: null }, id);
  assert.equal(cart(db)[0].photoRevision, 0);
  assert.equal(db.getFirstSync('SELECT uri FROM product_photos'), null);
});
test('new backups carry real photo bytes; original backups still restore', () => {
  const db = connect();
  add(db, { photo: image });
  const backup = exportBackup(db),
    fresh = connect();
  restoreBackup(fresh, backup);
  assert.equal(exportBackup(fresh), backup);
  const old = JSON.parse(backup);
  old.format = 'toko-harian-1';
  delete old.photos;
  const legacy = connect();
  restoreBackup(legacy, JSON.stringify(old));
  assert.equal(products(legacy)[0].photoRevision, 0);
});
test('invalid photo in a backup rolls back the entire restore', () => {
  const db = connect();
  add(db, { photo: image });
  const backup = JSON.parse(exportBackup(db));
  backup.photos[0].uri = 'data:image/png;base64,invalid';
  const empty = connect();
  assert.throws(() => restoreBackup(empty, JSON.stringify(backup)));
  assert.equal(products(empty).length, 0);
});
