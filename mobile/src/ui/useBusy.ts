import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Runs one async action at a time. While it runs, `busy` is true and further calls are ignored;
 * a thrown error is shown in an alert titled `failTitle`. `onBusyChange` mirrors `busy` to a parent.
 */
export function useBusy(failTitle: string, onBusyChange?: (busy: boolean) => void) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const update = useCallback(
    (value: boolean) => {
      lock.current = value;
      setBusy(value);
      onBusyChange?.(value);
    },
    [onBusyChange],
  );
  const run = useCallback(
    async (action: () => Promise<void>) => {
      if (lock.current) return;
      update(true);
      try {
        await action();
      } catch (e) {
        Alert.alert(failTitle, e instanceof Error ? e.message : 'Coba lagi.');
      } finally {
        update(false);
      }
    },
    [failTitle, update],
  );
  /** True while an action runs; readable synchronously, unlike `busy`. */
  const running = useCallback(() => lock.current, []);
  return { busy, run, running };
}
