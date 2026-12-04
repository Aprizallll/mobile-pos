import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Animated, BackHandler, StatusBar, Text, View } from 'react-native';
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
import { Dashboard } from './src/screens/Dashboard';
import { brand, Button, Empty, Page, s } from './src/ui/kit';
import { Header } from './src/ui/Header';
import { TabBar, type Tab } from './src/ui/TabBar';
import { Toast, type Notice } from './src/ui/Toast';
import { animateLayout, useEntrance } from './src/ui/motion';

type Route =
  | { page: 'home' | 'scan' | 'cart' | 'backup' }
  | { page: 'edit'; product?: Product; code?: string }
  | { page: 'price'; id: number }
  | { page: 'receipt'; id: number };
const home: Route = { page: 'home' };
const message = (e: unknown) => (e instanceof Error ? e.message : 'Coba lagi.');
function Store({ db }: { db: SQLiteDatabase }) {
  const [tab, setTab] = useState<Tab>('Kasir');
  const [route, setRoute] = useState<Route>(home);
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    if (!notice) return;
    // Reversible actions stay on screen longer so there is time to reach Undo.
    const timer = setTimeout(() => setNotice(null), notice.undo ? 4500 : 2400);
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
  const inCart = useMemo(() => new Map(data.basket.map((p) => [p.id, p.qty])), [data.basket]);
  const openDebts = data.sales.filter((sale) => sale.method === 'debt' && !sale.settled).length;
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
  function write(action: () => void, confirmation?: string, undo?: () => void) {
    try {
      action();
      refresh();
      if (confirmation)
        setNotice({
          text: confirmation,
          undo: undo && (() => write(() => (animateLayout(), undo()))),
        });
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
        const product = data.catalog.find((p) => p.id === route.id);
        if (!product) return <Missing what="Produk" back={goHome} />;
        return (
          <PriceCard
            product={product}
            scan={scan}
            edit={() => setRoute({ page: 'edit', product })}
            inCart={inCart.get(product.id) ?? 0}
            add={() =>
              write(
                () => {
                  changeQty(db, product.id, 1);
                  goHome();
                },
                product.name + ' masuk keranjang.',
                () => changeQty(db, product.id, -1),
              )
            }
          />
        );
      }
      case 'cart':
        return (
          <Basket
            items={data.basket}
            change={(item, by) => {
              const removing = by === -1 && item.qty === 1;
              if (removing) animateLayout();
              write(
                () => changeQty(db, item.id, by),
                removing ? item.name + ' dihapus dari keranjang.' : undefined,
                removing ? () => changeQty(db, item.id, 1) : undefined,
              );
            }}
            browse={goHome}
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
        const sale = data.sales.find((item) => item.id === route.id);
        if (!sale) return <Missing what="Transaksi" back={goHome} />;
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
        if (tab === 'Laporan')
          return <Dashboard db={db} revision={revision} openRegister={() => setTab('Kasir')} />;
        if (tab === 'Utang' || tab === 'Penjualan')
          return (
            <Records
              key={tab}
              sales={data.sales}
              debts={tab === 'Utang'}
              select={(sale) => setRoute({ page: 'receipt', id: sale.id })}
              openRegister={() => setTab('Kasir')}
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
            inCart={inCart}
            total={totalCart(data.basket)}
            openCart={openCart}
          />
        );
    }
  }
  return (
    <SafeAreaView style={s.page} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <Header
        back={route.page !== 'home' ? goHome : undefined}
        disabled={saving}
        cartCount={qty}
        openCart={
          qty > 0 && route.page !== 'cart' && !(route.page === 'home' && tab === 'Kasir')
            ? openCart
            : undefined
        }
      />
      <View style={{ flex: 1 }} pointerEvents={saving ? 'none' : 'auto'}>
        <PhotoReader.Provider value={readPhoto}>
          <View key={route.page + ':' + tab} style={{ flex: 1 }}>
            <Screen>{content()}</Screen>
          </View>
        </PhotoReader.Provider>
        <Toast notice={notice} dismiss={() => setNotice(null)} />
      </View>
      {route.page === 'home' && (
        <TabBar tab={tab} setTab={setTab} badges={{ Kasir: qty, Utang: openDebts }} />
      )}
    </SafeAreaView>
  );
}

/** Shown if a route points at a record that no longer exists, instead of crashing. */
function Missing({ what, back }: { what: string; back: () => void }) {
  return (
    <Page>
      <Empty
        glyph="?"
        title={what + ' tidak ditemukan'}
        detail="Data ini mungkin sudah berubah. Kembali ke layar utama lalu coba lagi."
        action={{ label: 'Kembali', onPress: back }}
      />
    </Page>
  );
}

/** Screen-level transition: a short fade-and-lift so navigation reads as movement, not a jump cut. */
function Screen({ children }: { children: ReactNode }) {
  const t = useEntrance();
  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: t,
        transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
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
          <Text style={s.heading}>
            {error ? 'Database tidak dapat dibuka' : 'Membuka ' + brand + '…'}
          </Text>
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
