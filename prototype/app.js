const categories = {
  pantry: { label: "Sembako", icon: "🍚" },
  drinks: { label: "Minuman", icon: "🥤" },
  snacks: { label: "Camilan", icon: "🍪" },
  home: { label: "Rumah tangga", icon: "🧼" }
};

const sampleProducts = [
  { id: 1, name: "Mi instan goreng", category: "pantry", icon: "🍜", price: 3500, barcode: "8990000000018" },
  { id: 2, name: "Air mineral 600 ml", category: "drinks", icon: "💧", price: 4000, barcode: "8990000000025" },
  { id: 3, name: "Biskuit kelapa", category: "snacks", icon: "🍪", price: 6500, barcode: "8990000000032" },
  { id: 4, name: "Beras 1 kg", category: "pantry", icon: "🍚", price: 15000, barcode: "" },
  { id: 5, name: "Teh kotak", category: "drinks", icon: "🧃", price: 5000, barcode: "8990000000056" },
  { id: 6, name: "Sabun batang", category: "home", icon: "🧼", price: 5500, barcode: "8990000000063" },
  { id: 7, name: "Kopi sachet", category: "drinks", icon: "☕", price: 2000, barcode: "8990000000070" },
  { id: 8, name: "Keripik singkong", category: "snacks", icon: "🥠", price: 5000, barcode: "8990000000087" },
  { id: 9, name: "Telur ayam", category: "pantry", icon: "🥚", price: 2500, barcode: "" }
];

const pages = {
  checkout: ["Kasir", "Cari atau pindai produk untuk memulai penjualan."],
  sales: ["Penjualan", "Lihat penjualan yang sudah disimpan."],
  debts: ["Utang", "Lihat saldo yang belum dibayar dan tandai saat pelanggan melunasi."],
  products: ["Produk", "Kelola nama, harga jual, dan barcode produk."]
};

const storageKey = "toko-harian-prototype-v1";
const element = id => document.getElementById(id);
const search = element("product-search");
const productGrid = element("product-grid");
const cart = new Map();
const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});
const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta"
});
let activeCategory = "all";
let selectedProductId = null;
let selectedDebtId = null;
let toastTimeout;
const data = loadData();

function loadData() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return JSON.parse(saved);
  } catch {
    element("storage-warning").hidden = false;
  }
  return { products: sampleProducts.map(product => ({ ...product })), sales: [] };
}

function saveData() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    element("storage-warning").hidden = false;
  }
}

