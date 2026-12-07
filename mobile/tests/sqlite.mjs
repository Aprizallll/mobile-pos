import { DatabaseSync } from 'node:sqlite';
import { initialize } from '../src/data/shop.ts';

/** The app's Database interface on Node's embedded SQLite, so tests run the production queries. */
export function connect(path = ':memory:') {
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
