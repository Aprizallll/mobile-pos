import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Text, View } from 'react-native';
import { categories, rupiah, type Draft, type Product } from '../data/shop';
import {
  accent,
  Bump,
  Button,
  Chip,
  Empty,
  Enter,
  Field,
  green,
  greenSoft,
  ink,
  Page,
  Pill,
  ProductRow,
  radius,
  s,
  Tap,
} from '../ui/kit';
import { reduceMotion, spring } from '../ui/motion';

import { PhotoField } from './PhotoField';
import { ProductPhoto } from '../ui/ProductPhoto';

type CatalogProps = {
  items: Product[];
  register: boolean;
  scan: () => void;
  create: () => void;
  select: (p: Product) => void;
  backup: () => void;
  count: number;
  inCart: Map<number, number>;
  total: number;
  openCart: () => void;
};
export function Catalog({
  items,
  register,
  scan,
  create,
  select,
  backup,
  count,
  inCart,
  total,
  openCart,
}: CatalogProps) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const filtered = items.filter(
    (p) => p.name.toLowerCase().includes(term) || (p.barcode ?? '').includes(term),
  );
  return (
    <View style={s.page}>
      <FlatList
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.content, { gap: 0, paddingBottom: register && count ? 110 : 28 }]}
        data={filtered}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingBottom: 12 }}>
            {register ? (
              <ScanHero onPress={scan} />
            ) : (
              <>
                <View style={s.between}>
                  <View>
                    <Text style={s.eyebrow}>Katalog</Text>
                    <Text style={s.title}>Produk</Text>
                  </View>
                  <Button variant="ghost" label="Cadangan ›" onPress={backup} />
                </View>
                <View style={s.row}>
                  <Button grow label="+ Tambah produk" onPress={create} />
                  <Button secondary label="Pindai" onPress={scan} />
                </View>
              </>
            )}
            <Field
              label="Cari produk"
              placeholder="Nama atau barcode"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
              clearable
              returnKeyType="search"
            />
            <View style={s.between}>
              <Text style={s.heading}>{term ? 'Hasil pencarian' : 'Katalog toko'}</Text>
              <Pill label={filtered.length + ' produk'} />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            action={register ? 'Pilih' : 'Edit'}
            inCart={register ? inCart.get(item.id) : 0}
            onPress={() => select(item)}
          />
        )}
        ListEmptyComponent={
          items.length ? (
            <Empty
              glyph="⌕"
              title="Produk tidak ditemukan"
              detail={
                'Tidak ada yang cocok dengan “' +
                search.trim() +
                '”. Coba nama lain atau pindai barcode.'
              }
              action={{ label: 'Hapus pencarian', onPress: () => setSearch('') }}
            />
          ) : (
            <Empty
              glyph="▦"
              title="Katalog masih kosong"
              detail="Pindai kemasan untuk mendaftarkan produk pertama, atau tambah produk tanpa barcode seperti telur curah."
              action={
                register
                  ? { label: 'Pindai produk pertama', onPress: scan }
                  : { label: '+ Tambah produk', onPress: create }
              }
            />
          )
        }
      />
      {register && <CartBar count={count} total={total} onPress={openCart} />}
    </View>
  );
}

/** The most frequent trigger gets the biggest, most reachable target. */
function ScanHero({ onPress }: { onPress: () => void }) {
  const sweep = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(sweep, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [sweep]);
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel="Pindai produk"
      accessibilityHint="Membuka kamera untuk membaca barcode"
      onPress={onPress}
      scale={0.98}
      style={{
        backgroundColor: green,
        borderRadius: radius.lg,
        padding: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 16,
          backgroundColor: 'rgba(255,255,255,0.1)',
          borderWidth: 2,
          borderColor: accent,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ flexDirection: 'row', gap: 2, height: 30, alignItems: 'stretch' }}>
          {[3, 1, 2, 1, 3, 2, 1, 2].map((w, i) => (
            <View key={i} style={{ width: w, backgroundColor: 'white', opacity: 0.85 }} />
          ))}
        </View>
        <Animated.View
          style={{
            position: 'absolute',
            left: 4,
            right: 4,
            height: 2,
            borderRadius: 1,
            backgroundColor: accent,
            top: 8,
            transform: [
              { translateY: sweep.interpolate({ inputRange: [0, 1], outputRange: [0, 44] }) },
            ],
          }}
        />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ color: 'white', fontSize: 21, fontWeight: '800', letterSpacing: -0.4 }}>
          Pindai produk
        </Text>
        <Text style={{ color: '#CFE5D9', fontSize: 14, lineHeight: 19 }}>
          Cek harga jual, lalu tambahkan ke keranjang.
        </Text>
      </View>
      <Text style={{ color: accent, fontSize: 28, fontWeight: '300' }}>›</Text>
    </Tap>
  );
}