function escapeHtml(value) {
  const characters = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value).replace(/[&<>"']/g, character => characters[character]);
}

function formatMoney(value) {
  return rupiah.format(value);
}

function showToast(message) {
  const toast = element("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { toast.hidden = true; }, 2800);
}

function switchPage(page) {
  for (const name of Object.keys(pages)) element(name).hidden = page !== name;
  for (const button of document.querySelectorAll("[data-page]")) {
    if (button.dataset.page === page) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  const [title, description] = pages[page];
  element("page-title").textContent = title;
  element("page-description").textContent = description;
  document.title = `Toko Harian · ${title}`;
  window.scrollTo(0, 0);
}

function renderCategories() {
  const options = [["all", "Semua"], ...Object.entries(categories).map(([id, category]) => [id, category.label])];
  element("categories").innerHTML = options.map(([id, label]) =>
    `<button class="chip" type="button" data-category="${id}" aria-pressed="${id === activeCategory}">${label}</button>`
  ).join("");
}

function renderCatalog() {
  const query = search.value.trim().toLowerCase();
  const products = data.products.filter(product => {
    const matchesCategory = activeCategory === "all" || product.category === activeCategory;
    const matchesQuery = product.name.toLowerCase().includes(query) || product.barcode.includes(query);
    return matchesCategory && matchesQuery;
  });
  element("product-count").textContent = `${products.length} produk`;
  productGrid.innerHTML = products.map(product => {
    const category = categories[product.category];
    const icon = product.icon || category.icon;
    return `<button class="product-card" type="button" data-add="${product.id}">
      <span class="product-art tone-${product.category}" aria-hidden="true"><span>${icon}</span></span>
      <span class="product-name">${escapeHtml(product.name)}</span>
      <span class="card-bottom">${formatMoney(product.price)}<span class="add-mark" aria-hidden="true">+</span></span>
    </button>`;
  }).join("") || '<p class="empty">Produk tidak ditemukan.</p>';
}

function cartLines() {
  return Array.from(cart, ([id, quantity]) => {
    const { name, price } = data.products.find(product => product.id === id);
    return { id, name, price, quantity, total: price * quantity };
  });
}

function totalFor(lines) {
  return lines.reduce((sum, line) => sum + line.total, 0);
}

function renderCart() {
  const lines = cartLines();
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = formatMoney(totalFor(lines));
  const empty = count === 0;
  element("cart-count").textContent = `${count} barang`;
  element("cart-total").textContent = total;
  element("clear-cart").disabled = empty;
  element("open-payment").disabled = empty;
  element("cart-jump").hidden = empty;
  element("cart-jump").innerHTML = `<span>Keranjang · ${count} barang</span><span>${total} ↑</span>`;
  element("cart-items").innerHTML = lines.map(line => `<div class="cart-item">
    <div><strong>${escapeHtml(line.name)}</strong><small>${formatMoney(line.total)}</small></div>
    <div class="stepper">
      <button type="button" data-product="${line.id}" data-quantity="-1" aria-label="Kurangi ${escapeHtml(line.name)}">−</button>
      <span>${line.quantity}</span>
      <button type="button" data-product="${line.id}" data-quantity="1" aria-label="Tambah ${escapeHtml(line.name)}">+</button>
    </div>
  </div>`).join("") || '<p class="empty">Keranjang masih kosong.</p>';
}

function changeQuantity(id, amount) {
  const quantity = (cart.get(id) || 0) + amount;
  if (quantity > 0) cart.set(id, quantity);
  else cart.delete(id);
  renderCart();
}

function addBarcode(barcode) {
  if (!barcode) return false;
  const product = data.products.find(item => item.barcode === barcode);
  if (!product) return false;
  changeQuantity(product.id, 1);
  showToast(`${product.name} ditambahkan`);
  return true;
}

function renderSales() {
  const total = data.sales.reduce((sum, sale) => sum + sale.total, 0);
  const entries = data.sales.map(sale => `<details>
    <summary><strong>${formatMoney(sale.total)}</strong> · ${sale.customer ? "Utang" : "Tunai"} · ${dateTime.format(new Date(sale.date))}</summary>
    <ul class="sale-lines">${sale.lines.map(line =>
      `<li>${line.quantity} × ${escapeHtml(line.name)} · ${formatMoney(line.total)}</li>`
    ).join("")}</ul>
  </details>`).join("");
  element("sales").innerHTML = entries
    ? `<p class="sale-summary"><span>${data.sales.length} transaksi</span><strong>Total penjualan ${formatMoney(total)}</strong></p><div class="record-list">${entries}</div>`
    : '<p class="empty list-empty">Belum ada penjualan.</p>';
}

function renderDebts() {
  const debts = data.sales.filter(sale => sale.customer);
  const balance = debts.reduce((sum, sale) => sum + (sale.paidAt ? 0 : sale.total), 0);
  const entries = debts.map(sale => `<div class="list-row">
    <div><strong>${escapeHtml(sale.customer)}</strong><small>${formatMoney(sale.total)} · ${dateTime.format(new Date(sale.date))}</small></div>
    ${sale.paidAt
      ? '<span class="tag tag-paid">Lunas</span>'
      : `<button class="button secondary" type="button" data-repay="${sale.id}">Tandai lunas</button>`}
  </div>`).join("");
  element("debts").innerHTML = entries
    ? `<p class="sale-summary"><span>Total belum dibayar</span><strong>${formatMoney(balance)}</strong></p><div class="record-list">${entries}</div>`
    : '<p class="empty list-empty">Belum ada utang pelanggan.</p>';
}

function renderProducts() {
  const entries = data.products.map(product => `<div class="list-row">
    <div><strong>${escapeHtml(product.name)}</strong><small>${formatMoney(product.price)} · ${escapeHtml(product.barcode || "Tanpa barcode")}</small></div>
    <button class="button secondary" type="button" data-edit="${product.id}" aria-label="Ubah ${escapeHtml(product.name)}">Ubah</button>
  </div>`).join("");
  element("product-list").innerHTML = `<div class="record-list">${entries}</div>`;
}

const scanDialog = element("scan-dialog");
const scanForm = element("scan-form");
const paymentDialog = element("payment-dialog");
const paymentForm = element("payment-form");
const customerField = element("customer-field");
const customerInput = paymentForm.elements.customer;
const productDialog = element("product-dialog");
const productForm = element("product-form");
const repaymentDialog = element("repayment-dialog");

function updatePaymentFields() {
  const isDebt = paymentForm.elements.payment.value === "debt";
  customerField.hidden = !isDebt;
  customerInput.disabled = !isDebt;
  customerInput.required = isDebt;
  customerInput.setCustomValidity("");
}

function openProductForm(product) {
  selectedProductId = product?.id ?? null;
  productForm.reset();
  element("product-error").textContent = "";
  element("product-form-title").textContent = product ? "Ubah produk" : "Tambah produk";
  if (product) {
    productForm.elements.productName.value = product.name;
    productForm.elements.category.value = product.category;
    productForm.elements.price.value = product.price;
    productForm.elements.barcode.value = product.barcode;
  }
  productDialog.showModal();
}

for (const button of document.querySelectorAll("[data-page]")) {
  button.addEventListener("click", () => switchPage(button.dataset.page));
}

for (const button of document.querySelectorAll("[data-close]")) {
  button.addEventListener("click", () => button.closest("dialog").close());
}

element("categories").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  for (const chip of element("categories").querySelectorAll("button")) {
    chip.setAttribute("aria-pressed", String(chip === button));
  }
  renderCatalog();
});

search.addEventListener("input", renderCatalog);
search.addEventListener("keydown", event => {
  if (event.key === "Enter" && addBarcode(search.value.trim())) {
    event.preventDefault();
    search.value = "";
    renderCatalog();
  }
});

productGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) changeQuantity(Number(button.dataset.add), 1);
});

