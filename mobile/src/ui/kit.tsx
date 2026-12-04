import { ProductPhoto } from './ProductPhoto';
import { useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { rupiah, type Product } from '../data/shop';
import { reduceMotion, spring, useBump, useEntrance, useToggle } from './motion';

// Design tokens
export const brand = 'Toko Deri';
export const ink = '#14302A';
export const muted = '#5B6E66';
export const green = '#0F5C42';
export const greenSoft = '#E2F1E8';
export const paper = '#F5F4EE';
export const surface = '#FFFFFF';
export const line = '#E2E5DC';
export const accent = '#D4EF6A';
export const amber = '#8A5A0B';
export const amberSoft = '#FBEFD5';
export const danger = '#A8322A';
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };

export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 28, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  card: {
    padding: 14,
    gap: 10,
    backgroundColor: surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: line,
  },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: line },
  eyebrow: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: muted,
  },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.9, color: ink },
  heading: { fontSize: 18, fontWeight: '700', color: ink, letterSpacing: -0.2 },
  body: { fontSize: 16, color: ink },
  muted: { fontSize: 14, lineHeight: 20, color: muted },
  label: { fontSize: 14, fontWeight: '700', color: ink },
  money: { fontVariant: ['tabular-nums'] },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: ink,
    fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

/** Pressable with a quick scale-down while held: the trigger answers the finger before release. */
export function Tap({
  children,
  style,
  scale = 0.97,
  disabled,
  ...props
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle> | ((pressed: boolean) => StyleProp<ViewStyle>);
  scale?: number;
  disabled?: boolean;
  onPress?: () => void;
  accessibilityRole?: 'button' | 'tab' | 'radio' | 'link';
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityState?: object;
  hitSlop?: number;
}>) {
  const value = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);
  const to = (v: number) =>
    reduceMotion()
      ? value.setValue(v)
      : Animated.spring(value, { toValue: v, ...spring.press, useNativeDriver: true }).start();
  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => {
        setPressed(true);
        to(scale);
      }}
      onPressOut={() => {
        setPressed(false);
        to(1);
      }}
      {...props}
    >
      <Animated.View
        style={[
          typeof style === 'function' ? style(pressed) : style,
          { transform: [{ scale: value }] },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

/** Fades and lifts its content in once, on mount. */
export function Enter({
  children,
  delay = 0,
  style,
}: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  const t = useEntrance(delay);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: t,
          transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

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

type Variant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';
export function Button({
  label,
  onPress,
  secondary = false,
  variant,
  disabled = false,
  a11y,
  busyLabel,
  trailing,
  large,
  grow,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  variant?: Variant;
  disabled?: boolean;
  a11y?: string;
  busyLabel?: string;
  trailing?: ReactNode;
  large?: boolean;
  grow?: boolean;
}) {
  const kind: Variant = variant ?? (secondary ? 'secondary' : 'primary');
  const colors = {
    primary: { bg: green, fg: 'white', border: green },
    accent: { bg: accent, fg: ink, border: accent },
    secondary: { bg: surface, fg: ink, border: line },
    ghost: { bg: 'transparent', fg: green, border: 'transparent' },
    danger: { bg: surface, fg: danger, border: '#EBC9C5' },
  }[kind];
  const busy = !!busyLabel;
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={busyLabel || a11y || label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={(pressed) => ({
        flexGrow: grow ? 1 : 0,
        minHeight: large ? 54 : 44,
        flexDirection: 'row',
        gap: 8,
        paddingHorizontal: large ? 18 : 15,
        paddingVertical: 10,
        borderRadius: radius.sm + 2,
        justifyContent: trailing ? 'space-between' : 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: pressed && kind !== 'primary' && kind !== 'accent' ? '#EEF1EA' : colors.bg,
        opacity: disabled ? 0.4 : 1,
      })}
    >
      <View style={[s.row, { gap: 8, flexShrink: 1 }]}>
        {busy && <ActivityIndicator size="small" color={colors.fg} />}
        <Text
          style={{
            flexShrink: 1,
            fontSize: large ? 16 : 15,
            fontWeight: '700',
            color: colors.fg,
          }}
        >
          {busyLabel || label}
        </Text>
      </View>
      {!busy && trailing}
    </Tap>
  );
}

/** Text field whose border lights up on focus; optional inline clear and hint. */
export function Field({
  label,
  hint,
  error,
  clearable,
  prefix,
  ...props
}: TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  clearable?: boolean;
  prefix?: string;
}) {
  const [focused, setFocused] = useState(false);
  const focus = useToggle(focused, 140);
  const borderColor = error
    ? danger
    : focus.interpolate({ inputRange: [0, 1], outputRange: [line, green] });
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <Animated.View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: surface,
          borderRadius: radius.sm + 2,
          borderWidth: 1.5,
          borderColor,
        }}
      >
        {!!prefix && (
          <Text style={{ paddingLeft: 14, fontSize: 16, fontWeight: '600', color: muted }}>
            {prefix}
          </Text>
        )}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#8A9A91"
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={s.input}
        />
        {clearable && !!props.value && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Hapus isian ' + label}
            hitSlop={8}
            onPress={() => props.onChangeText?.('')}
            style={{
              marginRight: 10,
              width: 26,
              height: 26,
              borderRadius: 13,
              backgroundColor: '#E8ECE5',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: muted, fontSize: 15, fontWeight: '700', marginTop: -1 }}>×</Text>
          </Pressable>
        )}
      </Animated.View>
      {!!(error || hint) && (
        <Text
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          style={[s.muted, { fontSize: 13 }, !!error && { color: danger }]}
        >
          {error || hint}
        </Text>
      )}
    </View>
  );
}