/** Slides up when the first item enters the basket; the count bumps on each change. */
function CartBar({ count, total, onPress }: { count: number; total: number; onPress: () => void }) {
  const y = useRef(new Animated.Value(count ? 0 : 1)).current;
  const [mounted, setMounted] = useState(count > 0);
  useEffect(() => {
    if (count) setMounted(true);
    const done = () => !count && setMounted(false);
    if (reduceMotion()) {
      y.setValue(count ? 0 : 1);
      done();
      return;
    }
    Animated.spring(y, { toValue: count ? 0 : 1, ...spring.settle, useNativeDriver: true }).start(
      done,
    );
  }, [count, y]);
  if (!mounted) return null;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: 12,
        transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [0, 120] }) }],
      }}
    >
      <Tap
        accessibilityRole="button"
        accessibilityLabel={'Buka keranjang, ' + count + ' barang, total ' + rupiah(total)}
        onPress={onPress}
        scale={0.98}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderRadius: 18,
          backgroundColor: ink,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <View
          style={{
            minWidth: 38,
            height: 38,
            borderRadius: 12,
            backgroundColor: accent,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 6,
          }}
        >
          <Bump value={count} style={{ fontSize: 16, fontWeight: '900', color: ink }} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#B9CCC3', fontSize: 12, fontWeight: '600' }}>
            Keranjang · {count} barang
          </Text>
          <Text style={[s.money, { color: 'white', fontSize: 18, fontWeight: '800' }]}>
            {rupiah(total)}
          </Text>
        </View>
        <Text style={{ color: accent, fontSize: 15, fontWeight: '800' }}>Bayar ›</Text>
      </Tap>
    </Animated.View>
  );
}