element("cart-items").addEventListener("click", event => {
  const button = event.target.closest("[data-quantity]");
  if (!button) return;
  const { product, quantity } = button.dataset;
  changeQuantity(Number(product), Number(quantity));
  const replacement = element("cart-items").querySelector(`[data-product="${product}"][data-quantity="${quantity}"]`);
  (replacement || element("cart-title")).focus({ preventScroll: true });
});

element("clear-cart").addEventListener("click", () => {
  cart.clear();
  renderCart();
});

element("cart-jump").addEventListener("click", () => {
  element("cart").scrollIntoView({ block: "start" });
  element("cart-title").focus({ preventScroll: true });
});

element("open-scan").addEventListener("click", () => {
  scanForm.reset();
  element("scan-error").textContent = "";
  scanDialog.showModal();
});

scanForm.addEventListener("submit", event => {
  event.preventDefault();
  if (addBarcode(scanForm.elements.barcode.value.trim())) {
    scanDialog.close();
    return;
  }
  element("scan-error").textContent = "Barcode belum terdaftar. Cari produk berdasarkan nama atau tambahkan barcodenya di menu Produk.";
  scanForm.elements.barcode.select();
});

element("open-payment").addEventListener("click", () => {
  paymentForm.reset();
  updatePaymentFields();
  element("payment-total").textContent = formatMoney(totalFor(cartLines()));
  paymentDialog.showModal();
});

paymentForm.addEventListener("change", event => {
  if (event.target.name === "payment") updatePaymentFields();
});
customerInput.addEventListener("input", () => customerInput.setCustomValidity(""));

paymentForm.addEventListener("submit", event => {
  event.preventDefault();
  const lines = cartLines();
  if (!lines.length) return;
  const isDebt = paymentForm.elements.payment.value === "debt";
  const customer = isDebt ? customerInput.value.trim() : "";
  if (isDebt && !customer) {
    customerInput.setCustomValidity("Masukkan nama pelanggan.");
    customerInput.reportValidity();
    return;
  }

  data.sales.unshift({
    id: data.sales.length + 1,
    date: new Date().toISOString(),
    customer,
    paidAt: null,
    lines,
    total: totalFor(lines)
  });
  saveData();
  cart.clear();
  paymentDialog.close();
  renderCart();
  renderSales();
  renderDebts();
  showToast(isDebt ? "Penjualan dan utang disimpan" : "Penjualan disimpan");
});

element("add-product").addEventListener("click", () => openProductForm(null));
element("product-list").addEventListener("click", event => {
  const button = event.target.closest("[data-edit]");
  if (!button) return;
  openProductForm(data.products.find(product => product.id === Number(button.dataset.edit)));
});

productForm.elements.category.innerHTML = Object.entries(categories).map(([id, category]) =>
  `<option value="${id}">${category.label}</option>`
).join("");

productForm.addEventListener("submit", event => {
  event.preventDefault();
  const fields = productForm.elements;
  const name = fields.productName.value.trim();
  const category = fields.category.value;
  const price = fields.price.valueAsNumber;
  const barcode = fields.barcode.value.trim();
  const error = element("product-error");
  if (!name) {
    error.textContent = "Masukkan nama produk.";
    return;
  }
  if (barcode && data.products.some(product => product.barcode === barcode && product.id !== selectedProductId)) {
    error.textContent = "Barcode ini sudah digunakan oleh produk lain.";
    return;
  }

  const product = data.products.find(item => item.id === selectedProductId);
  const values = { name, category, price, barcode };
  if (product) Object.assign(product, values, { icon: product.category === category ? product.icon : "" });
  else data.products.push({ id: data.products.length + 1, ...values });
  saveData();
  productDialog.close();
  renderCatalog();
  renderCart();
  renderProducts();
  showToast("Produk disimpan");
});

element("debts").addEventListener("click", event => {
  const button = event.target.closest("[data-repay]");
  if (!button) return;
  const sale = data.sales.find(item => item.id === Number(button.dataset.repay));
  selectedDebtId = sale.id;
  element("repayment-description").textContent = `Tandai utang ${sale.customer} sebesar ${formatMoney(sale.total)} sebagai lunas?`;
  repaymentDialog.showModal();
});

element("repayment-form").addEventListener("submit", event => {
  event.preventDefault();
  const sale = data.sales.find(item => item.id === selectedDebtId);
  if (!sale || sale.paidAt) return;
  sale.paidAt = new Date().toISOString();
  saveData();
  repaymentDialog.close();
  renderDebts();
  showToast("Utang ditandai lunas");
});

renderCategories();
renderCatalog();
renderCart();
renderSales();
renderDebts();
renderProducts();
