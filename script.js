const $ = id => document.getElementById(id);
const rp = n => "Rp " + n.toLocaleString("id-ID");

const defaultMenu = [
  { id: 1, name: "Es Kopi Susu", cat: "Minuman", price: 22000, icon: "🧋" },
  { id: 2, name: "Americano", cat: "Minuman", price: 18000, icon: "☕" },
  { id: 3, name: "Matcha Latte", cat: "Minuman", price: 25000, icon: "🍵" },
  { id: 4, name: "Croissant", cat: "Makanan", price: 20000, icon: "🥐" },
  { id: 5, name: "Kentang Goreng", cat: "Makanan", price: 18000, icon: "🍟" },
  { id: 6, name: "Ayam Katsu", cat: "Makanan", price: 32000, icon: "🍛" }
];

let menu = JSON.parse(localStorage.getItem("kafe_menu")) || defaultMenu;
let history = JSON.parse(localStorage.getItem("kafe_history")) || [];
let cart = [], activeCat = "Semua", orderType = "Dine In", payMethod = "Tunai";

const save = () => {
  localStorage.setItem("kafe_menu", JSON.stringify(menu));
  localStorage.setItem("kafe_history", JSON.stringify(history));
};

const calcTotal = () => {
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discPct = Math.min(100, Math.max(0, +$("in-disc").value || 0));
  const disc = Math.round(sub * discPct / 100);
  const total = sub - disc;
  const paid = +$("in-pay").value || 0;
  return { sub, discPct, disc, total, paid, change: paid - total };
};

const togglePanel = (force) => $("order-panel").classList.toggle("open", force);
const toggleModal = (id, show) => $(id).classList.toggle("show", !!show);

// --- MENU ---
function renderCats() {
  $("categories").innerHTML = ["Semua", "Minuman", "Makanan"].map(c =>
    `<button class="nav-link ${c === activeCat ? 'active' : ''}" onclick="activeCat='${c}';renderCats();renderMenu()">${c}</button>`
  ).join("");
  $("crumb-cat").textContent = activeCat;
}

function renderMenu() {
  const q = $("search").value.toLowerCase();
  const list = menu.filter(m => (activeCat === "Semua" || m.cat === activeCat) && m.name.toLowerCase().includes(q));
  $("count-info").textContent = `${list.length} menu`;

  $("menu-grid").innerHTML = list.map((m, idx) => {
    const inCart = cart.find(c => c.id === m.id);
    return `
      <div class="card ${inCart ? 'selected' : ''}" onclick="addCart(${m.id})">
        ${inCart ? `<span class="qty-badge">${inCart.qty}x</span>` : ""}
        <div class="pill c${idx % 3}">${m.icon}</div>
        <h4>${m.name}</h4>
        <p>${rp(m.price)}</p>
        <span class="pick-tag">${inCart ? '+ Tambah Lagi' : '+ Pilih Menu'}</span>
      </div>
    `;
  }).join("") || `<p class="empty">Menu tidak ditemukan</p>`;
}

// --- FITUR EDIT MENU (TAMBAH & HAPUS) ---
let editId = null;

function openEditMenu() {
  $("edit-list").innerHTML = menu.length ? menu.map(m => `
    <div class="h-item row-between">
      <div><b>${m.icon} ${m.name}</b><br><small>${m.cat} • ${rp(m.price)}</small></div>
      <div class="flex">
        <button class="btn-edit" onclick="startEdit(${m.id})">Edit</button>
        <button class="btn-del" onclick="deleteMenu(${m.id})">Hapus</button>
      </div>
    </div>
  `).join("") : `<p class="empty">Belum ada menu.</p>`;
  toggleModal("m-edit", 1);
}

function startEdit(id) {
  const m = menu.find(x => x.id === id);
  if (!m) return;
  editId = id;
  $("f-name").value = m.name;
  $("f-cat").value = m.cat;
  $("f-price").value = m.price;
  $("f-icon").value = m.icon;
  $("f-submit").textContent = "Simpan Perubahan";
  $("f-cancel").style.display = "block";
}

function resetForm() {
  editId = null;
  $("f-menu").reset();
  $("f-submit").textContent = "+ Tambah Menu";
  $("f-cancel").style.display = "none";
}

