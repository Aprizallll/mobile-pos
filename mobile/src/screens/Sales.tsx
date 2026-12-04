import { ProductPhoto } from '../ui/ProductPhoto';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { rupiah, totalCart, type CartItem, type Line, type Payment, type Sale } from '../data/shop';
import {
  accent,
  amber,
  amberSoft,
  Bump,
  Button,
  danger,
  Empty,
  Enter,
  Field,
  green,
  greenSoft,
  ink,
  line,
  muted,
  onInk,
  Page,
  Pill,
  pressedRow,
  radius,
  rowLine,
  s,
  Segmented,
  surface,
  Tap,
} from '../ui/kit';
import { animateLayout } from '../ui/motion';

const date = (utc: string) =>
  new Date(utc).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
const status = (sale: Sale) =>
  sale.method === 'cash' ? 'Tunai' : sale.settled ? 'Utang lunas' : 'Belum lunas';
const tone = (sale: Sale) =>
  sale.method === 'cash' ? 'neutral' : sale.settled ? 'good' : ('warn' as const);

/** −/qty/+ control. At quantity 1 the minus becomes a remove, labelled as such (Undo is offered). */
function Stepper({ item, change }: { item: CartItem; change: (by: 1 | -1) => void }) {
  const last = item.qty === 1;
  const key = (label: string, a11y: string, by: 1 | -1, color: string) => (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => change(by)}
      scale={0.9}
      hitSlop={4}
      style={(pressed) => ({
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? '#E6EAE2' : surface,
      })}
    >
      <Text style={{ fontSize: label === '×' ? 20 : 22, fontWeight: '600', color, marginTop: -2 }}>
        {label}
      </Text>
    </Tap>
  );
  return (
    <View
      style={[
        s.row,
        {
          gap: 0,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: line,
          backgroundColor: surface,
          padding: 2,
        },
      ]}
    >
      {last
        ? key('×', 'Hapus ' + item.name + ' dari keranjang', -1, danger)
        : key('−', 'Kurangi ' + item.name, -1, ink)}
      <View style={{ minWidth: 34, alignItems: 'center' }}>
        <Bump value={item.qty} style={[s.money, { fontSize: 17, fontWeight: '800', color: ink }]} />
      </View>
      {key('+', 'Tambah ' + item.name, 1, green)}
    </View>
  );
}

