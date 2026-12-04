import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { TabIcon } from './icons';
import { Bump } from './kit';
import { reduceMotion } from './motion';
import { accent, amber, amberSoft, green, greenSoft, ink, line, muted, surface } from './tokens';

export type Tab = 'Kasir' | 'Produk' | 'Penjualan' | 'Utang' | 'Laporan';
export const tabs: Tab[] = ['Kasir', 'Produk', 'Penjualan', 'Utang', 'Laporan'];

export function TabBar({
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
              <TabIcon name={t} color={selected ? 'white' : muted} />
              {badge > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: -9,
                    right: -13,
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
