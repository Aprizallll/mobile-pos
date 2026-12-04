# Product Requirement Document — Toko Deri Mobile POS

| Item | Detail |
| --- | --- |
| Feature | Price lookup, product catalog, checkout and customer debts for one Indonesian warung |
| Project owner | Aprizal |
| Product, engineering and design leads | Separate leads have not been assigned |
| Status | v1.0 · Android pilot specification · physical-device and shop acceptance pending |
| Language | English specification with the Bahasa Indonesia labels shown to the cashier |

## 1. Revision History

| Version | Date (Asia/Jakarta) | Author | Changes |
| --- | --- | --- | --- |
| v1.0 | 2026-12-03 | Clara, prepared for Aprizal | First PRD reconciled with shop discovery, the mobile implementation, design references and QA checks. |

## 2. Overview

| Item | Description |
| --- | --- |
| Purpose | When a customer asks for a price, the person at the counter can look up the owner's selling price, answer immediately and leave the basket untouched. If the customer buys, the cashier can use the same product to record the sale. |
| Users | The owner sets selling prices and usually serves during the day. Her husband covers early mornings and nights and has an Android phone at the shop. He is the first operator to try price lookup. Who will maintain prices and enter daytime sales is still open. |
| Scope | One shop, one installation and one open basket. The app starts with an empty catalog. Staff enter their own prices. |

### Scope Table

| In Scope | Out of Scope for this pilot |
| --- | --- |
| Android portrait app, package barcode scanning, typed codes and name search for loose goods | Production tablet landscape layout, acceptance on iOS and multi-device synchronization |
| Local catalog, optional product photos, selling prices and categories | External barcode or price database, supplier costs, stock counts and restocking |
| Cash or named debt sale, itemized receipt and full debt settlement | Payment processing, change calculation, printed receipts, partial repayments and refunds |
| Manual JSON backup and restore to an empty installation | Cloud accounts, role permissions, automated backups and merging two shops |
| Five tablet landscape designs for review | Tablet implementation and hardware acceptance |

## 3. Problem Statement

| Problem | Impact |
| --- | --- |
| The owner tells her husband when prices change. He sometimes forgets the price of a rarely purchased product. Aprizal has observed the two quoting different amounts for the same product (CP-002, E-002–E-006). | When the owner is unavailable, he may estimate from a similar item. The immediate problem is quoting the intended price while a customer waits. Frequency and financial impact have not been measured. |
| The owner sometimes records an end-of-day cash count. She records debts in a notebook and marks them paid when customers repay (E-007–E-008). | A digital sale and its repayment must be distinguishable. Whether recording every sale fits her routine is a pilot question. Discovery records no confirmed lost debt or cash shortfall. |

## 4. Objectives and Key Results

| Objective | Key Result (Target) |
| --- | --- |
| Give the husband a reliable price reference during his shift. | During observed forgotten-price events, he retrieves the owner's current price without calling or guessing. Record the baseline before setting a numeric improvement target. |
| Let staff quote a price without accidentally making a sale. | Every scripted lookup-only case leaves basket quantities and receipt count unchanged, including first-time registration. |
| Produce a trustworthy record of what the customer bought and owes. | All cash, debt, price-change and settlement fixtures match the expected amounts and receipt counts. |
| Keep the shop's records usable across a lost connection or a phone change. | On physical Android, complete an offline lookup and sale, then restore an exported shop to an empty installation and reconcile its records. |

## 5. User Stories and Acceptance Criteria

P0 covers the pilot's core price and transaction flows and recovery of shop records. P1 covers product recognition. Priorities describe pilot importance.

