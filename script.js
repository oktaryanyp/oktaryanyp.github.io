// === KONFIGURASI FIREBASE (GANTI DENGAN MILIKMU) ===
const firebaseConfig = {
  apiKey: "AIzaSyA-OQ-Er-q7yH9f5rTGWKPWNBvNipDZ0V0",
  authDomain: "pos-oktagon.firebaseapp.com",
  projectId: "pos-oktagon",
  storageBucket: "pos-oktagon.firebasestorage.app",
  messagingSenderId: "907117781962",
  appId: "1:907117781962:web:43f372d6917ae1ec862533"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const menuRef = db.collection("pos_oktagon").doc("menu");
const historyRef = db.collection("pos_oktagon").doc("history");

// === VARIABEL & HELPER ===
const $ = id => document.getElementById(id);
const rp = n => "Rp " + n.toLocaleString("id-ID");

const defaultMenu = [
  // --- MINUMAN ---
  { id: 1, name: "Es Kopi Susu Gula Aren", cat: "Minuman", price: 22000, icon: "🧋" },
  { id: 2, name: "Kopi Tubruk Nusantara", cat: "Minuman", price: 15000, icon: "☕" },
  { id: 3, name: "Kopi Hitam Dingin", cat: "Minuman", price: 18000, icon: "☕" },
  { id: 4, name: "Kopi Susu Pandan", cat: "Minuman", price: 24000, icon: "🧋" },
  { id: 5, name: "Wedang Jahe Susu", cat: "Minuman", price: 18000, icon: "🫖" },
  { id: 6, name: "Es Teh Tarik", cat: "Minuman", price: 20000, icon: "🥛" },
  { id: 7, name: "Es Teh Leci", cat: "Minuman", price: 20000, icon: "🍹" },
  { id: 8, name: "Es Cokelat Klasik", cat: "Minuman", price: 22000, icon: "🍫" },
  { id: 9, name: "Teh Hijau Susu", cat: "Minuman", price: 24000, icon: "🍵" },
  { id: 10, name: "Es Jeruk Nipis Madu", cat: "Minuman", price: 18000, icon: "🍋" },

  // --- MAKANAN ---
  { id: 11, name: "Nasi Goreng Kampung", cat: "Makanan", price: 30000, icon: "🍳" },
  { id: 12, name: "Nasi Ayam Geprek", cat: "Makanan", price: 28000, icon: "🍗" },
  { id: 13, name: "Nasi Ayam Sambal Matah", cat: "Makanan", price: 32000, icon: "🍛" },
  { id: 14, name: "Nasi Sapi Lada Hitam", cat: "Makanan", price: 38000, icon: "🥩" },
  { id: 15, name: "Mie Goreng Spesial", cat: "Makanan", price: 26000, icon: "🍜" },
  { id: 16, name: "Bakmi Jawa Rebus", cat: "Makanan", price: 28000, icon: "🍲" },
  { id: 17, name: "Nasi Telur Dadar Krispi", cat: "Makanan", price: 22000, icon: "🍳" },
  { id: 18, name: "Soto Ayam Lamongan", cat: "Makanan", price: 28000, icon: "🥣" },

  // --- LAINNYA (Camilan & Tambahan) ---
  { id: 19, name: "Pisang Goreng Keju", cat: "Lainnya", price: 18000, icon: "🍌" },
  { id: 20, name: "Roti Bakar Cokelat Keju", cat: "Lainnya", price: 20000, icon: "🍞" },
  { id: 21, name: "Tahu Cabai Garam", cat: "Lainnya", price: 18000, icon: "🌶️" },
  { id: 22, name: "Singkong Goreng Keju", cat: "Lainnya", price: 16000, icon: "🍠" },
  { id: 23, name: "Kentang Goreng", cat: "Lainnya", price: 20000, icon: "🍟" },
  { id: 24, name: "Air Mineral", cat: "Lainnya", price: 8000, icon: "💧" }
];

let menu = [];
let history = [];
let cart = [], activeCat = "Semua", orderType = "Dine In", payMethod = "Tunai", editId = null;

// Simpan data ke Cloud Firestore
const saveMenuDB = () => menuRef.set({ items: menu });
const saveHistoryDB = () => historyRef.set({ items: history });

// Sinkronisasi Real-Time antar perangkat
menuRef.onSnapshot(doc => {
  if (doc.exists && doc.data().items) {
    menu = doc.data().items;
  } else {
    menu = defaultMenu.map(item => ({ ...item }));
    saveMenuDB();
  }
  renderMenu();
  if ($("m-edit").classList.contains("show")) openEditMenu();
});

historyRef.onSnapshot(doc => {
  history = (doc.exists && doc.data().items) ? doc.data().items : [];
  if ($("m-history").classList.contains("show")) openHistory();
});

const calcTotal = () => {
  let sub = 0, disc = 0;
  cart.forEach(i => {
    const raw = i.price * i.qty;
    const pct = Math.min(100, Math.max(0, i.disc || 0));
    sub += raw;
    disc += Math.round(raw * pct / 100);
  });
  const total = sub - disc;
  const paid = payMethod === "Tunai" ? (+$("in-pay").value || 0) : total;
  return { sub, disc, total, paid, change: paid - total };
};

const togglePanel = (force) => {
  const isOpen = $("order-panel").classList.toggle("open", force);
  if ($("panel-backdrop")) $("panel-backdrop").classList.toggle("show", isOpen);
};

const toggleModal = (id, show) => $(id).classList.toggle("show", !!show);

const closeAllModals = () => {
  resetForm();
  ["m-edit", "m-history", "m-receipt"].forEach(id => toggleModal(id, 0));
};

const backdropClose = (e, id) => {
  if (e.target.id === id) {
    if (id === "m-edit") resetForm();
    toggleModal(id, 0);
  }
};

// --- KATEGORI & MENU ---
function renderCats() {
  $("categories").innerHTML = ["Semua", "Makanan", "Minuman", "Lainnya"].map(c =>
    `<button class="cat-tab ${c === activeCat ? 'active' : ''}" onclick="activeCat='${c}';renderCats();renderMenu()">${c}</button>`
  ).join("");
}

function renderMenu() {
  const q = $("search").value.toLowerCase();
  const list = menu.filter(m => (activeCat === "Semua" || m.cat === activeCat) && m.name.toLowerCase().includes(q));

  $("menu-grid").innerHTML = list.map(m => {
    const inCart = cart.find(c => c.id === m.id);
    return `
      <div class="card ${inCart ? 'selected' : ''}" onclick="addCart(${m.id})">
        ${inCart ? `<span class="qty-badge">${inCart.qty}x</span>` : ""}
        <div class="pill">${m.icon}</div>
        <h4>${m.name}</h4>
        <p>${rp(m.price)}</p>
        <span class="pick-tag">${inCart ? '+ Tambah Lagi' : '+ Pilih Menu'}</span>
      </div>
    `;
  }).join("") || `<p class="empty">Menu tidak ditemukan</p>`;
}

// --- EDIT MENU (TAMBAH, UBAH, HAPUS, RESET) ---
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

  saveMenuDB();
  resetForm();
  renderCart();
}

