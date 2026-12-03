// A photo travels with its product, including in offline backups.
export const maxPhotoBytes = 3 * 1024 * 1024;

export function photoData(base64: string) {
  const mime = base64.startsWith('/9j/')
    ? 'image/jpeg'
    : base64.startsWith('iVBORw0KGgo')
      ? 'image/png'
      : null;
  if (!mime) throw Error('Pilih foto JPG atau PNG.');
  if (base64.length > Math.ceil(maxPhotoBytes / 3) * 4)
    throw Error('Foto terlalu besar. Pilih foto hingga 3 MB.');
  if (base64.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64))
    throw Error('Foto tidak dapat dibaca.');
  return 'data:' + mime + ';base64,' + base64;
}
export function checkPhoto(uri: string) {
  const data = uri.slice(uri.indexOf(',') + 1);
  if (photoData(data) !== uri) throw Error('Format foto tidak sesuai.');
}
