import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, Linking, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, Field, Page, Segmented, accent, danger, radius, s } from '../ui/kit';
import { reduceMotion } from '../ui/motion';

/** Viewfinder with corner brackets and a sweeping line: shows the camera is actively looking. */
function Viewfinder({ found }: { found: boolean }) {
  const sweep = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion()) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(sweep, { toValue: 0, duration: 1100, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [sweep]);
  useEffect(() => {
    if (!found) return;
    flash.setValue(1);
    if (!reduceMotion())
      Animated.timing(flash, { toValue: 0.35, duration: 180, useNativeDriver: true }).start();
  }, [found, flash]);
  const color = found ? '#7CE0A8' : accent;
  const corner = { position: 'absolute' as const, width: 28, height: 28, borderColor: color };
  return (
    <View pointerEvents="none" style={{ width: '86%', height: 130 }}>
      <View
        style={[
          corner,
          { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
        ]}
      />
      <View
        style={[
          corner,
          { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
        ]}
      />
      <View
        style={[
          corner,
          {
            bottom: 0,
            left: 0,
            borderBottomWidth: 4,
            borderLeftWidth: 4,
            borderBottomLeftRadius: 14,
          },
        ]}
      />
      <View
        style={[
          corner,
          {
            bottom: 0,
            right: 0,
            borderBottomWidth: 4,
            borderRightWidth: 4,
            borderBottomRightRadius: 14,
          },
        ]}
      />
      {found ? (
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: 14,
            backgroundColor: '#7CE0A8',
            opacity: flash,
          }}
        />
      ) : (
        <Animated.View
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            top: 10,
            height: 2,
            borderRadius: 1,
            backgroundColor: accent,
            shadowColor: accent,
            shadowOpacity: 0.9,
            shadowRadius: 6,
            transform: [
              { translateY: sweep.interpolate({ inputRange: [0, 1], outputRange: [0, 108] }) },
            ],
          }}
        />
      )}
    </View>
  );
}

export function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [manual, setManual] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const [found, setFound] = useState(false);
  const locked = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
      if (state === 'active') {
        void getPermission().catch(() => setError('Gagal memeriksa izin kamera.'));
      }
    });
    return () => sub.remove();
  }, [getPermission]);
  function submit(raw: string) {
    if (locked.current || !raw.trim()) return;
    if (raw.trim().length > 64) {
      setError('Barcode maksimal 64 karakter.');
      return;
    }
    locked.current = true;
    const lookup = () => {
      try {
        onCode(raw.trim());
      } catch {
        locked.current = false;
        setFound(false);
        setError('Gagal mencari barcode. Coba lagi.');
      }
    };
    // A camera read gets a brief success flash before moving on, so the cashier knows it registered.
    if (manual || reduceMotion()) lookup();
    else {
      setFound(true);
      timer.current = setTimeout(lookup, 200);
    }
  }
  return (
    <Page>
      <View>
        <Text style={s.eyebrow}>Cek harga</Text>
        <Text style={s.title}>Pindai barcode</Text>
      </View>
      <Segmented
        label="Cara memasukkan barcode"
        value={manual ? 'type' : 'camera'}
        onChange={(v) => {
          setError('');
          setManual(v === 'type');
        }}
        options={[
          { value: 'camera', label: 'Kamera' },
          { value: 'type', label: 'Ketik nomor' },
        ]}
      />
      {manual ? (
        <View style={s.card}>
          <Field
            label="Nomor barcode"
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            value={input}
            onChangeText={setInput}
            maxLength={64}
            onSubmitEditing={() => submit(input)}
          />
          <Button
            large
            label="Cari produk"
            disabled={!input.trim()}
            onPress={() => submit(input)}
          />
          <Text style={[s.muted, { fontSize: 13 }]}>
            Pemindai keyboard juga bisa dipakai: arahkan, lalu tekan Enter.
          </Text>
        </View>
      ) : (
        <>
          <View
            style={{
              height: 320,
              backgroundColor: '#10261F',
              borderRadius: radius.lg,
              overflow: 'hidden',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 15,
            }}
          >
            {permission?.granted && active && !error ? (
              <>
                <CameraView
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'itf14'],
                  }}
                  onBarcodeScanned={({ data }) => submit(data)}
                  onMountError={() => setError('Kamera tidak dapat dibuka.')}
                />
                <Viewfinder found={found} />
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    bottom: 14,
                    backgroundColor: 'rgba(16,38,31,0.75)',
                    borderRadius: radius.pill,
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                  }}
                >
                  <Text
                    style={{ color: found ? '#7CE0A8' : 'white', fontSize: 13, fontWeight: '700' }}
                  >
                    {found ? '✓ Barcode terbaca' : 'Mencari barcode…'}
                  </Text>
                </View>
              </>
            ) : (
              <View style={{ alignItems: 'center', gap: 8, paddingHorizontal: 12 }}>
                <Text style={{ fontSize: 30, color: error ? '#F2A29A' : accent }}>
                  {error ? '!' : '◎'}
                </Text>
                <Text style={{ color: 'white', textAlign: 'center', fontSize: 15, lineHeight: 21 }}>
                  {error || 'Izinkan akses kamera untuk membaca barcode pada kemasan.'}
                </Text>
                {!!error && (
                  <Text style={{ color: '#B9CCC3', textAlign: 'center', fontSize: 13 }}>
                    Gunakan “Ketik nomor” di atas sebagai cadangan.
                  </Text>
                )}
              </View>
            )}
          </View>
          <Text style={[s.muted, { textAlign: 'center' }]}>
            Arahkan kamera ke garis barcode sampai bingkai berubah hijau.
          </Text>
          {permission && !permission.granted && (
            <Button
              large
              label={permission.canAskAgain ? 'Izinkan kamera' : 'Buka pengaturan kamera'}
              onPress={() => {
                const task = permission.canAskAgain ? requestPermission() : Linking.openSettings();
                void task.catch(() => setError('Gagal membuka izin kamera.'));
              }}
            />
          )}
        </>
      )}
      {manual && !!error && (
        <Text accessibilityRole="alert" style={[s.body, { color: danger }]}>
          {error}
        </Text>
      )}
    </Page>
  );
}
