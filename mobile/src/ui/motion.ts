import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';

// Motion tokens. Direct-manipulation feedback stays under 200 ms and never blocks input.
export const duration = { instant: 90, quick: 160, base: 220, slow: 320 };
export const ease = {
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
};
export const spring = { press: { speed: 40, bounciness: 0 }, settle: { speed: 18, bounciness: 7 } };

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

let reduced = false;
void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
  reduced = value;
});
AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
  reduced = value;
});
/** True when the person asked the system to reduce motion. Motion then collapses to plain state changes. */
export const reduceMotion = () => reduced;

/** Animate the next layout change (rows appearing, fields revealing) unless motion is reduced. */
export function animateLayout(ms = duration.base) {
  if (reduced) return;
  LayoutAnimation.configureNext(LayoutAnimation.create(ms, 'easeInEaseOut', 'opacity'));
}

/** 0 → 1 once on mount: used for entrance fades and slides. */
export function useEntrance(delay = 0) {
  const value = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) return;
    Animated.timing(value, {
      toValue: 1,
      duration: duration.slow,
      delay,
      easing: ease.out,
      useNativeDriver: true,
    }).start();
  }, [value, delay]);
  return value;
}

/** 0 → 1 → 0 on a loop, `halfMs` each way: the scanning line that shows the camera is looking. */
export function useSweep(halfMs: number) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, { toValue: 1, duration: halfMs, useNativeDriver: true }),
        Animated.timing(value, { toValue: 0, duration: halfMs, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [value, halfMs]);
  return value;
}

/** A short scale "bump" each time `trigger` changes; brings attention to an updated value. */
export function useBump(trigger: unknown) {
  const value = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return;
    value.setValue(1.18);
    Animated.spring(value, { toValue: 1, ...spring.settle, useNativeDriver: true }).start();
  }, [trigger, value]);
  return value;
}

/** Animates between 0 and 1 following a boolean. */
export function useToggle(on: boolean, ms = duration.base) {
  const value = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      value.setValue(on ? 1 : 0);
      return;
    }
    Animated.timing(value, {
      toValue: on ? 1 : 0,
      duration: ms,
      easing: ease.out,
      useNativeDriver: false,
    }).start();
  }, [on, value, ms]);
  return value;
}

/** Keeps a value mounted for an exit animation after it becomes null. */
export function usePresence<T>(current: T | null, exitMs = duration.base) {
  const [shown, setShown] = useState(current);
  const visible = useRef(new Animated.Value(current ? 1 : 0)).current;
  useEffect(() => {
    if (current) {
      setShown(current);
      if (reduced) visible.setValue(1);
      else
        Animated.spring(visible, { toValue: 1, ...spring.settle, useNativeDriver: true }).start();
      return;
    }
    if (reduced) {
      visible.setValue(0);
      setShown(null);
      return;
    }
    Animated.timing(visible, {
      toValue: 0,
      duration: exitMs,
      easing: ease.out,
      useNativeDriver: true,
    }).start(({ finished }) => finished && setShown(null));
  }, [current, visible, exitMs]);
  return [shown, visible] as const;
}
