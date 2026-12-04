import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { rupiah, type Database } from '../data/shop';
import {
  change,
  compactRupiah,
  report,
  ticks,
  type Bucket,
  type HourRow,
  type Range,
  type Report,
} from '../data/analytics';
import {
  accent,
  amber,
  amberSoft,
  Button,
  Empty,
  Enter,
  green,
  ink,
  line,
  muted,
  onGreen,
  radius,
  rowLine,
  s,
  Segmented,
  tint,
} from '../ui/kit';
import { duration, ease, reduceMotion } from '../ui/motion';

// Chart palette, validated with the dataviz palette checker (light surface):
// adjacent CVD ΔE 9.0, normal ΔE 22.1. Utang is under 3:1 contrast, so every value
// it carries is also printed as text and available in the table view.
const series = {
  sales: '#1A8A57',
  selected: green,
  cash: '#1A8A57',
  debt: '#D08A12',
  context: '#8E9A93',
};
const grid = '#ECEEE8';
const PLOT = 140;
const AXIS = 48;

const dayLabel = (
  d: Date,
  opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' },
) => d.toLocaleDateString('id-ID', opts);
const monthLabel = (d: Date) => d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
const hourLabel = (h: number) => String(h).padStart(2, '0') + '.00';
const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/** Bars grow from the baseline whenever their data set changes (not on every tap). */
function useGrow(key: string) {
  const v = useRef(new Animated.Value(reduceMotion() ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion()) return v.setValue(1);
    v.setValue(0);
    Animated.timing(v, {
      toValue: 1,
      duration: duration.slow + 120,
      easing: ease.out,
      useNativeDriver: true,
    }).start();
  }, [key, v]);
  return v;
}

export function Dashboard({
  db,
  revision,
  openRegister,
}: {
  db: Database;
  revision: number;
  openRegister: () => void;
}) {
  const [range, setRange] = useState<Range>('7');
  const [table, setTable] = useState(false);
  const data = useMemo(() => report(db, range), [db, range, revision]);

  if (!data.overall.count)
    return (
      <ScrollView style={s.page} contentContainerStyle={s.content}>
        <Heading />
        <Empty
          glyph="▥"
          title="Belum ada data penjualan"
          detail="Grafik penjualan harian dan per jam akan muncul setelah transaksi pertama disimpan."
          action={{ label: 'Buka Kasir', onPress: openRegister }}
        />
      </ScrollView>
    );

  return (
    <ScrollView style={s.page} contentContainerStyle={[s.content, { gap: 12 }]}>
      <Heading />
      <Hero data={data} />
      <Enter delay={60} style={[s.row, { alignItems: 'stretch' }]}>
        <Tile
          label="Kemarin"
          value={rupiah(data.yesterday.total)}
          detail={data.yesterday.count + ' transaksi'}
        />
        <Tile
          label="Semua hari"
          value={compactRupiah(data.overall.total)}
          detail={data.overall.count + ' transaksi · ' + data.overall.days + ' hari'}
        />
      </Enter>
      <Enter delay={120}>
        <HourChart hours={data.hours} />
      </Enter>

      {/* One filter row; everything below it is scoped to the same range. */}
      <View style={{ gap: 8, marginTop: 8 }}>
        <Text style={s.eyebrow}>Rentang waktu</Text>
        <Segmented
          label="Rentang waktu"
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7 hari' },
            { value: '30', label: '30 hari' },
            { value: 'all', label: 'Semua' },
          ]}
        />
      </View>
      <TrendChart range={data.range} rangeKey={range} />
      <Split cash={data.range.cash} debt={data.range.debt} />
      <TopProducts top={data.top} />
      <Button
        secondary
        label={table ? 'Sembunyikan tabel' : 'Tampilkan sebagai tabel'}
        onPress={() => setTable((t) => !t)}
      />
      {table && <DataTable range={data.range} />}
    </ScrollView>
  );
}

