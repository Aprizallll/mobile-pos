# Toko Deri

A single-phone POS for a small Indonesian shop. A cashier can scan a package to check the shop’s selling price, add it to a basket, and record a cash sale or a customer debt. The catalog, open basket, receipts, and repayments live in SQLite on the phone.

## Try it on Android

Use Node.js 24 LTS, npm, an Android phone with an Expo Go version compatible with SDK 58, and a Mac and phone on the same Wi-Fi network. From this project folder, run

```sh
cd mobile
npm install
npx expo install --check
npm start
```

1. Open Expo Go and scan the **development QR code** printed by Expo. This opens Toko Deri.
2. Inside Toko Deri, tap **Kasir → Pindai produk** and allow camera access. Scan a package or the [sample retail barcode](docs/fixtures/ean13-5901234123457.png) displayed on another screen.
3. On first scan, enter the name and the shop’s selling price. Tap **Simpan produk**. The price appears and the basket stays empty.
4. Scan the same package again to retrieve the price. Tap **Tambah ke keranjang** when the customer wants to buy it. Open **Keranjang**, choose **Tunai** or **Catat utang**, and save the sale.

The catalog starts empty. For loose eggs or another unpackaged item, use **Produk → Tambah produk** and leave the barcode empty. If the camera is unavailable, switch the scanner to **Ketik nomor**; it accepts the printed digits or a keyboard-mode scanner followed by Enter.

If Expo reports a dependency version mismatch after installation, run `npx expo install --fix`, then repeat the check. For a standalone Android app that launches without the development computer, see [Android installation](docs/android.md).

## Shop operations

| Task | Where to go |
| --- | --- |
| Add or replace a product photo | Scan a registered product in **Kasir**, then tap **Tambah foto** (or **Edit produk**). Under **Foto produk**, take a picture or choose a JPG/PNG file up to 3 MB. Tap **Simpan produk**. The photo appears in the catalog, price lookup, and basket. **Hapus foto** removes it when you save. |
| Update a price | **Produk → Edit** or **Produk → Pindai**. The new price applies to open baskets. Completed receipts keep the original name and price. |
| Change quantity | In **Keranjang**, use **+** or **−**. At quantity 1 the **−** becomes **×** and removes the product; tap **Batalkan** on the notice to undo. |
| Review a sale | Tap a sale in **Penjualan** to see line items, quantities, payment method, and total. |
| Record a repayment | **Utang → Belum lunas**, tap the sale, then **Tandai lunas**. Confirm full payment. The receipt moves to **Lunas**. |
| See sales analytics | **Laporan** shows today's sales against yesterday at the same hour, an hourly chart (today's columns, yesterday as grey ticks), a 7-day / 30-day / all-time trend, the cash-vs-debt split, and the top products. Tap a column to read its values; **Tampilkan sebagai tabel** lists every day. Debt sales count on the day they were made. |
| Back up | **Produk → Cadangan → Ekspor cadangan**. Choose a private destination outside the phone, such as your Mac. |
| Restore | On a fresh installation, open **Produk → Cadangan → Pulihkan dari file** and choose the exported JSON. Data includes the open basket, receipts, and debt status. |

The pilot assumes one phone shared across shifts. Each installation has its own database. Expo Go and the standalone app also have separate data. Use backup and restore when moving the shop into its standalone installation. The JSON backup includes product images, customer names, and amounts. Older backups restore with empty photo fields.

## Workspace

| Path | Contents |
| --- | --- |
| `mobile/App.tsx` | Application startup and navigation |
| `mobile/src/screens/` | Camera, catalog, basket, receipts, debts, and backup screens |
| `mobile/src/data/` | SQLite schema, store operations, and backup format |
| `mobile/src/ui/` | Shared controls, typography, and colors |
| `mobile/tests/` | Automated tests against a real SQLite engine |
| `docs/` | [Product requirements](docs/PRD-Toko-Harian.md), [Android setup](docs/android.md), [device checks](docs/device-check.md), and [original discovery notes](docs/problem-discovery-customer-paint-point.md) |
| `prototype/` | Earlier browser prototype with its own demo data |

## Development checks

From `mobile/`, run

```sh
npm test
npm run typecheck
npx expo export --platform android
```

The SQLite tests use Node’s built-in SQLite driver and can run before installing npm dependencies. They also check that the Laporan report matches a frozen copy of its original implementation (`tests/report-reference.ts`) on random shops in several time zones. `npm run bench` times the queries that grow with the sales history, on a generated year of sales (set `DAYS` and `PER_DAY` to change the size). The type check and bundle export require the mobile dependencies. Test the camera on the physical checkout phone using the [device checklist](docs/device-check.md).

Technical references: [Expo SDK](https://docs.expo.dev/versions/v58.0.0/), [Expo Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/), [Expo SQLite](https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/).
