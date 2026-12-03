import { ProductPhoto } from '../ui/ProductPhoto';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { rupiah, totalCart, type CartItem, type Line, type Payment, type Sale } from '../data/shop';
import { Button, Empty, Field, Page, s } from '../ui/kit';
const date = (utc: string) => new Date(utc).toLocaleString('id-ID');
const status = (sale: Sale) =>
  sale.method === 'cash' ? 'Tunai' : sale.settled ? 'Utang lunas' : 'Belum lunas';

export function Basket({
  items,
  change,
  pay,
  saving,
}: {
  items: CartItem[];
  saving: boolean;
  change: (id: number, by: 1 | -1) => void;
  pay: (method: Payment, name: string) => void;
}) {
  const [method, setMethod] = useState<Payment>('cash');
  const [name, setName] = useState('');
  return (
    <Page>
      <Text style={s.title}>Keranjang</Text>
      {items.length === 0 ? (
        <Empty title="Keranjang kosong" detail="Pilih atau pindai produk dari layar Kasir." />
      ) : (
        <>
          {items.map((p) => (
            <View key={p.id} style={s.card}>
              <View style={s.row}>
                <ProductPhoto product={p} />
                <View style={{ flex: 1 }}>
                  <Text style={s.heading}>{p.name}</Text>
                  <Text style={s.muted}>{rupiah(p.price)} per barang</Text>
                </View>
              </View>
              <View style={s.between}>
                <View style={s.row}>
                  <Button
                    label="−"
                    a11y={'Kurangi ' + p.name}
                    secondary
                    onPress={() => change(p.id, -1)}
                  />
                  <Text style={s.body}>{p.qty}</Text>
                  <Button
                    label="+"
                    a11y={'Tambah ' + p.name}
                    secondary
                    onPress={() => change(p.id, 1)}
                  />
                </View>
                <Text style={s.label}>{rupiah(p.price * p.qty)}</Text>
              </View>
            </View>
          ))}
          <View style={[s.card, s.between]}>
            <Text style={s.label}>Total belanja</Text>
            <Text style={s.heading}>{rupiah(totalCart(items))}</Text>
          </View>
          <Text style={s.label}>Cara bayar</Text>
          <View style={s.row}>
            <Button secondary={method !== 'cash'} label="Tunai" onPress={() => setMethod('cash')} />
            <Button
              secondary={method !== 'debt'}
              label="Catat utang"
              onPress={() => setMethod('debt')}
            />
          </View>
          {method === 'debt' && (
            <Field label="Nama pelanggan" maxLength={80} value={name} onChangeText={setName} />
          )}
          <Button
            label={method === 'cash' ? 'Simpan penjualan tunai' : 'Simpan penjualan utang'}
            busyLabel={saving ? 'Menyimpan penjualan…' : undefined}
            onPress={() => pay(method, name)}
          />
        </>
      )}
    </Page>
  );
}
export function Records({
  sales,
  debts,
  select,
}: {
  sales: Sale[];
  debts: boolean;
  select: (sale: Sale) => void;
}) {
  const [paid, setPaid] = useState(false);
  const rows = debts
    ? sales.filter((sale) => sale.method === 'debt' && Boolean(sale.settled) === paid)
    : sales;
  return (
    <FlatList
      style={s.page}
      contentContainerStyle={s.content}
      data={rows}
      keyExtractor={(sale) => String(sale.id)}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <Text style={s.title}>{debts ? 'Utang pelanggan' : 'Penjualan'}</Text>
          {debts && (
            <>
              <View style={s.card}>
                <Text style={s.muted}>Total belum lunas</Text>
                <Text style={s.title}>
                  {rupiah(
                    sales.reduce(
                      (sum, sale) =>
                        sum + (sale.method === 'debt' && !sale.settled ? sale.total : 0),
                      0,
                    ),
                  )}
                </Text>
              </View>
              <View style={s.row}>
                <Button secondary={paid} label="Belum lunas" onPress={() => setPaid(false)} />
                <Button secondary={!paid} label="Lunas" onPress={() => setPaid(true)} />
              </View>
            </>
          )}
        </View>
      }
      ListEmptyComponent={
        <Empty
          title={debts ? 'Tidak ada catatan utang' : 'Belum ada penjualan'}
          detail={
            debts
              ? 'Penjualan dengan pembayaran utang akan tampil sesuai statusnya.'
              : 'Selesaikan transaksi pertama dari keranjang.'
          }
        />
      }
      renderItem={({ item }) => (
        <View style={s.card}>
          <View style={s.between}>
            <Text style={[s.heading, { flex: 1 }]}>{item.customer || 'Penjualan #' + item.id}</Text>
            <Text style={s.label}>{rupiah(item.total)}</Text>
          </View>
          <Text style={s.muted}>
            {date(item.created)} · {status(item)}
          </Text>
          <Button secondary label={'Lihat transaksi #' + item.id} onPress={() => select(item)} />
        </View>
      )}
    />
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
  return (
    <Page>
      <Text style={s.title}>Transaksi #{sale.id}</Text>
      <Text style={s.muted}>
        {date(sale.created)} · {status(sale)}
      </Text>
      {!!sale.customer && <Text style={s.heading}>{sale.customer}</Text>}
      <View style={s.card}>
        {lines.map((line) => (
          <View key={line.productId} style={s.between}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>{line.name}</Text>
              <Text style={s.muted}>
                {line.qty} × {rupiah(line.price)}
              </Text>
            </View>
            <Text style={s.body}>{rupiah(line.qty * line.price)}</Text>
          </View>
        ))}
      </View>
      <View style={[s.card, s.between]}>
        <Text style={s.label}>Total</Text>
        <Text style={s.heading}>{rupiah(sale.total)}</Text>
      </View>
      {!!sale.settled && <Text style={s.muted}>Dilunasi pada {date(sale.settled)}</Text>}
      {sale.method === 'debt' && !sale.settled && (
        <Button
          label="Tandai lunas"
          busyLabel={saving ? 'Mencatat pelunasan…' : undefined}
          onPress={onSettle}
        />
      )}
    </Page>
  );
}
