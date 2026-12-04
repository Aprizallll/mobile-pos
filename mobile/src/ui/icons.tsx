import { View, type ViewStyle } from 'react-native';
import { accent, brand, green, surface } from './kit';

/**
 * Toko Deri mark: a shop front under a striped awning, drawn with plain Views so the
 * app needs no SVG or icon-font dependency. Every measurement is on a 44-unit grid
 * and scales with `size`.
 */
export function Logo({ size = 44 }: { size?: number }) {
  const k = size / 44;
  const at = (left: number, top: number, width: number, height: number): ViewStyle => ({
    position: 'absolute',
    left: left * k,
    top: top * k,
    width: width * k,
    height: height * k,
  });
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={brand}
      style={{ width: size, height: size, borderRadius: 13 * k, backgroundColor: green }}
    >
      {/* Roof */}
      <View style={[at(8, 9, 28, 3), { backgroundColor: accent, borderTopLeftRadius: 2 * k, borderTopRightRadius: 2 * k }]} />
      {/* Awning scallops */}
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            at(8 + i * 7, 12, 7, 8),
            {
              backgroundColor: i % 2 ? surface : accent,
              borderBottomLeftRadius: 3.5 * k,
              borderBottomRightRadius: 3.5 * k,
            },
          ]}
        />
      ))}
      {/* Pillars */}
      <View style={[at(8, 20, 2.5, 14), { backgroundColor: accent }]} />
      <View style={[at(33.5, 20, 2.5, 14), { backgroundColor: accent }]} />
      {/* Door */}
      <View style={[at(17, 24, 10, 11), { backgroundColor: accent, borderTopLeftRadius: 5 * k, borderTopRightRadius: 5 * k }]} />
      {/* Ground line */}
      <View style={[at(8, 34, 28, 2.5), { backgroundColor: accent, borderRadius: 1.25 * k }]} />
    </View>
  );
}

export type TabIconName = 'Kasir' | 'Produk' | 'Penjualan' | 'Utang' | 'Laporan';

/** 22×22 tab glyphs, drawn with Views in a single colour. */
export function TabIcon({ name, color }: { name: TabIconName; color: string }) {
  return (
    <View
      accessible={false}
      style={{ width: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}
    >
      {glyph(name, color)}
    </View>
  );
}

function glyph(name: TabIconName, color: string) {
  switch (name) {
    case 'Kasir':
      // Barcode
      return (
        <View style={{ flexDirection: 'row', alignItems: 'stretch', height: 16, gap: 1.5 }}>
          {[2, 1, 3, 1, 2, 1, 2].map((w, i) => (
            <View key={i} style={{ width: w, backgroundColor: color, borderRadius: 0.5 }} />
          ))}
        </View>
      );
    case 'Produk':
      // Box with lid and tape
      return (
        <View
          style={{ width: 18, height: 16, borderWidth: 2, borderColor: color, borderRadius: 3 }}
        >
          <View style={{ position: 'absolute', left: 0, right: 0, top: 3, height: 2, backgroundColor: color }} />
          <View style={{ position: 'absolute', left: 5, top: 0, width: 4, height: 5, backgroundColor: color }} />
        </View>
      );
    case 'Penjualan':
      // Receipt
      return (
        <View
          style={{
            width: 15,
            height: 19,
            borderWidth: 2,
            borderColor: color,
            borderRadius: 2.5,
            paddingTop: 3,
            paddingLeft: 2.5,
            gap: 2.5,
          }}
        >
          {[6, 6, 3.5].map((w, i) => (
            <View key={i} style={{ width: w, height: 2, borderRadius: 1, backgroundColor: color }} />
          ))}
        </View>
      );
    case 'Utang':
      // Wallet with clasp
      return (
        <View
          style={{
            width: 20,
            height: 15,
            borderWidth: 2,
            borderColor: color,
            borderRadius: 4,
            justifyContent: 'center',
            alignItems: 'flex-end',
          }}
        >
          <View
            style={{
              width: 7,
              height: 5,
              marginRight: 1,
              borderRadius: 2,
              backgroundColor: color,
            }}
          />
        </View>
      );
    case 'Laporan':
      // Rising bar chart on a baseline
      return (
        <View style={{ alignItems: 'center', gap: 1.5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 }}>
            {[8, 13, 17].map((h, i) => (
              <View key={i} style={{ width: 4, height: h, borderRadius: 1, backgroundColor: color }} />
            ))}
          </View>
          <View style={{ width: 20, height: 2, borderRadius: 1, backgroundColor: color }} />
        </View>
      );
  }
}