function deleteMenu(id) {
  if (!confirm("Hapus menu ini?")) return;
  if (editId === id) resetForm();
  menu = menu.filter(m => m.id !== id);
  cart = cart.filter(c => c.id !== id);
  if (!cart.length) togglePanel(false);
  saveMenuDB();
  renderCart();
}

function resetDefaultMenu() {
  if (!confirm("Kembalikan ke menu bawaan? Perubahan menu saat ini akan diganti.")) return;
  menu = defaultMenu.map(item => ({ ...item }));
  cart = [];
  resetForm();
  togglePanel(false);
  saveMenuDB();
  renderCart();
}

// --- KERANJANG & DISKON PER ITEM ---
function addCart(id) {
  const item = cart.find(c => c.id === id);
  item ? item.qty++ : cart.push({ ...menu.find(m => m.id === id), qty: 1, disc: 0 });
  if (window.innerWidth > 768) togglePanel(true);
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

function setItemDisc(id, val) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.disc = Math.min(100, Math.max(0, +val || 0));

  const raw = item.price * item.qty;
  const net = raw - Math.round(raw * item.disc / 100);
  const priceEl = $("item-price-" + id);
  if (priceEl) {
    priceEl.innerHTML = item.disc > 0
      ? `<span class="price-cut">${rp(raw)}</span>${rp(net)}`
      : rp(raw);
  }
  updateSummary();
}

