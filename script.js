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

$("tanggal").textContent = new Date().toLocaleDateString("id-ID", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
});

// --- MENU ---
function renderCats() {
  $("categories").innerHTML = ["Semua", "Minuman", "Makanan"].map(c =>
    `<button class="${c === activeCat ? 'active' : ''}" onclick="activeCat='${c}';renderCats();renderMenu()">${c}</button>`
  ).join("");
}

function renderMenu() {
  const q = $("search").value.toLowerCase();
  const list = menu.filter(m => (activeCat === "Semua" || m.cat === activeCat) && m.name.toLowerCase().includes(q));
  $("menu-grid").innerHTML = list.map(m => `
    <div class="card">
      <button class="del-menu" title="Hapus menu" onclick="deleteMenu(${m.id})">×</button>
      <div class="icon">${m.icon}</div>
      <h4>${m.name}</h4>
      <p>${rp(m.price)}</p>
      <button class="btn-main" onclick="addCart(${m.id})">+ Tambah</button>
    </div>
  `).join("") || `<p class="empty">Menu tidak ditemukan</p>`;
}

function addMenu(e) {
  e.preventDefault();
  menu.push({
    id: Date.now(),
    name: $("f-name").value.trim(),
    cat: $("f-cat").value,
    price: +$("f-price").value,
    icon: $("f-icon").value.trim() || "🍽️"
  });
  save();
  e.target.reset();
  toggleModal("m-menu", 0);
  renderMenu();
}

function deleteMenu(id) {
  if (!confirm("Hapus menu ini?")) return;
  menu = menu.filter(m => m.id !== id);
  cart = cart.filter(c => c.id !== id);
  save();
  renderMenu();
  renderCart();
}

// --- KERANJANG ---
function addCart(id) {
  const item = cart.find(c => c.id === id);
  item ? item.qty++ : cart.push({ ...menu.find(m => m.id === id), qty: 1 });
  renderCart();
}

function qty(id, d) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += d;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  renderCart();
}

function clearCart() {
  cart = [];
  $("in-disc").value = 0;
  $("in-pay").value = "";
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

const toggleModal = (id, show) => $(id).classList.toggle("show", !!show);

$("search").addEventListener("input", renderMenu);
renderCats(); renderMenu(); renderCart();