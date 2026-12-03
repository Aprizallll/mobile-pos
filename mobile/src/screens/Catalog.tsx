import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { categories, rupiah, type Draft, type Product } from '../data/shop';
import { Button, Empty, Field, green, Page, ProductRow, s } from '../ui/kit';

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
        contentContainerStyle={[s.content, { gap: 0 }]}
        data={filtered}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={
          <View style={{ gap: 16, paddingBottom: 8 }}>
            <View style={s.between}>
              <Text style={s.title}>{register ? 'Kasir' : 'Produk'}</Text>
              {!register && <Button secondary label="Cadangan" onPress={backup} />}
            </View>
            {register ? (
              <Button label="Pindai produk" onPress={scan} />
            ) : (
              <View style={s.row}>
                <Button label="+ Tambah produk" onPress={create} />
                <Button secondary label="Pindai" onPress={scan} />
              </View>
            )}
            <Field
              label="Cari produk"
              placeholder="Nama atau barcode"
              value={search}
              onChangeText={setSearch}
              autoCorrect={false}
            />
            <View style={s.between}>
              <Text style={s.heading}>Katalog toko</Text>
              <Text style={s.muted}>{filtered.length} produk</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            action={register ? 'Pilih' : 'Edit'}
            onPress={() => select(item)}
          />
        )}
        ListEmptyComponent={
          <Empty
            title={items.length ? 'Produk tidak ditemukan' : 'Katalog masih kosong'}
            detail={
              items.length
                ? 'Coba nama atau nomor barcode lain.'
                : 'Pindai kemasan atau tambahkan produk tanpa barcode lewat menu Produk.'
            }
          />
        }
      />
      {register && count > 0 && (
        <View style={{ padding: 12, backgroundColor: 'white' }}>
          <Button
            label={'Keranjang · ' + count + ' barang   ' + rupiah(total)}
            onPress={openCart}
          />
        </View>
      )}
    </View>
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
  return (
    <Page>
      <Text style={s.title}>{product ? 'Edit produk' : 'Tambah produk'}</Text>
      {!!code && !product && (
        <Text style={s.muted}>
          Barcode belum terdaftar. Isi nama dan harga jual toko untuk menyimpannya.
        </Text>
      )}
      <PhotoField
        product={product}
        name={name}
        value={photo}
        change={setPhoto}
        busy={photoBusy}
        setBusy={setPhotoBusy}
      />
      <Field
        label="Nama produk"
        placeholder="Contoh: Mi goreng 85 g"
        maxLength={80}
        value={name}
        onChangeText={setName}
      />
      <Field
        label="Harga jual (Rp)"
        placeholder="3500"
        keyboardType="number-pad"
        value={price}
        onChangeText={setPrice}
        maxLength={9}
      />
      <Field
        label="Barcode (opsional)"
        placeholder="Nomor pada kemasan"
        autoCapitalize="none"
        autoCorrect={false}
        value={barcode}
        onChangeText={setBarcode}
        maxLength={64}
      />
      <Text style={s.label}>Kategori</Text>
      <View style={s.chips}>
        {categories.map((c) => (
          <Button key={c} secondary={c !== category} label={c} onPress={() => setCategory(c)} />
        ))}
      </View>
      <Button
        label="Simpan produk"
        busyLabel={saving ? 'Menyimpan produk…' : undefined}
        disabled={photoBusy}
        onPress={() =>
          onSave({ name, price: /^\d+$/.test(price) ? Number(price) : 0, barcode, category, photo })
        }
      />
    </Page>
  );
}
export function PriceCard({
  product,
  edit,
  add,
  scan,
  cartCount,
  openCart,
}: {
  product: Product;
  edit: () => void;
  add: () => void;
  scan: () => void;
  cartCount: number;
  openCart: () => void;
}) {
  return (
    <Page>
      <View style={[s.row, { gap: 16, alignItems: 'center' }]}>
        <ProductPhoto product={product} size={88} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.muted}>{product.category}</Text>
          <Text style={s.title}>{product.name}</Text>
        </View>
      </View>
      <View style={[s.card, { paddingVertical: 20 }]}>
        <Text style={s.muted}>Harga jual</Text>
        <Text
          style={{ fontSize: 36, color: green, fontWeight: '700', fontVariant: ['tabular-nums'] }}
        >
          {rupiah(product.price)}
        </Text>
        {!!product.barcode && <Text style={s.muted}>Barcode {product.barcode}</Text>}
      </View>
      <Button label="Tambah ke keranjang" onPress={add} />
      <Button secondary label="Pindai produk lain" onPress={scan} />
      <Button
        secondary
        label={product.photoRevision ? 'Edit produk dan foto' : 'Tambahkan foto produk'}
        onPress={edit}
      />
      {cartCount > 0 && (
        <Button secondary label={'Lihat keranjang (' + cartCount + ')'} onPress={openCart} />
      )}
    </Page>
  );
}