function saveMenu(e) {
  e.preventDefault();
  const data = {
    name: $("f-name").value.trim(),
    cat: $("f-cat").value,
    price: +$("f-price").value,
    icon: $("f-icon").value.trim() || "🍽️"
  };

  if (editId) {
    const m = menu.find(x => x.id === editId);
    if (m) Object.assign(m, data);
    const c = cart.find(x => x.id === editId);
    if (c) Object.assign(c, data);
  } else {
    menu.push({ id: Date.now(), ...data });
  }

  save();
  resetForm();
  renderMenu();
  renderCart();
  openEditMenu();
}

function deleteMenu(id) {
  if (!confirm("Hapus menu ini?")) return;
  if (editId === id) resetForm();
  menu = menu.filter(m => m.id !== id);
  cart = cart.filter(c => c.id !== id);
  if (!cart.length) togglePanel(false);
  save();
  renderMenu();
  renderCart();
  openEditMenu();
}

// --- KERANJANG ---
function addCart(id) {
  const item = cart.find(c => c.id === id);
  item ? item.qty++ : cart.push({ ...menu.find(m => m.id === id), qty: 1 });
  togglePanel(true);
  renderMenu();
  renderCart();
}

function qty(id, d) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += d;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  if (!cart.length) togglePanel(false);
  renderMenu();
  renderCart();
}

function clearCart() {
  cart = [];
  $("in-disc").value = 0;
  $("in-pay").value = "";
  togglePanel(false);
  renderMenu();
  renderCart();
}

function renderCart() {
  $("cart-items").innerHTML = cart.length ? cart.map(i => `
    <div class="row-between cart-row">
      <div><b>${i.name}</b><br><small>${rp(i.price * i.qty)}</small></div>
      <div class="flex qty">
        <button onclick="qty(${i.id},-1)">-</button>
        <span>${i.qty}</span>
        <button onclick="qty(${i.id},1)">+</button>
      </div>
    </div>
  `).join("") : `<p class="empty">Belum ada pesanan</p>`;

  const { sub, total, paid, change } = calcTotal();
  $("subtotal").textContent = rp(sub);
  $("total").textContent = rp(total);
  $("nav-total").textContent = rp(total);
  $("nav-count").textContent = cart.reduce((s, i) => s + i.qty, 0);
  $("change").textContent = paid === 0 ? "Rp 0" : (change >= 0 ? rp(change) : "Kurang " + rp(-change));
}

function setOpt(btn, kind) {
  btn.parentElement.querySelectorAll(".opt").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  kind === "type" ? orderType = btn.textContent : payMethod = btn.textContent;
}

// --- CHECKOUT & RIWAYAT ---
function checkout() {
  if (!cart.length) return alert("Keranjang masih kosong!");
  const { discPct, disc, total, paid, change } = calcTotal();
  if (paid < total) return alert("Uang pembayaran kurang!");

  const trx = {
    id: "TRX-" + String(history.length + 1).padStart(3, "0"),
    time: new Date().toLocaleString("id-ID"),
    type: orderType,
    pay: payMethod,
    items: cart.map(i => `${i.name} (${i.qty}x)`),
    discPct, disc, total, paid, change
  };

  history.unshift(trx);
  save();
  alert(
    `=== STRUK KAFE SENJA ===\n${trx.id} | ${trx.type} | ${trx.pay}\n\n` +
    `- ${trx.items.join("\n- ")}\n\n` +
    `Diskon (${discPct}%): -${rp(disc)}\nTotal: ${rp(total)}\nBayar: ${rp(paid)}\nKembali: ${rp(change)}`
  );
  clearCart();
}

function openHistory() {
  $("h-trx").textContent = history.length;
  $("h-inc").textContent = rp(history.reduce((s, h) => s + h.total, 0));
  $("h-list").innerHTML = history.length ? history.map(h => `
    <div class="h-item">
      <div class="row-between"><b>${h.id}</b><b>${rp(h.total)}</b></div>
      <small>${h.time} • ${h.type} • ${h.pay} • Diskon ${h.discPct || 0}%</small>
      <div>${h.items.join(", ")}</div>
    </div>
  `).join("") : `<p class="empty">Belum ada riwayat.</p>`;
  toggleModal("m-history", 1);
}

function clearHistory() {
  if (!confirm("Kosongkan semua riwayat?")) return;
  history = [];
  save();
  openHistory();
}

$("search").addEventListener("input", renderMenu);
renderCats(); renderMenu(); renderCart();