import { checkPhoto } from './photos.ts';
export type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  barcode: string | null;
  photoRevision: number;
};
export type Draft = Omit<Product, 'id' | 'photoRevision'> & { photo?: string | null };
export type CartItem = Product & { qty: number };
export type Payment = 'cash' | 'debt';
export type Sale = {
  id: number;
  created: string;
  method: Payment;
  customer: string | null;
  total: number;
  settled: string | null;
};
export type Line = { saleId: number; productId: number; name: string; price: number; qty: number };
type Value = string | number | null;
export interface Database {
  execSync(sql: string): void;
  runSync(sql: string, ...params: Value[]): { lastInsertRowId: number; changes: number };
  getAllSync<T>(sql: string, ...params: Value[]): T[];
  getFirstSync<T>(sql: string, ...params: Value[]): T | null;
  withTransactionSync(action: () => void): void;
}

export const categories = ['Sembako', 'Minuman', 'Camilan', 'Rumah tangga', 'Lainnya'];
export const rupiah = (value: number) => 'Rp' + String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const totalCart = (items: CartItem[]) => items.reduce((sum, p) => sum + p.price * p.qty, 0);
export function barcodeKey(code: string) {
  const clean = code.trim();
  // Android can return UPC-A while iOS reads the same symbol as EAN-13.
  return /^\d{12}$/.test(clean) ? '0' + clean : clean;
}
export function initialize(db: Database) {
  db.execSync('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
  const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!.user_version;
  if (version === 2) return;
  if (version > 2) throw Error('Versi database lebih baru. Perbarui aplikasi.');
  db.withTransactionSync(() => {
    if (version === 0)
      db.execSync(`
    CREATE TABLE products (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 80),
      category TEXT NOT NULL, price INTEGER NOT NULL CHECK(price BETWEEN 1 AND 999999999),
      barcode TEXT UNIQUE CHECK(barcode IS NULL OR length(barcode) BETWEEN 1 AND 64)
    ) STRICT;
    CREATE TABLE cart (productId INTEGER PRIMARY KEY REFERENCES products(id),
      qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 9999)) STRICT;
    CREATE TABLE sales (
      id INTEGER PRIMARY KEY, created TEXT NOT NULL, method TEXT NOT NULL CHECK(method IN ('cash','debt')),
      customer TEXT, total INTEGER NOT NULL CHECK(total > 0), settled TEXT,
      CHECK((method='cash' AND customer IS NULL AND settled IS NULL) OR
        (method='debt' AND customer IS NOT NULL AND length(trim(customer)) BETWEEN 1 AND 80))
    ) STRICT;
    CREATE TABLE lines (saleId INTEGER NOT NULL REFERENCES sales(id),
      productId INTEGER NOT NULL REFERENCES products(id), name TEXT NOT NULL,
      price INTEGER NOT NULL CHECK(price BETWEEN 1 AND 999999999),
      qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 9999), PRIMARY KEY(saleId,productId)) STRICT;
  `);
    db.execSync(`CREATE TABLE product_photos (
      productId INTEGER PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL DEFAULT 1, uri TEXT NOT NULL
    ) STRICT;
    PRAGMA user_version=2;`);
  });
}
const productColumns = 'p.*, COALESCE(f.revision, 0) AS photoRevision';
const productTables = 'products p LEFT JOIN product_photos f ON f.productId=p.id';

export function products(db: Database) {
  return db.getAllSync<Product>(
    `SELECT ${productColumns} FROM ${productTables} ORDER BY p.name COLLATE NOCASE, p.id`,
  );
}
export function lookup(db: Database, code: string) {
  return db.getFirstSync<Product>(
    `SELECT ${productColumns} FROM ${productTables} WHERE barcode=?`,
    barcodeKey(code),
  );
}
export function saveProduct(db: Database, input: Draft, id?: number) {
  const name = input.name.trim();
  const barcode = barcodeKey(input.barcode ?? '') || null;
  if (!name || name.length > 80) throw Error('Isi nama produk (maksimal 80 karakter).');
  if (!Number.isInteger(input.price) || input.price < 1 || input.price > 999999999)
    throw Error('Isi harga bulat antara Rp1 dan Rp999.999.999.');
  if (barcode && barcode.length > 64) throw Error('Barcode terlalu panjang.');
  if (!categories.includes(input.category)) throw Error('Pilih kategori produk.');
  const owner = barcode && lookup(db, barcode);
  if (owner && owner.id !== id) throw Error('Barcode sudah dipakai oleh ' + owner.name + '.');
  const values = [name, input.category, input.price, barcode];
  if (typeof input.photo === 'string') checkPhoto(input.photo);
  let productId = id;
  db.withTransactionSync(() => {
    if (productId === undefined) {
      productId = db.runSync(
        'INSERT INTO products(name,category,price,barcode) VALUES(?,?,?,?)',
        ...values,
      ).lastInsertRowId;
    } else if (
      !db.runSync(
        'UPDATE products SET name=?, category=?, price=?, barcode=? WHERE id=?',
        ...values,
        productId,
      ).changes
    ) {
      throw Error('Produk tidak ditemukan.');
    }
    if (input.photo === null) db.runSync('DELETE FROM product_photos WHERE productId=?', productId);
    if (typeof input.photo === 'string')
      db.runSync(
        `INSERT INTO product_photos(productId,uri) VALUES(?,?) ON CONFLICT(productId) DO UPDATE SET uri=excluded.uri,revision=revision+1`,
        productId,
        input.photo,
      );
  });
  return productId!;
}
export function cart(db: Database) {
  return db.getAllSync<CartItem>(
    `SELECT ${productColumns}, c.qty FROM ${productTables} JOIN cart c ON p.id=c.productId ORDER BY p.name`,
  );
}
export function changeQty(db: Database, id: number, delta: 1 | -1) {
  if (delta === 1) {
    db.runSync('INSERT INTO cart VALUES(?,1) ON CONFLICT(productId) DO UPDATE SET qty=qty+1', id);
  } else {
    db.withTransactionSync(() => {
      if (!db.runSync('DELETE FROM cart WHERE productId=? AND qty=1', id).changes)
        db.runSync('UPDATE cart SET qty=qty-1 WHERE productId=?', id);
    });
  }
}
export function checkout(db: Database, method: Payment, customer = '') {
  const who = customer.trim();
  if (method === 'debt' && (!who || who.length > 80))
    throw Error('Isi nama pelanggan (maksimal 80 karakter).');
  let saleId = 0;
  db.withTransactionSync(() => {
    const items = cart(db);
    if (!items.length) throw Error('Keranjang kosong.');
    const total = totalCart(items);
    if (!Number.isSafeInteger(total)) throw Error('Total terlalu besar.');
    saleId = db.runSync(
      'INSERT INTO sales(created,method,customer,total) VALUES(?,?,?,?)',
      new Date().toISOString(),
      method,
      method === 'debt' ? who : null,
      total,
    ).lastInsertRowId;
    db.runSync(
      `INSERT INTO lines SELECT ?,p.id,p.name,p.price,c.qty
      FROM cart c JOIN products p ON p.id=c.productId`,
      saleId,
    );
    db.runSync('DELETE FROM cart');
  });
  return saleId;
}
export function history(db: Database) {
  return db.getAllSync<Sale>('SELECT * FROM sales ORDER BY id DESC');
}
/** Debt sales only, newest first: what the Utang tab lists, without loading cash sales. */
export function debts(db: Database) {
  return db.getAllSync<Sale>("SELECT * FROM sales WHERE method='debt' ORDER BY id DESC");
}
export function openDebtCount(db: Database) {
  return db.getFirstSync<{ n: number }>(
    "SELECT COUNT(*) AS n FROM sales WHERE method='debt' AND settled IS NULL",
  )!.n;
}
export function saleById(db: Database, id: number) {
  return db.getFirstSync<Sale>('SELECT * FROM sales WHERE id=?', id);
}
export function hasSales(db: Database) {
  return !!db.getFirstSync('SELECT 1 FROM sales LIMIT 1');
}
export function receipt(db: Database, id: number) {
  return db.getAllSync<Line>('SELECT * FROM lines WHERE saleId=? ORDER BY name', id);
}
export function settle(db: Database, id: number) {
  db.runSync(
    "UPDATE sales SET settled=? WHERE id=? AND method='debt' AND settled IS NULL",
    new Date().toISOString(),
    id,
  );
}
