import { rupiah, type Database } from './shop.ts';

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

type DayRow = { day: string; total: number; count: number; cash: number };
type HourSum = { day: string; hour: number; total: number; count: number };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** Local midnight of a 'YYYY-MM-DD' key. */
const fromKey = (key: string) => new Date(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10));
const empty = (): Period => ({ total: 0, count: 0, cash: 0, debt: 0 });
const period = (row?: DayRow): Period =>
  row ? { total: row.total, count: row.count, cash: row.cash, debt: row.total - row.cash } : empty();
const hourRow = (hour: number): HourRow => ({ hour, today: 0, yesterday: 0, todayCount: 0, yesterdayCount: 0 });

/**
 * A SQLite modifier argument that moves a UTC `created` into the shop's local time: one fixed
 * offset per stretch with the same UTC offset, switching at each daylight-saving change, so
 * the JavaScript clock alone decides local time (SQLite's own 'localtime' is also ~2.5× slower).
 */
function localShift(from: Date, to: Date) {
  const minutes = (t: number) => -new Date(t).getTimezoneOffset();
  const shift = (t: number) => (minutes(t) < 0 ? '' : '+') + minutes(t) + ' minutes';
  const changes: number[] = [];
  for (let t = from.getTime(); t < to.getTime(); t += 864e5) {
    const next = Math.min(t + 864e5, to.getTime());
    if (minutes(t) === minutes(next)) continue;
    let [lo, hi] = [t, next]; // offset differs at lo and hi: find the change to the millisecond
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (minutes(mid) === minutes(lo)) lo = mid;
      else hi = mid;
    }
    changes.push(hi);
  }
  if (!changes.length) return { sql: '?', params: [shift(to.getTime())] };
  return {
    sql: 'CASE ' + changes.map(() => 'WHEN created < ? THEN ? ').join('') + 'ELSE ? END',
    params: [
      ...changes.flatMap((c, i) => [new Date(c).toISOString(), shift(i ? changes[i - 1] : from.getTime())]),
      shift(to.getTime()),
    ],
  };
}

/**
 * Everything the dashboard shows, computed from the same rows so numbers always agree.
 * Debt sales count as sales on the day they were made; the payment split shows how much is owed.
 *
 * SQLite does the summing: JavaScript only sees one row per sales day, per busy hour of
 * today and yesterday, and per top product, however long the shop's history is.
 * `created` is always a UTC `toISOString()` value, so comparing it as text compares instants,
 * and shifting it by `localShift` gives the shop's own calendar day, matching `dayKey`.
 */