function Heading() {
  return (
    <View>
      <Text style={s.eyebrow}>
        {dayLabel(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}
      </Text>
      <Text style={s.title}>Laporan</Text>
    </View>
  );
}

/** The one number this view leads with. */
function Hero({ data }: { data: Report }) {
  const { today, yesterdaySoFar } = data;
  // Compare with yesterday up to this same hour, not yesterday's full day.
  const delta = change(today.total, yesterdaySoFar);
  const up = delta !== null && delta >= 0;
  return (
    <Enter style={{ backgroundColor: green, borderRadius: radius.lg, padding: 18, gap: 4 }}>
      <Text style={{ color: onGreen, fontSize: 13, fontWeight: '700' }}>Penjualan hari ini</Text>
      <Text
        accessibilityRole="header"
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{ color: 'white', fontSize: 48, fontWeight: '800', letterSpacing: -1.4 }}
      >
        {rupiah(today.total)}
      </Text>
      <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
        <View
          style={{
            borderRadius: radius.pill,
            paddingHorizontal: 10,
            paddingVertical: 3,
            backgroundColor: delta === null ? 'rgba(255,255,255,0.14)' : up ? accent : amberSoft,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: '800',
              color: delta === null ? 'white' : up ? ink : amber,
            }}
          >
            {delta === null
              ? 'Kemarin belum ada penjualan di jam ini'
              : (up ? '▲ ' : '▼ ') + Math.abs(delta) + '% dari kemarin, jam yang sama'}
          </Text>
        </View>
        <Text style={{ color: onGreen, fontSize: 13 }}>
          {today.count} transaksi
          {today.count ? ' · rata-rata ' + rupiah(Math.round(today.total / today.count)) : ''}
        </Text>
      </View>
    </Enter>
  );
}

function Tile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <View style={[s.card, { flex: 1, gap: 2 }]}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: muted }}>{label}</Text>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={{ fontSize: 21, fontWeight: '800', color: ink }}
      >
        {value}
      </Text>
      <Text style={[s.muted, { fontSize: 12 }]}>{detail}</Text>
    </View>
  );
}

/** Shared frame: hairline gridlines with compact rupiah labels, then a row of columns. */
function Plot({ max, children }: { max: number; children: ReactNode }) {
  const t = ticks(max);
  const top = t[2];
  return (
    <View style={{ flexDirection: 'row', height: PLOT + 1 }}>
      <View style={{ width: AXIS, height: PLOT }}>
        {[0, ...t].map((v) => (
          <Text
            key={v}
            style={{
              position: 'absolute',
              right: 6,
              bottom: (v / top) * PLOT - 7,
              fontSize: 10,
              color: muted,
              fontVariant: ['tabular-nums'],
            }}
          >
            {v ? compactRupiah(v).replace('Rp', '') : '0'}
          </Text>
        ))}
      </View>
      <View style={{ flex: 1, height: PLOT }}>
        {t.map((v) => (
          <View
            key={v}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: (v / top) * PLOT,
              height: 1,
              backgroundColor: grid,
            }}
          />
        ))}
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 1,
            backgroundColor: line,
          }}
        />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end' }}>{children}</View>
      </View>
    </View>
  );
}

/** A column with a 4px rounded data-end, square at the baseline, capped at 24px wide. */
function Column({
  value,
  top,
  color,
  grow,
  label,
  selected,
  onPress,
  marker,
  markerColor,
}: {
  value: number;
  top: number;
  color: string;
  grow: Animated.Value;
  label: string;
  selected: boolean;
  onPress: () => void;
  marker?: number;
  markerColor?: string;
}) {
  const h = value ? Math.max(2, (value / top) * PLOT) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ flex: 1, height: PLOT, justifyContent: 'flex-end', alignItems: 'center' }}
    >
      {selected && (
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 1,
            right: 1,
            borderRadius: 4,
            backgroundColor: '#F1F4EE',
          }}
        />
      )}
      <Animated.View
        style={{
          width: '70%',
          maxWidth: 24,
          minWidth: 3,
          height: h,
          backgroundColor: color,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          transformOrigin: 'bottom',
          transform: [{ scaleY: grow }],
        }}
      />
      {!!marker && (
        <View
          style={{
            position: 'absolute',
            bottom: (marker / top) * PLOT - 1,
            width: '86%',
            maxWidth: 28,
            height: 2,
            borderRadius: 1,
            backgroundColor: markerColor,
          }}
        />
      )}
    </Pressable>
  );
}

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <View style={[s.card, { gap: 12, padding: 16 }]}>
      <View>
        <Text style={s.heading}>{title}</Text>
        {!!subtitle && <Text style={[s.muted, { fontSize: 13 }]}>{subtitle}</Text>}
      </View>
      {children}
    </View>
  );
}