/** Empty states guide toward the next action instead of staring blankly. */
export function Empty({
  title,
  detail,
  glyph = '◎',
  action,
}: {
  title: string;
  detail: string;
  glyph?: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <Enter
      style={{
        alignItems: 'center',
        paddingVertical: 28,
        paddingHorizontal: 20,
        gap: 8,
        borderRadius: radius.lg,
        borderWidth: 1.5,
        borderStyle: 'dashed',
        borderColor: '#CFD6CB',
      }}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 26,
          backgroundColor: greenSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        }}
      >
        <Text style={{ fontSize: 22, color: green }}>{glyph}</Text>
      </View>
      <Text style={[s.heading, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[s.muted, { textAlign: 'center' }]}>{detail}</Text>
      {action && (
        <View style={{ marginTop: 8 }}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      )}
    </Enter>
  );
}

/** Small status badge. */
export function Pill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'good' | 'warn';
}) {
  const c = {
    neutral: { bg: '#ECEFE8', fg: muted },
    good: { bg: greenSoft, fg: green },
    warn: { bg: amberSoft, fg: amber },
  }[tone];
  return (
    <View
      style={{
        backgroundColor: c.bg,
        borderRadius: radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
      }}
    >
      <Text style={{ color: c.fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

/** Segmented control with a sliding thumb. One choice, always visible, never a hidden mode. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const pos = useToggle(index === 1, 200);
  const segment = width ? (width - 8) / options.length : 0;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        padding: 4,
        borderRadius: radius.sm + 4,
        backgroundColor: '#E8EBE3',
      }}
    >
      {!!segment && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 4,
            bottom: 4,
            left: 4,
            width: segment,
            borderRadius: radius.sm,
            backgroundColor: surface,
            shadowColor: '#000',
            shadowOpacity: 0.08,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 1 },
            elevation: 2,
            transform: [
              {
                translateX:
                  options.length === 2
                    ? pos.interpolate({ inputRange: [0, 1], outputRange: [0, segment] })
                    : index * segment,
              },
            ],
          }}
        />
      )}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: selected ? '800' : '600',
                color: selected ? ink : muted,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Selectable chip for categories. */
export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Tap
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minHeight: 40,
        paddingHorizontal: 14,
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? green : line,
        backgroundColor: selected ? green : surface,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: '700', color: selected ? 'white' : ink }}>
        {selected ? '✓ ' : ''}
        {label}
      </Text>
    </Tap>
  );
}

/** Number that bumps whenever it changes, so an update is noticed without a dialog. */
export function Bump({ value, style }: { value: string | number; style?: object }) {
  const scale = useBump(value);
  return <Animated.Text style={[style, { transform: [{ scale }] }]}>{value}</Animated.Text>;
}

export function ProductRow({
  product,
  action,
  onPress,
  inCart = 0,
}: {
  product: Product;
  action: string;
  onPress: () => void;
  inCart?: number;
}) {
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={
        action + ' ' + product.name + (inCart ? ', ' + inCart + ' di keranjang' : '')
      }
      onPress={onPress}
      scale={0.98}
      style={(pressed) => [
        s.card,
        s.row,
        { gap: 12, marginBottom: 8, backgroundColor: pressed ? '#F7F9F4' : surface },
      ]}
    >
      <View>
        <ProductPhoto product={product} />
        {inCart > 0 && (
          <View
            style={{
              position: 'absolute',
              top: -6,
              right: -6,
              minWidth: 22,
              height: 22,
              borderRadius: 11,
              paddingHorizontal: 5,
              backgroundColor: accent,
              borderWidth: 2,
              borderColor: surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Bump value={inCart} style={{ fontSize: 11, fontWeight: '800', color: ink }} />
          </View>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.body, { fontWeight: '700' }]} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={[s.muted, { fontSize: 13 }]}>{product.category}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', maxWidth: '40%', gap: 2 }}>
        <Text style={[s.label, s.money, { fontSize: 15 }]}>{rupiah(product.price)}</Text>
        <Text style={{ fontSize: 13, fontWeight: '600', color: green }}>{action} ›</Text>
      </View>
    </Tap>
  );
}
