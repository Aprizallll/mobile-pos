import { checkPhoto } from './photos.ts';
import {
  barcodeKey,
  categories,
  type Database,
  type Line,
  type Product,
  type Sale,
} from './shop.ts';

type CartRow = { productId: number; qty: number };
type Backup = {
  format: 'toko-harian-1' | 'toko-harian-2';
  photos?: { productId: number; uri: string }[];
  products: Omit<Product, 'photoRevision'>[];
  sales: Sale[];
  lines: Line[];
  cart: CartRow[];
};
export function exportBackup(db: Database): string {
  return JSON.stringify({
    format: 'toko-harian-2',
    photos: db.getAllSync('SELECT productId,uri FROM product_photos ORDER BY productId'),
    products: db.getAllSync('SELECT * FROM products ORDER BY id'),
    sales: db.getAllSync('SELECT * FROM sales ORDER BY id'),
    lines: db.getAllSync('SELECT * FROM lines ORDER BY saleId,productId'),
    cart: db.getAllSync('SELECT * FROM cart ORDER BY productId'),
  });
}
const validId = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
// Exactly the UTC form the app writes (toISOString), so stored times sort and compare as text.
const validDate = (s: unknown) =>
  typeof s === 'string' && Number.isFinite(Date.parse(s)) && new Date(s).toISOString() === s;
const validName = (s: unknown) => typeof s === 'string' && s.trim().length > 0 && s.length <= 80;
export function restoreBackup(db: Database, json: string) {
  const invalid = () => Error('Isi file cadangan tidak valid.');
  let data: Backup;
  try {
    data = JSON.parse(json);
  } catch {
    throw invalid();
  }
  if (
    !['toko-harian-1', 'toko-harian-2'].includes(data?.format) ||
    (data.format === 'toko-harian-2' && !Array.isArray(data.photos)) ||
    ![data.products, data.sales, data.lines, data.cart].every(Array.isArray)
  )
    throw invalid();
  db.withTransactionSync(() => {
    if (
      db.getFirstSync('SELECT id FROM products LIMIT 1') ||
      db.getFirstSync('SELECT id FROM sales LIMIT 1')
    )
      throw Error('Pulihkan cadangan pada aplikasi dengan katalog dan riwayat kosong.');
    for (const p of data.products) {
      if (
        !p ||
        !validId(p.id) ||
        !validName(p.name) ||
        !categories.includes(p.category) ||
        !validId(p.price) ||
        (p.barcode !== null &&
          (typeof p.barcode !== 'string' || barcodeKey(p.barcode) !== p.barcode))
      )
        throw invalid();
      db.runSync(
        'INSERT INTO products VALUES(?,?,?,?,?)',
        p.id,
        p.name,
        p.category,
        p.price,
        p.barcode,
      );
    }
    if (data.format === 'toko-harian-2') {
      for (const photo of data.photos!) {
        if (!photo || !validId(photo.productId) || typeof photo.uri !== 'string') throw invalid();
        checkPhoto(photo.uri);
        db.runSync(
          'INSERT INTO product_photos(productId,uri) VALUES(?,?)',
          photo.productId,
          photo.uri,
        );
      }
    }
    for (const s of data.sales) {
      if (
        !s ||
        !validId(s.id) ||
        !validDate(s.created) ||
        !validId(s.total) ||
        (s.settled !== null && !validDate(s.settled))
      )
        throw invalid();
      db.runSync(
        'INSERT INTO sales VALUES(?,?,?,?,?,?)',
        s.id,
        s.created,
        s.method,
        s.customer,
        s.total,
        s.settled,
      );
    }
    for (const l of data.lines) {
      if (!l || !validName(l.name) || ![l.saleId, l.productId, l.price, l.qty].every(validId))
        throw invalid();
      db.runSync(
        'INSERT INTO lines VALUES(?,?,?,?,?)',
        l.saleId,
        l.productId,
        l.name,
        l.price,
        l.qty,
      );
    }
    for (const row of data.cart) {
      if (!row || !validId(row.productId) || !validId(row.qty)) throw invalid();
      db.runSync('INSERT INTO cart VALUES(?,?)', row.productId, row.qty);
    }
    if (
      db.getFirstSync(`SELECT s.id FROM sales s LEFT JOIN lines l ON l.saleId=s.id
      GROUP BY s.id HAVING s.total != COALESCE(SUM(l.price*l.qty),0) LIMIT 1`)
    )
      throw invalid();
  });
}