function clearCart() {
  cart = [];
  $("in-pay").value = "";
  $("in-customer").value = "";
  togglePanel(false);
  renderMenu();
  renderCart();
}

function renderCart() {
  $("cart-items").innerHTML = cart.length ? cart.map(i => {
    const raw = i.price * i.qty;
    const net = raw - Math.round(raw * (i.disc || 0) / 100);
    return `
      <div class="cart-row">
        <div class="row-between">
          <div>
            <b>${i.name}</b><br>
            <small id="item-price-${i.id}">
              ${i.disc > 0 ? `<span class="price-cut">${rp(raw)}</span>${rp(net)}` : rp(raw)}
            </small>
          </div>
          <div class="flex qty">
            <button onclick="qty(${i.id},-1)">-</button>
            <span>${i.qty}</span>
            <button onclick="qty(${i.id},1)">+</button>
          </div>
        </div>
        <div class="item-disc">
          <span>Diskon:</span>
          <input type="number" min="0" max="100" value="${i.disc || 0}" oninput="setItemDisc(${i.id}, this.value)">
          <span>%</span>
        </div>
      </div>
    `;
  }).join("") : `<p class="empty">Belum ada pesanan</p>`;

  updateSummary();
}

function updateSummary() {
  const { sub, disc, total, paid, change } = calcTotal();
  const payInput = $("in-pay");

  if (payMethod !== "Tunai") {
    payInput.value = total || "";
    payInput.readOnly = true;
  } else {
    payInput.readOnly = false;
  }

  const totalText = rp(total);
  const countNum = cart.reduce((s, i) => s + i.qty, 0);

  $("subtotal").textContent = rp(sub);
  $("total-disc").textContent = "-" + rp(disc);
  $("total").textContent = totalText;
  $("nav-total").textContent = totalText;
  $("nav-count").textContent = countNum;
  if ($("nav-total-m")) $("nav-total-m").textContent = totalText;
  if ($("nav-count-m")) $("nav-count-m").textContent = countNum;
  $("change").textContent = paid === 0 ? "Rp 0" : (change >= 0 ? rp(change) : "Kurang " + rp(-change));
}

function setOpt(btn, kind) {
  btn.parentElement.querySelectorAll(".opt").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  if (kind === "type") {
    orderType = btn.textContent;
  } else {
    payMethod = btn.textContent;
    if (payMethod === "Tunai") $("in-pay").value = "";
    updateSummary();
  }
}

// --- CHECKOUT, STRUK & RIWAYAT ---
function showReceipt(trx) {
  const itemsHtml = trx.items.map(i => {
    if (typeof i === "string") {
      return `<div class="row-between"><span>${i}</span><span></span></div>`;
    }
    const discTag = i.disc ? ` <small>(-${i.disc}%)</small>` : "";
    return `<div class="row-between"><span>${i.name} (${i.qty}x)${discTag}</span><span>${rp(i.sub)}</span></div>`;
  }).join("");

  const sub = trx.sub ?? trx.total;
  const disc = trx.disc || 0;
  const paid = trx.paid ?? trx.total;
  const change = trx.change || 0;

  $("receipt-body").innerHTML = `
    <div class="r-head">
      <h3 class="brand-receipt">oktagon</h3>
      <small>${trx.id} • ${trx.time}</small><br>
      <small>${trx.customer || "Pelanggan Umum"} • ${trx.type} • ${trx.pay}</small>
    </div>
    <div class="r-items">${itemsHtml}</div>
    <div class="r-foot">
      <div class="row-between"><span>Subtotal</span><span>${rp(sub)}</span></div>
      <div class="row-between"><span>Total Diskon</span><span>-${rp(disc)}</span></div>
      <div class="row-between total"><span>Total Bayar</span><span>${rp(trx.total)}</span></div>
      <div class="row-between"><span>Bayar</span><span>${rp(paid)}</span></div>
      <div class="row-between"><span>Kembali</span><b>${rp(change)}</b></div>
    </div>
    <p class="r-thanks">Terima kasih atas kunjungan Anda!</p>
  `;

  toggleModal("m-receipt", 1);
}

