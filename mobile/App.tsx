import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { PhotoReader } from './src/ui/ProductPhoto';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import {
  cart,
  changeQty,
  checkout,
  history,
  initialize,
  lookup,
  products,
  receipt,
  saveProduct,
  settle,
  totalCart,
  type Product,
} from './src/data/shop';
import { Catalog, Editor, PriceCard } from './src/screens/Catalog';
import { Scanner } from './src/screens/Scanner';
import { Basket, Receipt, Records } from './src/screens/Sales';
import { Backups } from './src/screens/Backups';
import { Button, green, ink, s } from './src/ui/kit';

type Tab = 'Kasir' | 'Produk' | 'Penjualan' | 'Utang';
type Route =
  | { page: 'home' | 'scan' | 'cart' | 'backup' }
  | { page: 'edit'; product?: Product; code?: string }
  | { page: 'price'; id: number }
  | { page: 'receipt'; id: number };
const home: Route = { page: 'home' };
const tabs: Tab[] = ['Kasir', 'Produk', 'Penjualan', 'Utang'];
const message = (e: unknown) => (e instanceof Error ? e.message : 'Coba lagi.');
function Store({ db }: { db: SQLiteDatabase }) {
  const [tab, setTab] = useState<Tab>('Kasir');
  const [route, setRoute] = useState<Route>(home);
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [notice, setNotice] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  const refresh = () => setRevision((n) => n + 1);
  const data = useMemo(
    () => ({ catalog: products(db), basket: cart(db), sales: history(db) }),
    [db, revision],
  );
  const readPhoto = useCallback(
    async (id: number) =>
      (
        await db.getFirstAsync<{ uri: string }>(
          'SELECT uri FROM product_photos WHERE productId=?',
          id,
        )
      )?.uri ?? null,
    [db],
  );
  const qty = data.basket.reduce((n, p) => n + p.qty, 0);
  const goHome = useCallback(() => setRoute(home), []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (writing.current) return true;
      if (route.page !== 'home') {
        goHome();
        return true;
      }
      if (tab !== 'Kasir') {
        setTab('Kasir');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [route, tab, goHome]);
  function write(action: () => void, confirmation?: string) {
    try {
      action();
      refresh();
      if (confirmation) setNotice({ text: confirmation });
    } catch (e) {
      setNotice(null);
      Alert.alert('Belum tersimpan', message(e));
    }
  }
  function save(action: () => void, confirmation: string) {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setNotice(null);
    // Give the native button a frame to paint before the synchronous SQLite transaction.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        try {
          write(action, confirmation);
        } finally {
          writing.current = false;
          setSaving(false);
        }
      }),
    );
  }
  function scanned(code: string) {
    const p = lookup(db, code);
    if (!p) setRoute({ page: 'edit', code });
    else if (tab === 'Produk') setRoute({ page: 'edit', product: p });
    else setRoute({ page: 'price', id: p.id });
  }
  const scan = () => setRoute({ page: 'scan' });
  const openCart = () => setRoute({ page: 'cart' });
  function content() {
    switch (route.page) {
      case 'scan':
        return <Scanner onCode={scanned} />;
      case 'backup':
        return (
          <Backups db={db} empty={!data.catalog.length && !data.sales.length} onRestore={refresh} />
        );
      case 'edit':
        return (
          <Editor
            product={route.product}
            code={route.code}
            saving={saving}
            onSave={(draft) =>
              save(() => {
                const id = saveProduct(db, draft, route.product?.id);
                setRoute(tab === 'Kasir' ? { page: 'price', id } : home);
              }, 'Produk disimpan.')
            }
          />
        );
      case 'price': {
        const product = data.catalog.find((p) => p.id === route.id)!;
        return (
          <PriceCard
            product={product}
            scan={scan}
            edit={() => setRoute({ page: 'edit', product })}
            cartCount={qty}
            openCart={openCart}
            add={() =>
              write(() => {
                changeQty(db, product.id, 1);
                goHome();
              }, product.name + ' masuk keranjang.')
            }
          />
        );
      }
      case 'cart':
        return (
          <Basket
            items={data.basket}
            change={(id, by) => write(() => changeQty(db, id, by))}
            saving={saving}
            pay={(method, name) =>
              save(() => {
                const id = checkout(db, method, name);
                setRoute({ page: 'receipt', id });
              }, 'Penjualan tersimpan.')
            }
          />
        );
      case 'receipt': {
        const sale = data.sales.find((item) => item.id === route.id)!;
        return (
          <Receipt
            sale={sale}
            lines={receipt(db, sale.id)}
            saving={saving}
            onSettle={() =>
              Alert.alert(
                'Konfirmasi pelunasan',
                'Sudah menerima pembayaran penuh dari ' + sale.customer + '?',
                [
                  { text: 'Batal', style: 'cancel' },
                  {
                    text: 'Sudah dibayar',
                    onPress: () => save(() => settle(db, sale.id), 'Utang ditandai lunas.'),
                  },
                ],
              )
            }
          />
        );
      }
      case 'home':
        if (tab === 'Utang' || tab === 'Penjualan')
          return (
            <Records
              key={tab}
              sales={data.sales}
              debts={tab === 'Utang'}
              select={(sale) => setRoute({ page: 'receipt', id: sale.id })}
            />
          );
        return (
          <Catalog
            key={tab}
            items={data.catalog}
            register={tab === 'Kasir'}
            scan={scan}
            create={() => setRoute({ page: 'edit' })}
            backup={() => setRoute({ page: 'backup' })}
            select={(p) =>
              setRoute(tab === 'Kasir' ? { page: 'price', id: p.id } : { page: 'edit', product: p })
            }
            count={qty}
            total={totalCart(data.basket)}
            openCart={openCart}
          />
        );
    }
  }
  return (
    <SafeAreaView style={s.page}>
      <StatusBar barStyle="dark-content" />
      <View
        style={[
          s.between,
          {
            paddingHorizontal: 20,
            paddingVertical: 9,
            borderBottomWidth: 1,
            borderColor: '#DAE0D4',
          },
        ]}
      >
        <Text style={{ color: ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.6 }}>
          Toko Harian
        </Text>
        {route.page !== 'home' && (
          <Button secondary label="Kembali" disabled={saving} onPress={goHome} />
        )}
      </View>
      <View style={{ flex: 1 }} pointerEvents={saving ? 'none' : 'auto'}>
        <PhotoReader.Provider value={readPhoto}>{content()}</PhotoReader.Provider>
        {notice && (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', top: 8, left: 16, right: 16, alignItems: 'center' }}
          >
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={{
                backgroundColor: ink,
                color: 'white',
                borderRadius: 8,
                overflow: 'hidden',
                paddingHorizontal: 14,
                paddingVertical: 9,
                fontSize: 14,
                fontWeight: '600',
                textAlign: 'center',
              }}
            >
              {notice.text}
            </Text>
          </View>
        )}
      </View>
      {route.page === 'home' && (
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: 'white',
            borderTopWidth: 1,
            borderColor: '#DCE2D7',
          }}
        >
          {tabs.map((t) => (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: t === tab }}
              key={t}
              onPress={() => setTab(t)}
              style={{
                flex: 1,
                paddingVertical: 13,
                borderTopWidth: 3,
                borderColor: t === tab ? green : 'transparent',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: t === tab ? '800' : '500',
                  color: t === tab ? green : '#54675F',
                }}
              >
                {t}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}
export default function App() {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    try {
      const connection = openDatabaseSync('toko-harian.db');
      initialize(connection);
      setDb(connection);
    } catch (e) {
      setError(message(e));
    }
  }, [attempt]);
  return (
    <SafeAreaProvider>
      {db ? (
        <Store db={db} />
      ) : (
        <SafeAreaView style={[s.page, s.content]}>
          <Text style={s.heading}>{error ? 'Database tidak dapat dibuka' : 'Membuka toko…'}</Text>
          {!!error && (
            <>
              <Text style={s.body}>{error}</Text>
              <Button
                label="Coba lagi"
                onPress={() => {
                  setError('');
                  setAttempt((n) => n + 1);
                }}
              />
            </>
          )}
        </SafeAreaView>
      )}
    </SafeAreaProvider>
  );
}
