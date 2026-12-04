import { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportBackup, restoreBackup } from '../data/backup';
import type { Database } from '../data/shop';
import { Button, Enter, Page, Pill, s } from '../ui/kit';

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
    const file = new File(Paths.cache, 'toko-deri-' + Date.now() + '.json');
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
      <View>
        <Text style={s.eyebrow}>Keamanan data</Text>
        <Text style={s.title}>Cadangan toko</Text>
      </View>
      <Enter style={s.card}>
        <Text style={s.heading}>Ekspor cadangan</Text>
        <Text style={s.muted}>
          Simpan salinan katalog, keranjang, penjualan, dan utang pelanggan ke tempat pribadi di
          luar HP ini.
        </Text>
        <Button
          large
          label="Ekspor cadangan"
          busyLabel={busy ? 'Menyiapkan file…' : undefined}
          onPress={() => void run(backup)}
        />
      </Enter>
      <Enter delay={70} style={s.card}>
        <View style={s.between}>
          <Text style={s.heading}>Pulihkan dari file</Text>
          {!empty && <Pill label="Hanya untuk HP baru" tone="warn" />}
        </View>
        <Text style={s.muted}>
          {empty
            ? 'Pilih file cadangan JSON untuk memuat katalog, transaksi, dan keranjang.'
            : 'Pemulihan hanya bisa dilakukan di instalasi dengan katalog dan riwayat kosong, agar data yang ada tidak tertimpa.'}{' '}
          File memuat nama pelanggan dan jumlah utang.
        </Text>
        <Button
          secondary
          disabled={busy || !empty}
          label="Pulihkan dari file"
          onPress={() => void run(restore)}
        />
      </Enter>
    </Page>
  );
}
