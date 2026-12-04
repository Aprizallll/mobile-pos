import { Animated, Pressable, Text, View } from 'react-native';
import { s } from './kit';
import { usePresence } from './motion';
import { accent, ink } from './tokens';

export type Notice = { text: string; undo?: () => void };

/**
 * Modeless feedback. Slides in from the top, never blocks input, and carries an Undo
 * when the action is reversible — so we never need an "Are you sure?" for routine changes.
 */
export function Toast({ notice, dismiss }: { notice: Notice | null; dismiss: () => void }) {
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