export function report(db: Database, range: Range, now = new Date()): Report {
  const today = startOfDay(now);
  const yesterday = addDays(now, -1);
  const todayKey = dayKey(today);
  const yesterdayKey = dayKey(yesterday);

  const earliest = db.getFirstSync<{ at: string | null }>('SELECT MIN(created) AS at FROM sales')!.at;
  const local = localShift(earliest ? new Date(earliest) : yesterday, now);
  const days = db.getAllSync<DayRow>(
    `SELECT date(created, ${local.sql}) AS day, SUM(total) AS total, COUNT(*) AS count,
       SUM(CASE WHEN method = 'cash' THEN total ELSE 0 END) AS cash
     FROM sales GROUP BY day ORDER BY day`,
    ...local.params,
  );
  const byDay = new Map(days.map((d) => [d.day, d]));
  const overall = {
    ...empty(),
    days: days.length,
    first: days.length ? fromKey(days[0].day) : null,
    best: null as Bucket | null,
  };
  for (const d of days) {
    overall.total += d.total;
    overall.count += d.count;
    overall.cash += d.cash;
    overall.debt += d.total - d.cash;
    if (!overall.best || d.total > overall.best.total)
      overall.best = { key: d.day, start: fromKey(d.day), total: d.total, count: d.count };
  }

  // Yesterday up to this same minute of the day: the fair comparison for a day still in progress.
  const sameTimeYesterday = new Date(
    yesterday.getFullYear(),
    yesterday.getMonth(),
    yesterday.getDate(),
    now.getHours(),
    now.getMinutes() + 1,
  );
  const yesterdaySoFar = db.getFirstSync<{ n: number }>(
    'SELECT COALESCE(SUM(total), 0) AS n FROM sales WHERE created >= ? AND created < ?',
    yesterday.toISOString(),
    sameTimeYesterday.toISOString(),
  )!.n;

  const hourly = new Map<number, HourRow>();
  for (const h of db.getAllSync<HourSum>(
    `SELECT date(created, ${local.sql}) AS day,
       CAST(strftime('%H', created, ${local.sql}) AS INTEGER) AS hour,
       SUM(total) AS total, COUNT(*) AS count
     FROM sales WHERE created >= ? GROUP BY day, hour`,
    ...local.params,
    ...local.params,
    yesterday.toISOString(),
  )) {
    if (h.day !== todayKey && h.day !== yesterdayKey) continue;
    const row = hourly.get(h.hour) ?? hourRow(h.hour);
    hourly.set(h.hour, row);
    if (h.day === todayKey) {
      row.today += h.total;
      row.todayCount += h.count;
    } else {
      row.yesterday += h.total;
      row.yesterdayCount += h.count;
    }
  }
  // A continuous hour axis from the shop's earliest to latest busy hour (at least 07–21), so gaps show as gaps.
  const busy = [...hourly.keys()];
  const hours: HourRow[] = [];
  for (let h = Math.min(7, ...busy); h <= Math.max(21, ...busy); h++)
    hours.push(hourly.get(h) ?? hourRow(h));

  // Range buckets: every calendar day in the window, including days with no sales.
  const start = range === 'all' ? (overall.first ?? today) : addDays(now, -(Number(range) - 1));
  const span = Math.round((today.getTime() - start.getTime()) / 864e5) + 1;
  const unit: 'day' | 'month' = range === 'all' && span > 31 ? 'month' : 'day';
  const buckets: Bucket[] = [];
  if (unit === 'day') {
    for (let i = 0; i < span; i++) {
      const d = addDays(start, i);
      const hit = byDay.get(dayKey(d));
      buckets.push({ key: dayKey(d), start: d, total: hit?.total ?? 0, count: hit?.count ?? 0 });
    }
  } else {
    const months = new Map<string, Bucket>();
    for (
      let d = new Date(start.getFullYear(), start.getMonth(), 1);
      d <= now;
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    ) {
      const b = { key: monthKey(d), start: d, total: 0, count: 0 };
      months.set(b.key, b);
      buckets.push(b);
    }
    for (const d of days) {
      const b = months.get(d.day.slice(0, 7));
      if (b) {
        b.total += d.total;
        b.count += d.count;
      }
    }
  }
  const startKey = dayKey(start);
  const scoped = empty();
  for (const d of days) {
    if (d.day < startKey) continue;
    scoped.total += d.total;
    scoped.count += d.count;
    scoped.cash += d.cash;
    scoped.debt += d.total - d.cash;
  }

  // Ranked by revenue, then quantity, then whichever receipt line was written first; named as on its latest receipt.
  // All time needs no date filter, so no join. Otherwise CROSS JOIN makes SQLite read the few
  // sales in range first and fetch their lines by key, instead of joining every line ever sold.
  const scope =
    range === 'all'
      ? { from: 'lines l', where: '', params: [] }
      : {
          from: 'sales s CROSS JOIN lines l ON l.saleId = s.id',
          where: 'WHERE s.created >= ?',
          params: [start.toISOString()],
        };
  const top = db
    .getAllSync<TopProduct>(
      `WITH ranked AS (
       SELECT l.productId, SUM(l.qty) AS qty, SUM(l.qty * l.price) AS revenue,
         MIN(l.rowid) AS firstSale, MAX(l.saleId) AS lastSale
       FROM ${scope.from} ${scope.where}
       GROUP BY l.productId
       ORDER BY revenue DESC, qty DESC, firstSale
       LIMIT 5)
     SELECT r.productId, l.name, r.qty, r.revenue
     FROM ranked r JOIN lines l ON l.saleId = r.lastSale AND l.productId = r.productId
     ORDER BY r.revenue DESC, r.qty DESC, r.firstSale`,
      ...scope.params,
    )
    .map(({ productId, name, qty, revenue }) => ({ productId, name, qty, revenue }));

  return {
    today: period(byDay.get(todayKey)),
    yesterday: period(byDay.get(yesterdayKey)),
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