/** Tooltip equivalent for touch: the tapped mark's values, value first, label second. */
function Readout({
  rows,
  caption,
}: {
  rows: { key: ReactNode; value: string; label: string }[];
  caption: string;
}) {
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        minHeight: 50,
        padding: 10,
        borderRadius: radius.sm,
        backgroundColor: tint,
        gap: 4,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '700', color: muted }}>{caption}</Text>
      <View style={[s.row, { flexWrap: 'wrap', gap: 14 }]}>
        {rows.map((r) => (
          <View key={r.label} style={[s.row, { gap: 6 }]}>
            {r.key}
            <Text style={{ fontSize: 15, fontWeight: '800', color: ink }}>{r.value}</Text>
            <Text style={{ fontSize: 13, color: muted }}>{r.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
const BarKey = ({ color }: { color: string }) => (
  <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: color }} />
);
const LineKey = ({ color }: { color: string }) => (
  <View style={{ width: 14, height: 2, borderRadius: 1, backgroundColor: color }} />
);

function HourChart({ hours }: { hours: HourRow[] }) {
  const current = new Date().getHours();
  // Open on the latest hour that has sales today, so the readout starts with a real number.
  const [picked, setPicked] = useState(
    () =>
      [...hours].reverse().find((h) => h.today && h.hour <= current)?.hour ??
      Math.min(Math.max(current, hours[0].hour), hours.at(-1)!.hour),
  );
  const grow = useGrow('hours');
  const max = Math.max(...hours.map((h) => Math.max(h.today, h.yesterday)));
  const top = ticks(max)[2];
  const row = hours.find((h) => h.hour === picked) ?? hours[0];
  return (
    <Card title="Per jam" subtitle="Hari ini dibanding kemarin, pada jam yang sama">
      <View style={[s.row, { gap: 16 }]} accessibilityRole="text">
        <View style={[s.row, { gap: 6 }]}>
          <BarKey color={series.sales} />
          <Text style={{ fontSize: 13, color: ink }}>Hari ini</Text>
        </View>
        <View style={[s.row, { gap: 6 }]}>
          <LineKey color={series.context} />
          <Text style={{ fontSize: 13, color: ink }}>Kemarin</Text>
        </View>
      </View>
      <Readout
        caption={hourLabel(row.hour) + '–' + hourLabel(row.hour + 1)}
        rows={[
          {
            key: <BarKey color={series.sales} />,
            value: rupiah(row.today),
            label: 'hari ini · ' + row.todayCount + ' trx',
          },
          {
            key: <LineKey color={series.context} />,
            value: rupiah(row.yesterday),
            label: 'kemarin',
          },
        ]}
      />
      <Plot max={max}>
        {hours.map((h) => (
          <Column
            key={h.hour}
            value={h.today}
            top={top}
            grow={grow}
            color={h.hour === picked ? series.selected : series.sales}
            selected={h.hour === picked}
            onPress={() => setPicked(h.hour)}
            marker={h.yesterday}
            markerColor={series.context}
            label={
              'Jam ' +
              hourLabel(h.hour) +
              ': hari ini ' +
              rupiah(h.today) +
              ', kemarin ' +
              rupiah(h.yesterday)
            }
          />
        ))}
      </Plot>
      <XAxis labels={hours.map((h) => (h.hour % 3 === 0 ? String(h.hour).padStart(2, '0') : ''))} />
    </Card>
  );
}

/** Labels are positioned over their column's centre, free of the narrow column slot. */
function XAxis({ labels }: { labels: string[] }) {
  const n = labels.length;
  return (
    <View style={{ marginLeft: AXIS, marginTop: -6, height: 14 }}>
      {labels.map((l, i) =>
        l ? (
          <Text
            key={i}
            numberOfLines={1}
            style={{
              position: 'absolute',
              width: 64,
              marginLeft: -32,
              left: ((i + 0.5) / n) * 100 + '%',
              textAlign: i === n - 1 && n > 12 ? 'right' : 'center',
              transform: i === n - 1 && n > 12 ? [{ translateX: -24 }] : [],
              fontSize: 10,
              color: muted,
            }}
          >
            {l}
          </Text>
        ) : null,
      )}
    </View>
  );
}

function TrendChart({ range, rangeKey }: { range: Report['range']; rangeKey: Range }) {
  const { buckets, unit } = range;
  const [picked, setPicked] = useState<string | null>(null);
  const grow = useGrow(rangeKey + ':' + buckets.length);
  const selected = buckets.find((b) => b.key === picked) ?? buckets.at(-1)!;
  const max = Math.max(...buckets.map((b) => b.total));
  const top = ticks(max)[2];
  const name = (b: Bucket) => (unit === 'month' ? monthLabel(b.start) : dayLabel(b.start));
  const every = Math.ceil(buckets.length / 5);
  const best = buckets.reduce((a, b) => (b.total > a.total ? b : a), buckets[0]);
  return (
    <Card
      title="Tren penjualan"
      subtitle={
        (unit === 'month' ? 'Per bulan' : 'Per hari') +
        ' · ' +
        rupiah(range.total) +
        ' dari ' +
        range.count +
        ' transaksi'
      }
    >
      <Readout
        caption={name(selected) + (selected === best && best.total ? ' · tertinggi' : '')}
        rows={[
          {
            key: <BarKey color={series.sales} />,
            value: rupiah(selected.total),
            label: selected.count + ' transaksi',
          },
        ]}
      />
      <Plot max={max}>
        {buckets.map((b) => (
          <Column
            key={b.key}
            value={b.total}
            top={top}
            grow={grow}
            color={b === selected ? series.selected : series.sales}
            selected={b === selected}
            onPress={() => setPicked(b.key)}
            label={name(b) + ': ' + rupiah(b.total) + ', ' + b.count + ' transaksi'}
          />
        ))}
      </Plot>
      <XAxis
        labels={buckets.map((b, i) => {
          const last = i === buckets.length - 1;
          if (!last && (i % every !== 0 || buckets.length - 1 - i < every)) return '';
          if (unit === 'month') return b.start.toLocaleDateString('id-ID', { month: 'short' });
          return last ? 'Hari ini' : dayLabel(b.start, { day: 'numeric', month: 'short' });
        })}
      />
    </Card>
  );
}

/** One whole (sales in range) split into cash and debt: a tall segmented bar. */
function Split({ cash, debt }: { cash: number; debt: number }) {
  const total = cash + debt;
  const width = useRef(new Animated.Value(0)).current;
  const share = percent(cash, total);
  useEffect(() => {
    if (reduceMotion()) return width.setValue(share);
    Animated.timing(width, {
      toValue: share,
      duration: duration.slow,
      easing: ease.out,
      useNativeDriver: false,
    }).start();
  }, [share, width]);
  if (!total) return null;
  const parts = [
    { name: 'Tunai', value: cash, color: series.cash, text: 'white' },
    { name: 'Utang', value: debt, color: series.debt, text: ink },
  ];
  return (
    <Card title="Cara bayar" subtitle="Bagian dari penjualan pada rentang ini">
      <View
        accessible
        accessibilityLabel={parts
          .map((p) => p.name + ' ' + rupiah(p.value) + ', ' + percent(p.value, total) + '%')
          .join('; ')}
        style={{ flexDirection: 'row', height: 28, gap: 2 }}
      >
        {cash > 0 && (
          <Animated.View
            style={{
              width: debt
                ? width.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] })
                : '100%',
              flexShrink: 1,
              borderRadius: 4,
              backgroundColor: series.cash,
              justifyContent: 'center',
              paddingHorizontal: 8,
            }}
          >
            {share >= 18 && (
              <Text numberOfLines={1} style={{ color: 'white', fontWeight: '800', fontSize: 12 }}>
                {share}%
              </Text>
            )}
          </Animated.View>
        )}
        {debt > 0 && (
          <View
            style={{
              flex: 1,
              borderRadius: 4,
              backgroundColor: series.debt,
              justifyContent: 'center',
              paddingHorizontal: 8,
            }}
          >
            {100 - share >= 18 && (
              <Text numberOfLines={1} style={{ color: ink, fontWeight: '800', fontSize: 12 }}>
                {100 - share}%
              </Text>
            )}
          </View>
        )}
      </View>
      <View style={{ gap: 6 }}>
        {parts.map((p) => (
          <View key={p.name} style={s.between}>
            <View style={[s.row, { gap: 8 }]}>
              <BarKey color={p.color} />
              <Text style={{ fontSize: 14, color: ink }}>{p.name}</Text>
            </View>
            <Text style={[s.money, { fontSize: 14, fontWeight: '700', color: ink }]}>
              {rupiah(p.value)}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

/** Ranked horizontal bars, one hue, largest first. */
function TopProducts({ top }: { top: Report['top'] }) {
  const grow = useGrow(top.map((t) => t.productId + ':' + t.revenue).join());
  if (!top.length) return null;
  const max = top[0].revenue;
  return (
    <Card title="Produk terlaris" subtitle="Menurut nilai penjualan pada rentang ini">
      {top.map((p, i) => (
        <View
          key={p.productId}
          accessible
          accessibilityLabel={
            i + 1 + '. ' + p.name + ', ' + rupiah(p.revenue) + ', ' + p.qty + ' terjual'
          }
          style={{ gap: 5 }}
        >
          <View style={s.between}>
            <Text
              numberOfLines={1}
              style={{ flex: 1, fontSize: 14, fontWeight: '600', color: ink }}
            >
              {p.name}
            </Text>
            <Text style={[s.money, { fontSize: 14, fontWeight: '700', color: ink }]}>
              {rupiah(p.revenue)}
            </Text>
          </View>
          <View style={[s.row, { gap: 8 }]}>
            <View style={{ flex: 1, height: 8 }}>
              <Animated.View
                style={{
                  width: (p.revenue / max) * 100 + '%',
                  height: 8,
                  borderTopRightRadius: 4,
                  borderBottomRightRadius: 4,
                  backgroundColor: series.sales,
                  transformOrigin: 'left',
                  transform: [{ scaleX: grow }],
                }}
              />
            </View>
            <Text style={{ fontSize: 12, color: muted, minWidth: 64, textAlign: 'right' }}>
              {p.qty} terjual
            </Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

/** Every plotted value, reachable without tapping a bar. */
function DataTable({ range }: { range: Report['range'] }) {
  const rows = [...range.buckets].reverse();
  return (
    <View style={[s.card, { padding: 0, gap: 0 }]}>
      <View
        style={[
          s.between,
          { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: tint },
        ]}
      >
        <Text style={[s.label, { flex: 1 }]}>{range.unit === 'month' ? 'Bulan' : 'Tanggal'}</Text>
        <Text style={[s.label, { width: 70, textAlign: 'right' }]}>Trx</Text>
        <Text style={[s.label, { width: 110, textAlign: 'right' }]}>Total</Text>
      </View>
      {rows.map((b, i) => (
        <View
          key={b.key}
          style={[
            s.between,
            {
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderTopWidth: i ? 1 : 0,
              borderColor: rowLine,
            },
          ]}
        >
          <Text style={{ flex: 1, fontSize: 14, color: ink }}>
            {range.unit === 'month' ? monthLabel(b.start) : dayLabel(b.start)}
          </Text>
          <Text style={[s.money, { width: 70, textAlign: 'right', fontSize: 14, color: ink }]}>
            {b.count}
          </Text>
          <Text
            style={[
              s.money,
              { width: 110, textAlign: 'right', fontSize: 14, fontWeight: '700', color: ink },
            ]}
          >
            {rupiah(b.total)}
          </Text>
        </View>
      ))}
    </View>
  );
}