export function Editor({
  product,
  code,
  onSave,
  saving,
}: {
  product?: Product;
  code?: string;
  onSave: (draft: Draft) => void;
  saving: boolean;
}) {
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photo, setPhoto] = useState<string | null | undefined>();
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [category, setCategory] = useState(product?.category ?? categories[0]);
  const [barcode, setBarcode] = useState(code ?? product?.barcode ?? '');
  const [tried, setTried] = useState(false);
  const amount = /^\d+$/.test(price) ? Number(price) : 0;
  const nameError = tried && !name.trim() ? 'Isi nama produk.' : undefined;
  const priceError = tried && amount < 1 ? 'Isi harga jual minimal Rp1.' : undefined;
  return (
    <Page>
      <Enter>
        <Text style={s.eyebrow}>
          {product ? 'Ubah data' : code ? 'Barcode baru' : 'Produk baru'}
        </Text>
        <Text style={s.title}>{product ? 'Edit produk' : 'Tambah produk'}</Text>
      </Enter>
      {!!code && !product && (
        <Enter
          delay={60}
          style={[
            s.row,
            {
              padding: 12,
              borderRadius: radius.md,
              backgroundColor: greenSoft,
              alignItems: 'flex-start',
            },
          ]}
        >
          <Text style={{ color: green, fontWeight: '900' }}>i</Text>
          <Text style={[s.muted, { flex: 1, color: ink }]}>
            Barcode <Text style={{ fontWeight: '700' }}>{code}</Text> belum terdaftar. Isi nama dan
            harga jual toko untuk menyimpannya.
          </Text>
        </Enter>
      )}
      <View style={s.card}>
        <PhotoField
          product={product}
          name={name}
          value={photo}
          change={setPhoto}
          busy={photoBusy}
          setBusy={setPhotoBusy}
        />
      </View>
      <Field
        label="Nama produk"
        placeholder="Contoh: Mi goreng 85 g"
        maxLength={80}
        value={name}
        onChangeText={setName}
        error={nameError}
      />
      <Field
        label="Harga jual"
        prefix="Rp"
        placeholder="3500"
        keyboardType="number-pad"
        value={price}
        // Poka-yoke: only digits can be typed, so the price can never be malformed.
        onChangeText={(v) => setPrice(v.replace(/\D/g, ''))}
        maxLength={9}
        error={priceError}
        hint={amount ? 'Tampil sebagai ' + rupiah(amount) : 'Tanpa titik atau koma.'}
      />
      <Field
        label="Barcode (opsional)"
        placeholder="Nomor pada kemasan"
        autoCapitalize="none"
        autoCorrect={false}
        value={barcode}
        onChangeText={setBarcode}
        maxLength={64}
        clearable
        hint={barcode ? undefined : 'Kosongkan untuk barang curah tanpa kemasan.'}
      />
      <Text style={s.label}>Kategori</Text>
      <View style={s.chips} accessibilityRole="radiogroup" accessibilityLabel="Kategori">
        {categories.map((c) => (
          <Chip key={c} label={c} selected={c === category} onPress={() => setCategory(c)} />
        ))}
      </View>
      <View style={{ marginTop: 6 }}>
        <Button
          large
          label="Simpan produk"
          busyLabel={saving ? 'Menyimpan produk…' : undefined}
          disabled={photoBusy}
          onPress={() => {
            setTried(true);
            if (!name.trim() || amount < 1) return;
            onSave({ name, price: amount, barcode, category, photo });
          }}
        />
      </View>
    </Page>
  );
}

export function PriceCard({
  product,
  edit,
  add,
  scan,
  inCart,
}: {
  product: Product;
  edit: () => void;
  add: () => void;
  scan: () => void;
  inCart: number;
}) {
  return (
    <Page>
      <Enter style={[s.row, { gap: 16, alignItems: 'center' }]}>
        <ProductPhoto product={product} size={88} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.eyebrow}>{product.category}</Text>
          <Text style={[s.title, { fontSize: 24 }]}>{product.name}</Text>
        </View>
      </Enter>
      {/* The peak moment: the price the customer is waiting for, large and unmistakable. */}
      <Enter
        delay={70}
        style={{ backgroundColor: green, borderRadius: radius.lg, padding: 20, gap: 4 }}
      >
        <Text style={{ color: '#CFE5D9', fontSize: 13, fontWeight: '700', letterSpacing: 0.6 }}>
          HARGA JUAL
        </Text>
        <Text
          accessibilityRole="header"
          adjustsFontSizeToFit
          numberOfLines={1}
          style={[s.money, { fontSize: 44, color: accent, fontWeight: '800', letterSpacing: -1 }]}
        >
          {rupiah(product.price)}
        </Text>
        <View style={[s.between, { marginTop: 6 }]}>
          <Text style={{ color: '#CFE5D9', fontSize: 13 }}>
            {product.barcode ? 'Barcode ' + product.barcode : 'Tanpa barcode'}
          </Text>
          {inCart > 0 && (
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.14)',
                borderRadius: radius.pill,
                paddingHorizontal: 10,
                paddingVertical: 3,
              }}
            >
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>
                {inCart} di keranjang
              </Text>
            </View>
          )}
        </View>
      </Enter>
      <Enter delay={140} style={{ gap: 10 }}>
        <Button
          large
          label="Tambah ke keranjang"
          onPress={add}
          trailing={<Text style={{ color: accent, fontWeight: '800', fontSize: 16 }}>+1</Text>}
        />
        <View style={s.row}>
          <Button grow secondary label="Pindai lainnya" onPress={scan} />
          <Button
            grow
            secondary
            label={product.photoRevision ? 'Edit produk' : 'Tambah foto'}
            onPress={edit}
          />
        </View>
      </Enter>
    </Page>
  );
}