| ID | Priority | User Story | Acceptance Criteria |
| --- | --- | --- | --- |
| US-001 | P0 | As the cashier, I want to answer “berapa harganya?” even if the customer buys nothing. | Given a registered package, when I scan it in **Kasir** or enter its printed code, then I see its name and selling price. Holding the barcode in view opens one result. Leaving the result keeps the basket and sales history unchanged. |
| US-002 | P0 | As the person maintaining the catalog, I want to register a new package or loose item at the owner's price. | Given an unknown scan, when the editor opens, then the barcode is prefilled. Saving a valid name and price in **Kasir** opens the price result. Given loose eggs, when I save **Telur** in **Produk** with an empty barcode, then I can find it by name in **Kasir**. |
| US-003 | P1 | As the cashier, I want a photo on a scanned product so I can recognize the packaging later. | Given a registered product, when I take or choose a photo and save, then its image appears in lookup, catalog and basket after reopening. Replacing it changes the image. Canceling an edit preserves the saved photo. Saving **Hapus foto** restores the initials. |
| US-004 | P0 | As the cashier, I want to change quantities and resume an interrupted basket. | Given one Rp3.500 item and one Rp2.500 item, when I add both, then the total is Rp6.000. Adding another Rp2.500 unit makes Rp8.500. Closing and reopening preserves the quantities. Reducing a line to zero removes it. |
| US-005 | P0 | As the cashier, I want to record a cash sale once and see what I charged later. | Given a Rp6.000 basket, when I save **Tunai**, then one itemized Rp6.000 receipt opens and the basket clears. Repeated taps during save produce one sale. Changing the product price afterward leaves the receipt intact. |
| US-006 | P0 | As the cashier, I want to record who owes for a purchase and mark it paid when I receive the money. | Given **Catat utang**, when I submit a blank name, then the basket stays open. A valid name creates one unpaid receipt. Canceling **Tandai lunas** keeps it unpaid. Confirming full payment moves that receipt to **Lunas**, reduces the outstanding total and preserves the sale count. |
| US-007 | P0 | As the person maintaining the catalog, I want a price change to take effect at the counter. | Given a product already in the basket, when I scan it in **Produk**, change its price and save, then its lookup and open basket use the new price. Earlier receipts retain the name and price at sale time. |
| US-008 | P0 | As the person responsible for the phone, I want to recover the shop after replacing it. | Given a backup containing a photo, an open basket, a sale and a repayment, when I restore it on an empty installation, then those records match. An occupied installation prevents restore. An invalid file leaves no partial import. |

## 6. Functional Requirements

| Category | Requirements |
| --- | --- |
| Lookup | **FR-001** The app must look up a camera or manually entered barcode in the local catalog. **FR-002** A match must open the price in **Kasir** and the editor in **Produk**. An unknown code must open registration in either tab. |
| Catalog | **FR-003** Staff must be able to create and edit a name, category, selling price and optional unique barcode. **FR-004** Both tabs must support search by product name or stored barcode. Multiple products may have empty barcodes. |
| Photos | **FR-005** Staff must be able to take, choose, replace or remove one optional product photo. Saving must commit product details and the photo change together. |
| Basket | **FR-006** Only an explicit add action must increase the basket from price lookup. **FR-007** The basket must persist quantities locally and total the current selling price multiplied by quantity across its lines. |
| Checkout | **FR-008** Saving a nonempty cash or named debt sale must create the sale and item snapshots and clear the basket in one transaction. Failure must preserve the basket. |
| History | **FR-009** **Penjualan** must show completed sales newest first and open a numbered receipt with time, payment status, item names, quantities, unit prices and total. |
| Debt | **FR-010** **Utang** must show unpaid and paid debt receipts. **Total belum lunas** must sum all unpaid receipt totals regardless of the visible filter. **FR-011** Confirmed full repayment must timestamp the original debt once and preserve the original sale amount. |
| Feedback | **FR-012** Product save, checkout and settlement must show a busy state and guard against repeated submission. Confirmation must follow a successful write. Adding an item must briefly identify the product added. |
| Recovery | **FR-013** Staff must be able to export catalog, photos, basket, sales, sale lines and repayment status as a single JSON file. **FR-014** Restore must accept supported formats on an empty installation and roll back an invalid import. |

## 7. Error Handling

| ID | Type | Handling | UI/UX |
| --- | --- | --- | --- |
| ER-001 | Camera permission denied or camera fails to open | Allow typed barcode entry. Offer Android settings when the permission prompt can no longer be shown. | **Ketik barcode** remains available. |
| ER-002 | Invalid product, duplicate barcode or blank debt customer | Reject the write and retain the draft or basket. A duplicate identifies the product that already owns the code. | **Belum tersimpan** shows the reason. |
| ER-003 | Unsupported, oversized or unreadable photo | Reject the image and allow another selection. Previously saved product data stays intact. | The photo field reports the problem so the cashier can retry. |
| ER-004 | Invalid backup or occupied destination | Reject unsupported or inconsistent backup data. Disable restore when the installation has products or sales. | **Cadangan gagal** explains an import failure. The backup screen states the empty-installation condition. |

## 8. Edge Cases

