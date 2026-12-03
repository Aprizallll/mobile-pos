import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, Field, Page, accent, s } from '../ui/kit';

export function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [manual, setManual] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const locked = useRef(false);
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
    try {
      onCode(raw.trim());
    } catch {
      locked.current = false;
      setError('Gagal mencari barcode. Coba lagi.');
    }
  }
  return (
    <Page>
      <Text style={s.title}>Pindai barcode</Text>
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
          <Button label="Gunakan barcode" disabled={!input.trim()} onPress={() => submit(input)} />
          <Button
            secondary
            label="Gunakan kamera"
            onPress={() => {
              setError('');
              setManual(false);
            }}
          />
        </View>
      ) : (
        <>
          <View
            style={{
              height: 305,
              backgroundColor: '#19382F',
              borderRadius: 20,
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
                <View
                  pointerEvents="none"
                  style={{
                    width: '88%',
                    height: 125,
                    borderWidth: 2,
                    borderColor: accent,
                    borderRadius: 12,
                  }}
                />
              </>
            ) : (
              <Text style={{ color: 'white', textAlign: 'center' }}>
                {error || 'Izinkan akses kamera untuk membaca barcode pada kemasan.'}
              </Text>
            )}
          </View>
          <Text style={s.muted}>
            Arahkan kamera ke garis barcode pada kemasan sampai nomor terbaca.
          </Text>
          {permission && !permission.granted && (
            <Button
              label={permission.canAskAgain ? 'Izinkan kamera' : 'Buka pengaturan kamera'}
              onPress={() => {
                const task = permission.canAskAgain ? requestPermission() : Linking.openSettings();
                void task.catch(() => setError('Gagal membuka izin kamera.'));
              }}
            />
          )}
          <Button
            secondary
            label="Ketik barcode"
            onPress={() => {
              setManual(true);
              setError('');
            }}
          />
        </>
      )}
      {manual && !!error && (
        <Text accessibilityRole="alert" style={s.body}>
          {error}
        </Text>
      )}
    </Page>
  );
}
