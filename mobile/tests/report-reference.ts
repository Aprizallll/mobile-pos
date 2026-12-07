// Frozen copy of report() from before the SQL rewrite, kept as the reference the
// equivalence test compares against. Do not optimise: its value is being obviously correct.
import { rupiah, type Database, type Payment } from '../src/data/shop.ts';

// Sales are stored with UTC timestamps; the shop thinks in its own local days and hours.
export const dayKey = (d: Date) =>
  d.getFullYear() +
  '-' +
  String(d.getMonth() + 1).padStart(2, '0') +
  '-' +
  String(d.getDate()).padStart(2, '0');
const monthKey = (d: Date) => dayKey(d).slice(0, 7);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export type Range = '7' | '30' | 'all';
export type Bucket = { key: string; start: Date; total: number; count: number };
export type Period = { total: number; count: number; cash: number; debt: number };
export type HourRow = {
  hour: number;
  today: number;
  yesterday: number;
  todayCount: number;
  yesterdayCount: number;
};
export type TopProduct = { productId: number; name: string; qty: number; revenue: number };
export type Report = {
  today: Period;
  yesterday: Period;
  /** Yesterday's sales up to the current time of day: the fair comparison for a day still in progress. */
  yesterdaySoFar: number;
  overall: Period & { days: number; first: Date | null; best: Bucket | null };
  hours: HourRow[];
  range: Period & { buckets: Bucket[]; unit: 'day' | 'month' };
  top: TopProduct[];
};

type SaleRow = { id: number; created: string; method: Payment; total: number };
type LineRow = {
  saleId: number;
  productId: number;
  name: string;
  price: number;
  qty: number;
  created: string;
};

const empty = (): Period => ({ total: 0, count: 0, cash: 0, debt: 0 });
function add(p: Period, sale: SaleRow) {
  p.total += sale.total;
  p.count += 1;
  p[sale.method === 'cash' ? 'cash' : 'debt'] += sale.total;
}

/**
 * Everything the dashboard shows, computed from the same rows so numbers always agree.
 * Debt sales count as sales on the day they were made; the payment split shows how much is owed.
 */
export function report(db: Database, range: Range, now = new Date()): Report {
  const sales = db.getAllSync<SaleRow>(
    'SELECT id, created, method, total FROM sales ORDER BY created',
  );
  const lines = db.getAllSync<LineRow>(
    'SELECT l.*, s.created FROM lines l JOIN sales s ON s.id = l.saleId ORDER BY s.created',
  );
  const todayKey = dayKey(now);
  const yesterdayKey = dayKey(addDays(now, -1));

  const today = empty();
  const yesterday = empty();
  let yesterdaySoFar = 0;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const overall = { ...empty(), days: 0, first: null as Date | null, best: null as Bucket | null };
  const byDay = new Map<string, Bucket>();
  const hourly = new Map<number, HourRow>();
  const hourRow = (h: number) => {
    let row = hourly.get(h);
    if (!row)
      hourly.set(h, (row = { hour: h, today: 0, yesterday: 0, todayCount: 0, yesterdayCount: 0 }));
    return row;
  };

  for (const sale of sales) {
    const at = new Date(sale.created);
    const key = dayKey(at);
    add(overall, sale);
    overall.first ??= new Date(at.getFullYear(), at.getMonth(), at.getDate());
    let day = byDay.get(key);
    if (!day)
      byDay.set(
        key,
        (day = {
          key,
          start: new Date(at.getFullYear(), at.getMonth(), at.getDate()),
          total: 0,
          count: 0,
        }),
      );
    day.total += sale.total;
    day.count += 1;
    if (key === todayKey) {
      add(today, sale);
      const row = hourRow(at.getHours());
      row.today += sale.total;
      row.todayCount += 1;
    } else if (key === yesterdayKey) {
      add(yesterday, sale);
      if (at.getHours() * 60 + at.getMinutes() <= nowMinutes) yesterdaySoFar += sale.total;
      const row = hourRow(at.getHours());
      row.yesterday += sale.total;
      row.yesterdayCount += 1;
    }
  }
  overall.days = byDay.size;
  for (const day of byDay.values())
    if (!overall.best || day.total > overall.best.total) overall.best = day;

  // A continuous hour axis from the shop's earliest to latest busy hour (at least 07–21), so gaps show as gaps.
  const busy = [...hourly.keys()];
  const from = Math.min(7, ...busy);
  const to = Math.max(21, ...busy);
  const hours: HourRow[] = [];
  for (let h = from; h <= to; h++)
    hours.push(
      hourly.get(h) ?? { hour: h, today: 0, yesterday: 0, todayCount: 0, yesterdayCount: 0 },
    );

  // Range buckets: every calendar day in the window, including days with no sales.
  const start =
    range === 'all'
      ? (overall.first ?? new Date(now.getFullYear(), now.getMonth(), now.getDate()))
      : addDays(now, -(Number(range) - 1));
  const span =
    Math.round(
      (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - start.getTime()) /
        864e5,
    ) + 1;
  const unit: 'day' | 'month' = range === 'all' && span > 31 ? 'month' : 'day';
  const buckets: Bucket[] = [];
  if (unit === 'day') {
    for (let i = 0; i < span; i++) {
      const d = addDays(start, i);
      const hit = byDay.get(dayKey(d));
      buckets.push({ key: dayKey(d), start: d, total: hit?.total ?? 0, count: hit?.count ?? 0 });
    }
  } else {
    for (
      let d = new Date(start.getFullYear(), start.getMonth(), 1);
      d <= now;
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    )
      buckets.push({ key: monthKey(d), start: d, total: 0, count: 0 });
    for (const day of byDay.values()) {
      const b = buckets.find((m) => m.key === monthKey(day.start));
      if (b) {
        b.total += day.total;
        b.count += day.count;
      }
    }
  }
  const startKey = dayKey(start);
  const inRange = (created: string) => dayKey(new Date(created)) >= startKey;
  const scoped = empty();
  for (const sale of sales) if (inRange(sale.created)) add(scoped, sale);

  const products = new Map<number, TopProduct>();
  for (const l of lines) {
    if (!inRange(l.created)) continue;
    const p = products.get(l.productId) ?? {
      productId: l.productId,
      name: l.name,
      qty: 0,
      revenue: 0,
    };
    p.name = l.name; // latest receipt name wins
    p.qty += l.qty;
    p.revenue += l.qty * l.price;
    products.set(l.productId, p);
  }
  const top = [...products.values()]
    .sort((a, b) => b.revenue - a.revenue || b.qty - a.qty)
    .slice(0, 5);

  return {
    today,
    yesterday,
    yesterdaySoFar,
    overall,
    hours,
    range: { ...scoped, buckets, unit },
    top,
  };
}

/** Signed change against a named period; null when there is nothing to compare with. */
export function change(current: number, previous: number) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Compact rupiah for axes and tight labels: Rp950, Rp12,5rb, Rp1,2jt. */
export function compactRupiah(value: number) {
  const fmt = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
  if (value >= 1e9) return 'Rp' + fmt(value / 1e9) + 'M';
  if (value >= 1e6) return 'Rp' + fmt(value / 1e6) + 'jt';
  if (value >= 1e4) return 'Rp' + fmt(value / 1e3) + 'rb';
  return rupiah(value);
}

/** Three clean gridline values (0 excluded) covering max. */
export function ticks(max: number) {
  if (max <= 0) return [1000, 2000, 3000];
  const raw = max / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!;
  return [step, step * 2, step * 3];
}
