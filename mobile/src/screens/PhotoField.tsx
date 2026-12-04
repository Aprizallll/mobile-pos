import { useRef, useState } from 'react';
import { Alert, Linking, Modal, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Product } from '../data/shop';
import { maxPhotoBytes, photoData } from '../data/photos';
import { ProductPhoto } from '../ui/ProductPhoto';
import { Button, s } from '../ui/kit';

export function PhotoField({
  product,
  name,
  value,
  change,
  busy,
  setBusy,
}: {
  product?: Product;
  name: string;
  value?: string | null;
  change: (value: string | null) => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [camera, setCamera] = useState(false);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState<string>();
  const lock = useRef(false);
  const ref = useRef<CameraView>(null);
  const hasPhoto = value === undefined ? !!product?.photoRevision : !!value;

  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      Alert.alert('Foto belum ditambahkan', e instanceof Error ? e.message : 'Coba lagi.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function choose() {
    const result = await getDocumentAsync({
      type: ['image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const file = new File(result.assets[0].uri);
    if (file.size > maxPhotoBytes) throw Error('Pilih foto JPG atau PNG hingga 3 MB.');
    change(photoData(await file.base64()));
  }
  async function openCamera() {
    const allowed = permission?.granted ? permission : await requestPermission();
    if (!allowed.granted) {
      Alert.alert('Akses kamera diperlukan', 'Izinkan kamera atau pilih foto dari perangkat.', [
        { text: 'Tutup' },
        ...(!allowed.canAskAgain
          ? [{ text: 'Buka pengaturan', onPress: () => void Linking.openSettings() }]
          : []),
      ]);
      return;
    }
    setReady(false);
    setSize(undefined);
    setCamera(true);
  }
  async function cameraReady() {
    if (!size) {
      const sizes = await ref.current?.getAvailablePictureSizesAsync().catch(() => []);
      // Prefer a small native capture size where the camera offers pixel dimensions.
      const options = (sizes ?? [])
        .filter((v) => /^\d+x\d+$/.test(v))
        .map((label) => ({ label, edge: Math.max(...label.split('x').map(Number)) }))
        .filter((item) => item.edge >= 480 && item.edge <= 1280)
        .sort((a, b) => b.edge - a.edge);
      if (options.length) setSize(options[0].label);
    }
    setReady(true);
  }
  async function capture() {
    const result = await ref.current?.takePictureAsync({
      quality: 0.36,
      imageType: 'jpg',
      base64: true,
      shutterSound: false,
    });
    if (!result?.base64) throw Error('Kamera belum siap. Coba lagi.');
    change(photoData(result.base64));
    setCamera(false);
  }
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>Foto produk</Text>
      <View style={[s.row, { alignItems: 'flex-start', gap: 16 }]}>
        <ProductPhoto size={78} product={product} name={name} draft={value} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={s.chips}>
            <Button
              secondary
              label="Ambil foto"
              disabled={busy}
              onPress={() => void run(openCamera)}
            />
            <Button secondary label="Pilih file" disabled={busy} onPress={() => void run(choose)} />
          </View>
          {hasPhoto ? (
            <Button
              variant="danger"
              label="Hapus foto"
              disabled={busy}
              onPress={() => change(null)}
            />
          ) : (
            <Text style={[s.muted, { fontSize: 13 }]}>Opsional · JPG atau PNG hingga 3 MB</Text>
          )}
        </View>
      </View>
      <Modal
        visible={camera}
        animationType="slide"
        onRequestClose={() => {
          if (!lock.current) setCamera(false);
        }}
      >
        {camera && (
          <SafeAreaView style={[s.page, { padding: 20, gap: 14 }]}>
            <View>
              <Text style={s.eyebrow}>Foto produk</Text>
              <Text style={s.title}>Foto kemasan</Text>
            </View>
            <CameraView
              ref={ref}
              facing="back"
              style={{ flex: 1, borderRadius: 20, overflow: 'hidden' }}
              pictureSize={size}
              onCameraReady={() => void cameraReady()}
              onMountError={() => {
                setCamera(false);
                Alert.alert('Kamera tidak tersedia', 'Pilih file atau buka kamera kembali.');
              }}
            />
            <Button
              large
              label={ready ? 'Ambil foto kemasan' : 'Menyiapkan kamera…'}
              busyLabel={busy ? 'Menyimpan foto…' : undefined}
              disabled={!ready}
              onPress={() => void run(capture)}
            />
            <Button label="Batal" secondary disabled={busy} onPress={() => setCamera(false)} />
          </SafeAreaView>
        )}
      </Modal>
    </View>
  );
}