| ID | Scenario | Expected Behavior | UI/UX |
| --- | --- | --- | --- |
| EC-001 | A 12-digit UPC-A arrives as a 13-digit code with a leading zero on another scan. | Both representations resolve to the same product. Registering the equivalent form a second time is rejected. | One product and price. |
| EC-002 | A customer asks about three products and buys none. | Each scan may return a price. Basket and sale count stay unchanged. | **Pindai produk lain** continues lookup. |
| EC-003 | A price changes after adding an item but before checkout. | The open basket uses the new price. A previously completed receipt keeps the old price. | The cashier can review the recalculated total in **Keranjang**. |
| EC-004 | Two unpaid purchases carry the same customer name. | Each receipt can be settled independently. Paying one reduces outstanding debt by its total only. | The transaction number distinguishes purchases. |
| EC-005 | An older backup has no photos. | A supported v1 backup restores the original shop records. Products show initials until a photo is saved. | Catalog remains usable after restore. |

## 9. UI & UX Requirements

| Component | Description | UX Flow | Related User Story IDs |
| --- | --- | --- | --- |
| Kasir and scanner | Start at **Kasir** with scan, search and basket access. Keep a named fallback for manual entry. | **Pindai produk → price → Tambah ke keranjang**. The cashier can also leave after reading the price. | US-001, US-004 |
| Product editor | Show selling price in rupiah, optional barcode and **Foto produk**. Use initials for products without an image. | From a known price, **Tambahkan foto produk** or **Edit produk dan foto** opens the editor. **Simpan produk** commits edits. | US-002, US-003, US-007 |
| Basket and receipt | Show units, price per item, line totals and sale total. Reveal the customer name field when **Catat utang** is selected. | **Keranjang → Tunai / Catat utang → save → Transaksi #**. An empty basket has no checkout action. | US-004, US-005, US-006 |
| Debt list | Show **Total belum lunas** and the **Belum lunas / Lunas** filters. Request confirmation of full payment. | **Lihat transaksi → Tandai lunas → Sudah dibayar**. **Batal** leaves the record untouched. | US-006 |
| Save feedback | Show a spinner and action label while saving, followed by a brief confirmation such as **Produk disimpan.** or **Penjualan tersimpan.** | Confirmation dismisses after approximately 2.6 seconds. Persistent results remain visible on the destination screen. | US-002–US-007 |
| Backup | Explain what is in the file and when restore is available. | **Produk → Cadangan → Ekspor cadangan / Pulihkan dari file**. | US-008 |
| Tablet design | Five 1024 × 768 landscape layouts explore the flow on a wider counter display. The current mobile app is configured for portrait. | Review in Figma. Tablet interaction and device acceptance remain open. | US-001–US-006 |

## 10. Field & Validation

| Field | Type | Default | Validation Rules | Behavior |
| --- | --- | --- | --- | --- |
| Nama produk | Text | Empty | 1–80 characters after trimming | Required for registration and editing. |
| Harga jual (Rp) | Integer | Empty | Rp1–Rp999.999.999 inclusive | Display whole rupiah, e.g. Rp3.500. |
| Barcode | Text | Scanned code or empty | Optional. Trim whitespace, preserve leading zeros, normalize 12 digits to a leading-zero 13-digit key. Maximum 64 characters and unique when present. | Empty codes allow products sold by name. |
| Kategori | Single choice | Sembako | Sembako, Minuman, Camilan, Rumah tangga or Lainnya | Saved with the product. |
| Foto produk | Image | None | One JPG or PNG up to 3 MiB, displayed as 3 MB in the UI | Stored locally with the product. |
| Quantity | Integer | 1 on first add | 1–9,999 per line | Adjust by one. Reducing one to zero removes the line. |
| Cara bayar | Choice | Tunai | Tunai or Catat utang | Determines whether the receipt carries a customer debt. |
| Nama pelanggan | Text | Empty | Required for debt. 1–80 characters after trimming. | Recorded per debt receipt. Cash sales store no customer. |

## 11. Non-Functional Requirements

| Category | Requirement |
| --- | --- |
| Offline operation | The installed standalone Android app must support local lookup, catalog edits, checkout and settlement with network access disabled. The Expo development workflow has separate startup requirements. |
| Integrity | Store monetary values as integer rupiah. Commit checkout and restore atomically. Preserve historical sale lines across edits and app restarts. |
| Interaction | Keep the cash and debt actions visibly labeled in Bahasa Indonesia. Give quantity controls product-specific accessible names and expose success messages to assistive technology. |
| Data portability and privacy | Keep records in the installation's SQLite database. Export only on operator action. The backup contains readable customer names, amounts and photos. Use a destination controlled by the shop. |

## 12. Dependencies & Risks

The owner column identifies who can verify each item. Ongoing shop duties still require agreement with the operators.

