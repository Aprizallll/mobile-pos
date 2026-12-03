import { useRef, useState } from 'react';
import { Alert, Text } from 'react-native';
import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportBackup, restoreBackup } from '../data/backup';
import type { Database } from '../data/shop';
import { Button, Page, s } from '../ui/kit';

export function Backups({
  db,
  empty,
  onRestore,
}: {
  db: Database;
  empty: boolean;
  onRestore: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      Alert.alert('Cadangan gagal', e instanceof Error ? e.message : 'Coba lagi.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function backup() {
    if (!(await Sharing.isAvailableAsync())) throw Error('Menu berbagi tidak tersedia.');
    const file = new File(Paths.cache, 'toko-harian-' + Date.now() + '.json');
    // The receiving app may read the temporary file after the share sheet closes.
    file.create();
    file.write(exportBackup(db));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Simpan cadangan toko',
    });
  }
  async function restore() {
    const result = await Picker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (result.canceled) return;
    const file = new File(result.assets[0].uri);
    restoreBackup(db, await file.text());
    onRestore();
    Alert.alert('Cadangan dipulihkan', 'Katalog, transaksi, dan keranjang telah dimuat.');
  }
  return (
    <Page>
      <Text style={s.title}>Cadangan toko</Text>
      <Text style={s.body}>
        Simpan salinan katalog, keranjang, penjualan, dan utang pelanggan ke tempat pribadi di luar
        HP ini.
      </Text>
      <Button disabled={busy} label="Ekspor cadangan" onPress={() => void run(backup)} />
      <Text style={s.muted}>
        Pulihkan file cadangan ke instalasi dengan katalog dan riwayat kosong. File memuat nama
        pelanggan dan jumlah utang.
      </Text>
      <Button
        secondary
        disabled={busy || !empty}
        label="Pulihkan dari file"
        onPress={() => void run(restore)}
      />
    </Page>
  );
}
