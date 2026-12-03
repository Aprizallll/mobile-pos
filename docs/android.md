# Android installation

## Development on the shop phone

1. Install the mobile dependencies and start Expo using the [project README](../README.md).
2. Open the project QR from Expo Go. If the phone cannot connect, check that both devices use the same Wi-Fi and allow local network access on the Mac. Networks with client isolation can block a LAN connection.
3. If Expo Go reports an incompatible SDK, use an Android Expo Go build for SDK 58 from [expo.dev/go](https://expo.dev/go), or use the standalone build below.
4. Allow camera access when prompted in **Kasir → Pindai produk**. If permission was previously denied permanently, tap **Buka pengaturan kamera** to enable it in Android settings. **Ketik barcode** remains available.

## Standalone APK for a shop trial

The included `mobile/eas.json` defines a preview build that packages the JavaScript and native camera and SQLite modules together. This route uses an Expo account and uploads the project to Expo’s build service. Run these commands in `mobile/` with internet access after a successful dependency install.

```sh
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform android --profile preview
```

When linking the project, choose the Expo account that will own the app. On the first build, EAS may offer to generate Android signing credentials. Keep the project and signing credentials under the same account for future updates.

Open the finished APK link on the phone and follow Android’s installation prompt. Open **Toko Harian** from the launcher. If you already entered products in Expo Go, export a JSON backup from that copy first and restore it to the empty standalone app. Turn on airplane mode and repeat a scan and cash sale to check offline operation.

For local native development with Android Studio and an Android SDK already configured, connect an Android device with USB debugging and run `npm run android -- --device` inside `mobile/`.

[Expo APK build guide](https://docs.expo.dev/build-reference/apk/)
