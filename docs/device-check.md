# First checkout on a real phone

Open this guide on the Mac and scan the image below from Toko Harian. Use a fresh test installation and fictional customer names. The EAN-13 value is **5901234123457**.

![Sample EAN-13 barcode 5901234123457](fixtures/ean13-5901234123457.png)

| Check | Action | Expected result |
| --- | --- | --- |
| First scan | In **Kasir**, scan the image. Register “Produk uji” at Rp3.500. | The printed number is prefilled. Saving opens the price and leaves the basket empty. |
| Known barcode | Scan it again and hold the phone still. | One price screen appears. Tapping **Tambah ke keranjang** adds exactly one unit. |
| Add a photo after scanning | Scan an existing item, tap **Tambahkan foto produk → Ambil foto**, photograph its packaging, and save. | The photo matches in the price screen, catalog and basket, including after restart. |
| Replace or remove a photo | Open **Produk → Edit**, choose a JPG or PNG under 3 MB, then save. Repeat with **Hapus foto**. Also try canceling before save. | Saving updates the icon. Canceling preserves the saved image. Clearing it restores the initials. |
| Real packaging | Repeat with several products from the shop, including small, curved, or glossy packaging. | The number matches the packaging and repeated scans return the intended price. Record phone model, lighting, and any product that fails. |
| No barcode | Create “Telur” at Rp2.500 with an empty barcode. Search by name and add it. | The basket contains two products totaling Rp6.000. |
| Recovery | Close and reopen the app before paying. | Both items and quantities remain in the basket. |
| Cash sale | Choose **Tunai** and save. Edit the test product price afterward. | One receipt appears, the cart empties, and the receipt still totals Rp6.000. |
| Debt | Sell one item using **Catat utang**. Try saving with no name, then enter “Bu Uji”. | The first attempt keeps the basket. The second creates one unpaid sale. |
| Repayment | Open that debt, cancel the repayment prompt, then repeat and confirm. | Cancel leaves it unpaid. Confirmation moves it to **Lunas** and preserves the sale count. |
| Camera denied | Deny permission, use **Ketik barcode**, then reopen camera settings and allow access. | Typed digits find the product. Returning from settings enables the camera. |
| Offline use | In the standalone APK, enable airplane mode, reopen the app, and scan a registered product. | The shop price appears and a cash sale saves locally. |
| Device transfer | Export a backup to the Mac, then restore it on a second empty installation. | Product prices, receipts, repayment status, and open basket match. An occupied installation prevents a restore. |

## Verification performed during development

The automated suite covers registration, duplicate barcode rejection, quantity editing, receipt price snapshots, transaction rollback, persistence after reopening a database file, debt settlement, and backup integrity. A separate screen-flow check exercised the actual React screens with simulated camera events and manual input. Optical scanning, device permission prompts, native file sharing, and standalone installation still need a physical-device check.
