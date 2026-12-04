import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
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
import {
  accent,
  amber,
  amberSoft,
  brand,
  Bump,
  Button,
  green,
  greenSoft,
  ink,
  line,
  muted,
  paper,
  radius,
  s,
  surface,
  Tap,
} from './src/ui/kit';
import { animateLayout, reduceMotion, useEntrance, usePresence } from './src/ui/motion';

type Tab = 'Kasir' | 'Produk' | 'Penjualan' | 'Utang' | 'Laporan';
type Route =
  | { page: 'home' | 'scan' | 'cart' | 'backup' }
  | { page: 'edit'; product?: Product; code?: string }
  | { page: 'price'; id: number }
  | { page: 'receipt'; id: number };
const home: Route = { page: 'home' };
const tabs: Tab[] = ['Kasir', 'Produk', 'Penjualan', 'Utang', 'Laporan'];
type Notice = { text: string; undo?: () => void };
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
        const product = data.catalog.find((p) => p.id === route.id)!;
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
  const titles: Record<Route['page'], string> = {
    home: tab,
    scan: 'Pindai',
    cart: 'Keranjang',
    backup: 'Cadangan',
    edit: 'Produk',
    price: 'Harga',
    receipt: 'Transaksi',
  };
  return (
    <SafeAreaView style={s.page} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" />
      <Header
        context={titles[route.page]}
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

function Header({
  context,
  back,
  disabled,
  cartCount,
  openCart,
}: {
  context: string;
  back?: () => void;
  disabled: boolean;
  cartCount: number;
  openCart?: () => void;
}) {
  return (
    <View
      style={[
        s.between,
        {
          paddingHorizontal: 16,
          paddingVertical: 10,
          minHeight: 60,
          backgroundColor: paper,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderColor: line,
        },
      ]}
    >
      <View style={[s.row, { flex: 1 }]}>
        {back ? (
          <Tap
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            disabled={disabled}
            onPress={back}
            hitSlop={6}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: surface,
              borderWidth: 1,
              borderColor: line,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: disabled ? 0.4 : 1,
            }}
          >
            <Text style={{ fontSize: 22, color: ink, marginTop: -3 }}>‹</Text>
          </Tap>
        ) : (
          <View
            accessible={false}
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              backgroundColor: green,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: accent, fontWeight: '900', fontSize: 15, letterSpacing: -0.5 }}>
              TD
            </Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text
            accessibilityRole="header"
            style={{ color: ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.4 }}
          >
            {brand}
          </Text>
          <Text style={[s.muted, { fontSize: 12, lineHeight: 15 }]}>{context}</Text>
        </View>
      </View>
      {openCart && (
        <Tap
          accessibilityRole="button"
          accessibilityLabel={'Buka keranjang, ' + cartCount + ' barang'}
          onPress={openCart}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            height: 40,
            paddingHorizontal: 12,
            borderRadius: radius.pill,
            backgroundColor: accent,
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '700', color: ink }}>Keranjang</Text>
          <View
            style={{
              minWidth: 22,
              height: 22,
              paddingHorizontal: 5,
              borderRadius: 11,
              backgroundColor: ink,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bump value={cartCount} style={{ color: 'white', fontSize: 12, fontWeight: '800' }} />
          </View>
        </Tap>
      )}
    </View>
  );
}

function TabBar({
  tab,
  setTab,
  badges,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  badges: Partial<Record<Tab, number>>;
}) {
  const [width, setWidth] = useState(0);
  const index = tabs.indexOf(tab);
  const x = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduceMotion()) x.setValue(index);
    else
      Animated.spring(x, {
        toValue: index,
        speed: 20,
        bounciness: 4,
        useNativeDriver: true,
      }).start();
  }, [index, x]);
  const slot = width / tabs.length;
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        marginHorizontal: 8,
        marginBottom: 6,
        marginTop: 2,
        padding: 0,
        borderRadius: 18,
        backgroundColor: surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
      }}
    >
      {!!slot && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 5,
            bottom: 5,
            left: 5,
            width: slot - 10,
            borderRadius: 13,
            backgroundColor: green,
            transform: [{ translateX: Animated.multiply(x, slot) }],
          }}
        />
      )}
      {tabs.map((t) => {
        const selected = t === tab;
        const badge = badges[t] ?? 0;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={t + (badge ? ', ' + badge : '')}
            key={t}
            onPress={() => setTab(t)}
            style={{ flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center' }}
          >
            <View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  fontSize: 12,
                  fontWeight: selected ? '800' : '600',
                  color: selected ? 'white' : muted,
                }}
              >
                {t}
              </Text>
              {badge > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -12,
                    right: -14,
                    minWidth: 18,
                    height: 18,
                    paddingHorizontal: 4,
                    borderRadius: 9,
                    backgroundColor: selected ? accent : t === 'Utang' ? amberSoft : greenSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bump
                    value={badge}
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      color: t === 'Utang' && !selected ? amber : ink,
                    }}
                  />
                </View>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Modeless feedback. Slides in from the top, never blocks input, and carries an Undo
 * when the action is reversible — so we never need an "Are you sure?" for routine changes.
 */
function Toast({ notice, dismiss }: { notice: Notice | null; dismiss: () => void }) {
  const [shown, visible] = usePresence(notice);
  if (!shown) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: 10,
        left: 14,
        right: 14,
        alignItems: 'center',
        opacity: visible,
        transform: [
          { translateY: visible.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) },
        ],
      }}
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          s.row,
          {
            maxWidth: 480,
            alignSelf: 'stretch',
            backgroundColor: ink,
            borderRadius: 14,
            paddingLeft: 12,
            paddingRight: shown.undo ? 6 : 14,
            paddingVertical: 6,
            minHeight: 48,
            shadowColor: '#000',
            shadowOpacity: 0.18,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          },
        ]}
      >
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: ink, fontWeight: '900', fontSize: 13 }}>✓</Text>
        </View>
        <Text style={{ flex: 1, color: 'white', fontSize: 14, fontWeight: '600' }}>
          {shown.text}
        </Text>
        {shown.undo && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Batalkan"
            onPress={() => {
              shown.undo?.();
              dismiss();
            }}
            style={({ pressed }) => ({
              paddingHorizontal: 12,
              minHeight: 36,
              justifyContent: 'center',
              borderRadius: 10,
              backgroundColor: pressed ? '#2A4A42' : 'transparent',
            })}
          >
            <Text style={{ color: accent, fontWeight: '800', fontSize: 14 }}>Batalkan</Text>
          </Pressable>
        )}
      </View>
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
