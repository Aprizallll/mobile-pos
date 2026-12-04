import { StyleSheet, Text, View } from 'react-native';
import { Logo } from './icons';
import { Bump, s, Tap } from './kit';
import { accent, ink, line, paper, radius, surface } from './tokens';

export function Header({
  back,
  disabled,
  cartCount,
  openCart,
}: {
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
        {back && (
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
        )}
        <Logo />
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