export function Basket({
  items,
  change,
  pay,
  saving,
  browse,
}: {
  items: CartItem[];
  saving: boolean;
  change: (item: CartItem, by: 1 | -1) => void;
  pay: (method: Payment, name: string) => void;
  browse: () => void;
}) {
  const [method, setMethod] = useState<Payment>('cash');
  const [name, setName] = useState('');
  const [tried, setTried] = useState(false);
  const total = totalCart(items);
  const count = items.reduce((n, p) => n + p.qty, 0);
  const needsName = method === 'debt' && !name.trim();
  return (
    <Page>
      <View>
        <Text style={s.eyebrow}>{count ? count + ' barang' : 'Kosong'}</Text>
        <Text style={s.title}>Keranjang</Text>
      </View>
      {items.length === 0 ? (
        <Empty
          glyph="◌"
          title="Keranjang kosong"
          detail="Pindai atau pilih produk dari layar Kasir untuk mulai berjualan."
          action={{ label: 'Kembali ke Kasir', onPress: browse }}
        />
      ) : (
        <>
          <View style={[s.card, { padding: 0, gap: 0 }]}>
            {items.map((p, i) => (
              <View
                key={p.id}
                style={{
                  padding: 12,
                  gap: 10,
                  borderTopWidth: i ? 1 : 0,
                  borderColor: rowLine,
                }}
              >
                <View style={s.row}>
                  <ProductPhoto product={p} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={[s.body, { fontWeight: '700' }]} numberOfLines={2}>
                      {p.name}
                    </Text>
                    <Text style={[s.muted, { fontSize: 13 }]}>{rupiah(p.price)} / barang</Text>
                  </View>
                </View>
                <View style={s.between}>
                  <Stepper item={p} change={(by) => change(p, by)} />
                  <Text style={[s.label, s.money, { fontSize: 16 }]}>
                    {rupiah(p.price * p.qty)}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View style={{ gap: 10, marginTop: 4 }}>
            <Text style={s.label}>Cara bayar</Text>
            <Segmented
              label="Cara bayar"
              value={method}
              onChange={(m) => {
                animateLayout();
                setMethod(m);
                setTried(false);
              }}
              options={[
                { value: 'cash', label: 'Tunai' },
                { value: 'debt', label: 'Catat utang' },
              ]}
            />
            {method === 'debt' && (
              <Field
                label="Nama pelanggan"
                placeholder="Contoh: Bu Sri"
                autoFocus
                maxLength={80}
                value={name}
                onChangeText={setName}
                clearable
                error={tried && needsName ? 'Isi nama pelanggan untuk mencatat utang.' : undefined}
                hint="Utang akan muncul di tab Utang sampai ditandai lunas."
              />
            )}
          </View>

          {/* The ending of the checkout story: total and one decisive action, together. */}
          <View
            style={{
              marginTop: 6,
              padding: 16,
              gap: 14,
              borderRadius: radius.lg,
              backgroundColor: ink,
            }}
          >
            <View style={s.between}>
              <Text style={{ color: onInk, fontSize: 14, fontWeight: '600' }}>
                Total belanja
              </Text>
              <Bump
                value={rupiah(total)}
                style={[
                  s.money,
                  { color: 'white', fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
                ]}
              />
            </View>
            <Button
              large
              variant="accent"
              label={method === 'cash' ? 'Simpan penjualan tunai' : 'Simpan sebagai utang'}
              busyLabel={saving ? 'Menyimpan penjualan…' : undefined}
              onPress={() => {
                setTried(true);
                if (needsName) return;
                pay(method, name);
              }}
            />
          </View>
        </>
      )}
    </Page>
  );
}

export function Records({
  sales,
  debts,
  select,
  openRegister,
}: {
  sales: Sale[];
  debts: boolean;
  select: (sale: Sale) => void;
  openRegister: () => void;
}) {
  const [paid, setPaid] = useState<'open' | 'paid'>('open');
  const rows = debts
    ? sales.filter((sale) => sale.method === 'debt' && Boolean(sale.settled) === (paid === 'paid'))
    : sales;
  const outstanding = sales.reduce(
    (sum, sale) => sum + (sale.method === 'debt' && !sale.settled ? sale.total : 0),
    0,
  );
  const today = new Date().toDateString();
  const todays = sales.filter((sale) => new Date(sale.created).toDateString() === today);
  return (
    <FlatList
      style={s.page}
      contentContainerStyle={[s.content, { gap: 8 }]}
      data={rows}
      keyExtractor={(sale) => String(sale.id)}
      ListHeaderComponent={
        <View style={{ gap: 14, paddingBottom: 6 }}>
          <View>
            <Text style={s.eyebrow}>{debts ? 'Catatan' : 'Riwayat'}</Text>
            <Text style={s.title}>{debts ? 'Utang pelanggan' : 'Penjualan'}</Text>
          </View>
          {debts ? (
            <>
              <Enter
                style={{
                  padding: 18,
                  gap: 2,
                  borderRadius: radius.lg,
                  backgroundColor: outstanding ? amberSoft : greenSoft,
                }}
              >
                <Text
                  style={{ color: outstanding ? amber : green, fontSize: 13, fontWeight: '700' }}
                >
                  {outstanding ? 'Total belum lunas' : 'Semua utang sudah lunas'}
                </Text>
                <Text style={[s.title, s.money, { color: outstanding ? amber : green }]}>
                  {rupiah(outstanding)}
                </Text>
              </Enter>
              <Segmented
                label="Status utang"
                value={paid}
                onChange={(v) => {
                  animateLayout();
                  setPaid(v);
                }}
                options={[
                  { value: 'open', label: 'Belum lunas' },
                  { value: 'paid', label: 'Lunas' },
                ]}
              />
            </>
          ) : (
            <Enter style={[s.row, { gap: 10 }]}>
              <Stat
                label="Hari ini"
                value={rupiah(todays.reduce((n, sale) => n + sale.total, 0))}
                strong
              />
              <Stat label="Transaksi hari ini" value={String(todays.length)} />
            </Enter>
          )}
        </View>
      }
      ListEmptyComponent={
        debts ? (
          <Empty
            glyph={paid === 'open' ? '✓' : '◌'}
            title={paid === 'open' ? 'Tidak ada utang berjalan' : 'Belum ada utang lunas'}
            detail={
              paid === 'open'
                ? 'Penjualan dengan pilihan “Catat utang” akan muncul di sini.'
                : 'Utang yang ditandai lunas akan pindah ke sini.'
            }
          />
        ) : (
          <Empty
            glyph="◌"
            title="Belum ada penjualan"
            detail="Selesaikan transaksi pertama dari keranjang, lalu riwayatnya muncul di sini."
            action={{ label: 'Buka Kasir', onPress: openRegister }}
          />
        )
      }
      renderItem={({ item }) => (
        <Tap
          accessibilityRole="button"
          accessibilityLabel={
            'Lihat transaksi ' +
            item.id +
            ', ' +
            (item.customer ?? '') +
            ' ' +
            rupiah(item.total) +
            ', ' +
            status(item)
          }
          onPress={() => select(item)}
          scale={0.98}
          style={(pressed) => [s.card, { gap: 6, backgroundColor: pressed ? pressedRow : surface }]}
        >
          <View style={s.between}>
            <Text style={[s.body, { fontWeight: '700', flex: 1 }]} numberOfLines={1}>
              {item.customer || 'Penjualan #' + item.id}
            </Text>
            <Text style={[s.label, s.money, { fontSize: 16 }]}>{rupiah(item.total)}</Text>
          </View>
          <View style={s.between}>
            <Text style={[s.muted, { fontSize: 13 }]}>
              #{item.id} · {date(item.created)}
            </Text>
            <View style={[s.row, { gap: 8 }]}>
              <Pill label={status(item)} tone={tone(item)} />
              <Text style={{ color: muted, fontSize: 18 }}>›</Text>
            </View>
          </View>
        </Tap>
      )}
    />
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View
      style={{
        flex: 1,
        padding: 14,
        gap: 2,
        borderRadius: radius.md,
        backgroundColor: strong ? ink : surface,
        borderWidth: strong ? 0 : 1,
        borderColor: line,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '700', color: strong ? onInk : muted }}>
        {label}
      </Text>
      <Text
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[s.money, { fontSize: 20, fontWeight: '800', color: strong ? accent : ink }]}
      >
        {value}
      </Text>
    </View>
  );
}

export function Receipt({
  sale,
  lines,
  onSettle,
  saving,
}: {
  sale: Sale;
  lines: Line[];
  onSettle: () => void;
  saving: boolean;
}) {
  const open = sale.method === 'debt' && !sale.settled;
  return (
    <Page>
      <Enter style={s.between}>
        <View>
          <Text style={s.eyebrow}>{date(sale.created)}</Text>
          <Text style={s.title}>Transaksi #{sale.id}</Text>
        </View>
        <Pill label={status(sale)} tone={tone(sale)} />
      </Enter>
      {!!sale.customer && (
        <Enter delay={40} style={[s.row, s.card]}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: open ? amberSoft : greenSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontWeight: '800', color: open ? amber : green }}>
              {sale.customer.trim().slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.muted, { fontSize: 12 }]}>Pelanggan</Text>
            <Text style={s.heading}>{sale.customer}</Text>
          </View>
        </Enter>
      )}
      <Enter delay={80} style={[s.card, { gap: 12 }]}>
        {lines.map((l) => (
          <View key={l.productId} style={s.between}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{l.name}</Text>
              <Text style={[s.muted, s.money, { fontSize: 13 }]}>
                {l.qty} × {rupiah(l.price)}
              </Text>
            </View>
            <Text style={[s.body, s.money]}>{rupiah(l.qty * l.price)}</Text>
          </View>
        ))}
        <View style={[s.divider, { borderStyle: 'dashed' }]} />
        <View style={s.between}>
          <Text style={s.label}>Total</Text>
          <Text style={[s.money, { fontSize: 22, fontWeight: '800', color: ink }]}>
            {rupiah(sale.total)}
          </Text>
        </View>
      </Enter>
      {!!sale.settled && (
        <Enter
          style={[s.row, { padding: 12, borderRadius: radius.md, backgroundColor: greenSoft }]}
        >
          <Text style={{ color: green, fontWeight: '900' }}>✓</Text>
          <Text style={{ color: green, fontWeight: '600', flex: 1 }}>
            Dilunasi pada {date(sale.settled)}
          </Text>
        </Enter>
      )}
      {open && (
        <Button
          large
          label="Tandai lunas"
          busyLabel={saving ? 'Mencatat pelunasan…' : undefined}
          onPress={onSettle}
        />
      )}
    </Page>
  );
}