function checkout() {
  if (!cart.length) return alert("Keranjang masih kosong!");
  const { sub, disc, total, paid, change } = calcTotal();
  if (paid < total) return alert("Uang pembayaran kurang!");

  const customer = $("in-customer").value.trim() || "Pelanggan Umum";
  const trx = {
    id: "TRX-" + String(history.length + 1).padStart(3, "0"),
    time: new Date().toLocaleString("id-ID"),
    customer,
    type: orderType,
    pay: payMethod,
    items: cart.map(i => {
      const raw = i.price * i.qty;
      const pct = Math.min(100, Math.max(0, i.disc || 0));
      return {
        name: i.name,
        qty: i.qty,
        disc: pct,
        sub: raw - Math.round(raw * pct / 100)
      };
    }),
    sub, disc, total, paid, change
  };

  history.unshift(trx);
  saveHistoryDB();
  clearCart();
  showReceipt(trx);
}

function openHistory() {
  $("h-trx").textContent = history.length;
  $("h-inc").textContent = rp(history.reduce((s, h) => s + h.total, 0));
  $("h-list").innerHTML = history.length ? history.map((h, idx) => `
    <div class="h-item">
      <div class="row-between">
        <b>${h.id} • ${h.customer || "Umum"}</b>
        <b>${rp(h.total)}</b>
      </div>
      <small>${h.time} • ${h.type} • ${h.pay} • Diskon ${rp(h.disc || 0)}</small>
      <div class="row-between h-foot">
        <span>${h.items.map(i => typeof i === "string" ? i : `${i.name} (${i.qty}x${i.disc ? `, -${i.disc}%` : ""})`).join(", ")}</span>
        <button class="btn-reprint" onclick="reprintReceipt(${idx})">Cetak Struk</button>
      </div>
    </div>
  `).join("") : `<p class="empty">Belum ada riwayat.</p>`;
  toggleModal("m-history", 1);
}

function reprintReceipt(idx) {
  const trx = history[idx];
  if (!trx) return;
  toggleModal("m-history", 0);
  showReceipt(trx);
}

function exportCSV() {
  if (!history.length) return alert("Belum ada riwayat untuk diekspor!");
  const header = ["No Transaksi", "Waktu", "Pelanggan/Meja", "Tipe", "Pembayaran", "Items", "Subtotal", "Total Diskon", "Total", "Bayar", "Kembali"];
  const rows = history.map(h => [
    h.id,
    `"${h.time}"`,
    `"${(h.customer || "Pelanggan Umum").replace(/"/g, '""')}"`,
    h.type,
    h.pay,
    `"${h.items.map(i => typeof i === "string" ? i : `${i.name} (${i.qty}x${i.disc ? ` -${i.disc}%` : ""})`).join(", ")}"`,
    h.sub ?? h.total,
    h.disc || 0,
    h.total,
    h.paid ?? h.total,
    h.change || 0
  ].join(","));

  const csv = [header.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `laporan-oktagon-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function clearHistory() {
  if (!confirm("Kosongkan semua riwayat?")) return;
  history = [];
  saveHistoryDB();
}

$("search").addEventListener("input", renderMenu);
renderCats(); renderCart();