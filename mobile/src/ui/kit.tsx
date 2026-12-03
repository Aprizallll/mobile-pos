import { ProductPhoto } from './ProductPhoto';
import type { PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { rupiah, type Product } from '../data/shop';

export const ink = '#173D33';
export const green = '#146547';
export const paper = '#FDFCF8';
export const accent = '#DEEF98';
export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  content: { paddingHorizontal: 20, paddingVertical: 18, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  card: {
    paddingVertical: 14,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#C9D1C7',
  },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1.2, color: ink },
  heading: { fontSize: 19, fontWeight: '700', color: ink },
  body: { fontSize: 16, color: ink },
  muted: { fontSize: 14, lineHeight: 20, color: '#54675F' },
  label: { fontSize: 14, fontWeight: '700', color: ink },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#AFBFB2',
    borderRadius: 6,
    backgroundColor: 'white',
    color: ink,
    fontSize: 16,
  },
  empty: { padding: 18, gap: 6, backgroundColor: '#E9EEE0', borderRadius: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
export function Page({ children }: PropsWithChildren) {
  return (
    <ScrollView
      style={s.page}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}
export function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
  a11y,
  busyLabel,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  a11y?: string;
  busyLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busyLabel || a11y || label}
      accessibilityState={{ disabled: disabled || !!busyLabel, busy: !!busyLabel }}
      disabled={disabled || !!busyLabel}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: 15,
        paddingVertical: 10,
        borderRadius: 6,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: secondary ? StyleSheet.hairlineWidth : 0,
        borderColor: '#B8C4BA',
        backgroundColor: secondary ? paper : green,
        opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
      })}
    >
      {!!busyLabel && <ActivityIndicator size="small" color={secondary ? ink : 'white'} />}
      <Text
        style={{ flexShrink: 1, fontSize: 15, fontWeight: '700', color: secondary ? ink : 'white' }}
      >
        {busyLabel || label}
      </Text>
    </Pressable>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#687B70"
        {...props}
        style={s.input}
      />
    </View>
  );
}
export function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <View style={s.empty}>
      <Text style={s.heading}>{title}</Text>
      <Text style={s.muted}>{detail}</Text>
    </View>
  );
}
export function ProductRow({
  product,
  action,
  onPress,
}: {
  product: Product;
  action: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={action + ' ' + product.name}
      onPress={onPress}
      style={({ pressed }) => [s.card, s.between, { opacity: pressed ? 0.7 : 1 }]}
    >
      <ProductPhoto product={product} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.body, { fontWeight: '600' }]}>{product.name}</Text>
        <Text style={s.muted}>{product.category}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', maxWidth: '39%', gap: 4 }}>
        <Text style={[s.label, { fontVariant: ['tabular-nums'] }]}>{rupiah(product.price)}</Text>
        {action === 'Edit' && <Text style={{ fontSize: 13, color: green }}>Edit</Text>}
      </View>
    </Pressable>
  );
}