| Dependency or Risk | Owner | Impact | Mitigation |
| --- | --- | --- | --- |
| Catalog prices depend on communication across shifts. | Store owner and husband | A successful scan can still quote yesterday's price. | Trial one real price change, agree who enters it and compare the saved amount with the owner's intended price. |
| Camera performance depends on the phone, packaging and shop lighting. | Aprizal with cashier | A slow or failed scan can hold up a customer. | Try curved and glossy packages during a shift and time a typed-code or name-search fallback. |
| The owner has little smartphone experience and no personal handset. | Aprizal with store owner | Daytime sales and debts may be missing from history. | Observe a daytime transaction before interpreting receipts as a full day's sales. |
| Loss of the shared phone or exposure of an exported file. | Aprizal with phone holder | Recent records may be unrecoverable or customer debts may be disclosed. | Agree who keeps a private off-device copy and prove it can be restored. The MacBook is a proposed destination. |

## 13. Success Metrics

| KPI | Target | Time Window | Data Source |
| --- | --- | --- | --- |
| Forgotten-price lookups resolved correctly and independently | Numerator = events where the husband retrieves the owner's current price without a call or guess. Denominator = all observed forgotten-price events, including uncataloged items. Set threshold after baseline. | Baseline and comparable early-morning or night trial shifts | Aprizal's manual tally and owner-confirmed prices. Report counts alongside the rate. |
| Lookups that alter a basket or create a sale unintentionally | Zero in scripted known-code, unknown-code and repeated-scan cases. | Before shop trial | Before/after basket contents and receipt count from device checks. |
| Correct checkout and repayment | Every fixture matches expected item amounts, outstanding total and sale count. | Each candidate build | SQLite suite and physical checkout checklist. |
| Offline recovery and transfer | One complete airplane-mode checkout and one reconciled transfer with photos, open basket and debt status. | Before relying on the phone for live records | Compare source and restored installations using fictional customer data. |

## 14. Future Considerations

| Topic | Why It Matters Later |
| --- | --- |
| Landscape tablet checkout | Test the Figma layout with a cashier at the counter before implementing or defining minimum screen sizes. |
| Partial repayments or a customer account | Observe whether customers pay in installments or settle several purchases together. Either behavior would change the current receipt-level debt model. |
| Daily reconciliation | First establish what the owner counts at closing and how repayments enter that count. A sales total alone cannot establish cash on hand or profit. |

## 15. Limitations

| Limitation | Impact |
| --- | --- |
| Each installation holds its own records. | A second phone and Expo Go versus a standalone install each have separate data. Transfer uses export and restore to an empty destination. |
| Staff enter selling prices and record transactions manually. | Lookup accuracy depends on catalog maintenance. Sales history represents only the transactions staff entered. |
| One payment method and one full settlement per sale. | Staff cannot split a tender, record installments or reverse a completed sale in the current UI. |
| Physical-device acceptance and shop observation are pending. | Database tests establish data behavior. They cannot establish camera reliability on the shop phone, operator adoption or a reduction in price discrepancies. |

## 16. Appendix

### Glossary

| Term | Meaning |
| --- | --- |
| Warung | Small neighborhood shop. |
| Harga jual | The selling price set by the owner for one unit. |
| Keranjang | The open basket. Its items use current catalog prices until checkout. |
| Penjualan | A completed sale with a receipt. A debt sale enters history when the goods are sold. |
| Utang / lunas | A customer's outstanding debt / a fully repaid debt. Settlement updates the original receipt. |

### Notes

| Item | Status |
| --- | --- |
| Basis for prioritization | CP-002 is the best-supported discovery finding. Aprizal's estimates of roughly 80% barcode coverage and at least two forgotten prices per day still need a count. See the [discovery notes](problem-discovery-customer-paint-point.md). |
| Implementation and setup | The mobile app is the source for shipped behavior in this specification. The browser prototype uses separate demo data. See the [project overview](../README.md) and [Android setup](android.md). |
| Verification as of 2026-12-03 | All 10 SQLite tests passed and the TypeScript check passed. Simulated screen flows are documented. Optical scanning, native permission prompts, file sharing and standalone installation still require a [physical-device check](device-check.md). |
| Design references | [Mobile design](https://www.figma.com/design/3NHXgtDPmlSp0YjcE5xLCl/Toko-Harian---Mobile-POS?node-id=1-2) · [Tablet landscape design](https://www.figma.com/design/3NHXgtDPmlSp0YjcE5xLCl/Toko-Harian---Mobile-POS?node-id=1-328) |
| Display name | **Toko Deri** in the app header, launcher name and project documentation (renamed from the working name Toko Harian on 2026-12-04). Internal identifiers — the SQLite file `toko-harian.db` and backup formats `toko-harian-1`/`-2` — keep the old name so existing data and backups still open. |
