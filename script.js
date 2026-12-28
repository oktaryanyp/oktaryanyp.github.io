firebase.initializeApp({
  apiKey: "AIzaSyA-OQ-Er-q7yH9f5rTGWKPWNBvNipDZ0V0",
  authDomain: "pos-oktagon.firebaseapp.com",
  projectId: "pos-oktagon",
  storageBucket: "pos-oktagon.firebasestorage.app",
  messagingSenderId: "907117781962",
  appId: "1:907117781962:web:43f372d6917ae1ec862533"
});

const db = firebase.firestore(), menuRef = db.collection("pos_oktagon").doc("menu"), histRef = db.collection("pos_oktagon").doc("history");
const $ = id => document.getElementById(id), rp = n => "Rp " + n.toLocaleString("id-ID");

const defaultMenu = [
  [1,"Es Kopi Susu Gula Aren","Minuman",22000,"🧋"], [2,"Kopi Tubruk Nusantara","Minuman",15000,"☕"],
  [3,"Kopi Hitam Dingin","Minuman",18000,"☕"],      [4,"Kopi Susu Pandan","Minuman",24000,"🧋"],
  [5,"Wedang Jahe Susu","Minuman",18000,"🫖"],       [6,"Es Teh Tarik","Minuman",20000,"🥛"],
  [7,"Es Teh Leci","Minuman",20000,"🍹"],            [8,"Es Cokelat Klasik","Minuman",22000,"🍫"],
  [9,"Teh Hijau Susu","Minuman",24000,"🍵"],         [10,"Es Jeruk Nipis Madu","Minuman",18000,"🍋"],
  [11,"Nasi Goreng Kampung","Makanan",30000,"🍳"],   [12,"Nasi Ayam Geprek","Makanan",28000,"🍗"],
  [13,"Nasi Ayam Sambal Matah","Makanan",32000,"🍛"],[14,"Nasi Sapi Lada Hitam","Makanan",38000,"🥩"],
  [15,"Mie Goreng Spesial","Makanan",26000,"🍜"],    [16,"Bakmi Jawa Rebus","Makanan",28000,"🍲"],
  [17,"Nasi Telur Dadar Krispi","Makanan",22000,"🍳"],[18,"Soto Ayam Lamongan","Makanan",28000,"🥣"],
  [19,"Pisang Goreng Keju","Lainnya",18000,"🍌"],    [20,"Roti Bakar Cokelat Keju","Lainnya",20000,"🍞"],
  [21,"Tahu Cabai Garam","Lainnya",18000,"🌶️"],      [22,"Singkong Goreng Keju","Lainnya",16000,"🍠"],
  [23,"Kentang Goreng","Lainnya",20000,"🍟"],        [24,"Air Mineral","Lainnya",8000,"💧"]
].map(([id, name, cat, price, icon]) => ({ id, name, cat, price, icon }));

let menu = [], history = [], cart = JSON.parse(localStorage.getItem("oktagon_cart")) || [];
let activeCat = "Semua", orderType = "Dine In", payMethod = "Tunai", editId = null;

const saveCart = () => localStorage.setItem("oktagon_cart", JSON.stringify(cart));
const saveMenuDB = () => menuRef.set({ items: menu });
const saveHistDB = () => histRef.set({ items: history });

menuRef.onSnapshot(d => {
  menu = d.exists && d.data().items ? d.data().items : (defaultMenu.map(x => ({ ...x })));
  if (!d.exists) saveMenuDB();
  renderMenu(); renderEditList();
});
histRef.onSnapshot(d => { history = d.exists && d.data().items ? d.data().items : []; renderHistory(); });

const togglePanel = f => $("order-panel") && $("panel-backdrop")?.classList.toggle("show", $("order-panel").classList.toggle("open", f));
const toggleModal = (id, s) => $(id)?.classList.toggle("show", !!s);
const backdropClose = (e, id) => { if (e.target.id === id) toggleModal(id, 0); };

const calcTotal = () => {
  let sub = 0, disc = 0;
  cart.forEach(i => { const r = i.price * i.qty; sub += r; disc += Math.round(r * Math.min(100, Math.max(0, i.disc || 0)) / 100); });
  const total = sub - disc, paid = payMethod === "Tunai" ? (+($("in-pay")?.value) || 0) : total;
  return { sub, disc, total, paid, change: paid - total };
};

const updateNav = () => {
  const t = rp(calcTotal().total), n = cart.reduce((s, i) => s + i.qty, 0);
  ["nav-total","nav-total-m"].forEach(id => $(id) && ($(id).textContent = t));
  ["nav-count","nav-count-m"].forEach(id => $(id) && ($(id).textContent = n));
};

// --- KASIR ---
const renderCats = () => $("categories") && ($("categories").innerHTML = ["Semua","Makanan","Minuman","Lainnya"].map(c =>
  `<button class="cat-tab ${c === activeCat ? 'active' : ''}" onclick="activeCat='${c}';renderCats();renderMenu()">${c}</button>`).join(""));

function renderMenu() {
  if (!$("menu-grid")) return;
  const q = ($("search")?.value || "").toLowerCase();
  const list = menu.filter(m => (activeCat === "Semua" || m.cat === activeCat) && m.name.toLowerCase().includes(q));
  $("menu-grid").innerHTML = list.map(m => {
    const c = cart.find(x => x.id === m.id);
    return `<div class="card glass ${c ? 'selected' : ''}" onclick="addCart(${m.id})">
      ${c ? `<span class="qty-badge">${c.qty}x</span>` : ""}<div class="pill">${m.icon}</div>
      <h4>${m.name}</h4><p>${rp(m.price)}</p>
      <span class="pick-tag">${c ? '+ Tambah Lagi' : '+ Pilih Menu'}</span></div>`;
  }).join("") || `<p class="empty">Menu tidak ditemukan</p>`;
}

function addCart(id) {
  const c = cart.find(x => x.id === id);
  c ? c.qty++ : cart.push({ ...menu.find(x => x.id === id), qty: 1, disc: 0 });
  saveCart(); if (window.innerWidth > 768) togglePanel(true); renderMenu(); renderCart();
}

function qty(id, d) {
  const c = cart.find(x => x.id === id); if (!c) return;
  if ((c.qty += d) <= 0) cart = cart.filter(x => x.id !== id);
  saveCart(); if (!cart.length) togglePanel(false); renderMenu(); renderCart();
}

function setDisc(id, v) {
  const i = cart.find(x => x.id === id); if (!i) return;
  i.disc = Math.min(100, Math.max(0, +v || 0)); saveCart();
  const raw = i.price * i.qty, net = raw - Math.round(raw * i.disc / 100);
  if ($("p-" + id)) $("p-" + id).innerHTML = i.disc ? `<span class="cut">${rp(raw)}</span>${rp(net)}` : rp(raw);
  updateSummary();
}

function clearCart() {
  cart = []; saveCart();
  if ($("in-pay")) $("in-pay").value = ""; if ($("in-customer")) $("in-customer").value = "";
  togglePanel(false); renderMenu(); renderCart();
}

function renderCart() {
  if (!$("cart-items")) return updateNav();
  $("cart-items").innerHTML = cart.length ? cart.map(i => {
    const raw = i.price * i.qty, net = raw - Math.round(raw * (i.disc || 0) / 100);
    return `<div class="cart-row"><div class="row">
      <div><b>${i.name}</b><br><small id="p-${i.id}">${i.disc ? `<span class="cut">${rp(raw)}</span>${rp(net)}` : rp(raw)}</small></div>
      <div class="flex qty"><button onclick="qty(${i.id},-1)">-</button><span>${i.qty}</span><button onclick="qty(${i.id},1)">+</button></div>
    </div><div class="item-disc"><span>Diskon:</span><input type="number" min="0" max="100" value="${i.disc || 0}" oninput="setDisc(${i.id},this.value)"><span>%</span></div></div>`;
  }).join("") : `<p class="empty">Belum ada pesanan</p>`;
  updateSummary();
}

function updateSummary() {
  updateNav(); if (!$("subtotal")) return;
  const { sub, disc, total, paid, change } = calcTotal(), pay = $("in-pay");
  pay.readOnly = payMethod !== "Tunai"; if (pay.readOnly) pay.value = total || "";
  $("subtotal").textContent = rp(sub); $("total-disc").textContent = "-" + rp(disc); $("total").textContent = rp(total);
  $("change").textContent = !paid ? "Rp 0" : change >= 0 ? rp(change) : "Kurang " + rp(-change);
}

function setOpt(btn, kind) {
  btn.parentElement.querySelectorAll(".opt").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  if (kind === "type") orderType = btn.textContent;
  else { payMethod = btn.textContent; if (payMethod === "Tunai") $("in-pay").value = ""; updateSummary(); }
}

// --- EDIT MENU ---
function renderEditList() {
  if (!$("edit-list")) return;
  $("edit-count").textContent = `${menu.length} menu`;
  $("edit-list").innerHTML = menu.length ? menu.map(m => `
    <div class="h-item row">
      <div><b>${m.icon} ${m.name}</b><br><small class="muted">${m.cat} • ${rp(m.price)}</small></div>
      <div class="flex"><button class="bold" onclick="startEdit(${m.id})">Edit</button><button class="del" onclick="delMenu(${m.id})">Hapus</button></div>
    </div>`).join("") : `<p class="empty">Belum ada menu.</p>`;
}

function startEdit(id) {
  const m = menu.find(x => x.id === id); if (!m) return;
  editId = id;
  $("f-name").value = m.name;
  $("f-cat").value = m.cat;
  $("f-price").value = m.price;
  $("f-icon").value = m.icon;
  $("f-submit").textContent = "Simpan Perubahan";
  $("f-cancel").classList.remove("hide");

  // Scroll wadah .main ke paling atas dengan mulus
  document.querySelector(".main")?.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  editId = null; $("f-menu")?.reset();
  if ($("f-submit")) $("f-submit").textContent = "+ Tambah Menu";
  $("f-cancel")?.classList.add("hide");
}

function saveMenu(e) {
  e.preventDefault();
  const d = { name: $("f-name").value.trim(), cat: $("f-cat").value, price: +$("f-price").value, icon: $("f-icon").value.trim() || "🍽️" };
  if (editId) {
    Object.assign(menu.find(x => x.id === editId) || {}, d);
    const c = cart.find(x => x.id === editId); if (c) { Object.assign(c, d); saveCart(); }
  } else menu.push({ id: Date.now(), ...d });
  saveMenuDB(); resetForm(); updateNav();
}

function delMenu(id) {
  if (!confirm("Hapus menu ini?")) return;
  if (editId === id) resetForm();
  menu = menu.filter(x => x.id !== id); cart = cart.filter(x => x.id !== id);
  saveCart(); saveMenuDB(); updateNav();
}

function resetDefault() {
  if (!confirm("Kembalikan ke 24 menu bawaan?")) return;
  menu = defaultMenu.map(x => ({ ...x })); cart = []; saveCart(); resetForm(); saveMenuDB(); updateNav();
}

// --- CHECKOUT, STRUK & RIWAYAT ---
function showReceipt(t) {
  const items = t.items.map(i => typeof i === "string"
    ? `<div class="row"><span>${i}</span></div>`
    : `<div class="row"><span>${i.name} (${i.qty}x)${i.disc ? ` <small>(-${i.disc}%)</small>` : ""}</span><span>${rp(i.sub)}</span></div>`).join("");
  $("receipt-body").innerHTML = `
    <div class="r-head"><h3 class="brand-r">oktagon</h3><small>${t.id} • ${t.time}</small><br><small>${t.customer || "Pelanggan Umum"} • ${t.type} • ${t.pay}</small></div>
    <div class="r-items">${items}</div>
    <div class="r-foot">
      <div class="row"><span>Subtotal</span><span>${rp(t.sub ?? t.total)}</span></div>
      <div class="row"><span>Total Diskon</span><span>-${rp(t.disc || 0)}</span></div>
      <div class="row total"><span>Total Bayar</span><span>${rp(t.total)}</span></div>
      <div class="row"><span>Bayar</span><span>${rp(t.paid ?? t.total)}</span></div>
      <div class="row"><span>Kembali</span><b>${rp(t.change || 0)}</b></div>
    </div><p class="r-thanks">Terima kasih atas kunjungan Anda!</p>`;
  toggleModal("m-receipt", 1);
}

function checkout() {
  if (!cart.length) return alert("Keranjang masih kosong!");
  const { sub, disc, total, paid, change } = calcTotal();
  if (paid < total) return alert("Uang pembayaran kurang!");
  const trx = {
    id: "TRX-" + String(history.length + 1).padStart(3, "0"), time: new Date().toLocaleString("id-ID"),
    customer: $("in-customer").value.trim() || "Pelanggan Umum", type: orderType, pay: payMethod, sub, disc, total, paid, change,
    items: cart.map(i => { const r = i.price * i.qty, p = Math.min(100, Math.max(0, i.disc || 0)); return { name: i.name, qty: i.qty, disc: p, sub: r - Math.round(r * p / 100) }; })
  };
  history.unshift(trx); saveHistDB(); clearCart(); showReceipt(trx);
}

function renderHistory() {
  if (!$("h-list")) return;
  $("h-trx").textContent = history.length;
  $("h-inc").textContent = rp(history.reduce((s, h) => s + h.total, 0));
  $("h-list").innerHTML = history.length ? history.map((h, i) => `
    <div class="h-item">
      <div class="row"><b>${h.id} • ${h.customer || "Umum"}</b><b>${rp(h.total)}</b></div>
      <small class="muted">${h.time} • ${h.type} • ${h.pay} • Diskon ${rp(h.disc || 0)}</small>
      <div class="row h-foot">
        <span>${h.items.map(x => typeof x === "string" ? x : `${x.name} (${x.qty}x${x.disc ? `, -${x.disc}%` : ""})`).join(", ")}</span>
        <button class="btn-rep" onclick="showReceipt(history[${i}])">Cetak Struk</button>
      </div>
    </div>`).join("") : `<p class="empty">Belum ada riwayat transaksi.</p>`;
}

function exportCSV() {
  if (!history.length) return alert("Belum ada riwayat untuk diekspor!");
  const head = ["No Transaksi","Waktu","Pelanggan","Tipe","Pembayaran","Items","Subtotal","Total Diskon","Total","Bayar","Kembali"];
  const rows = history.map(h => [
    h.id, `"${h.time}"`, `"${(h.customer || "Umum").replace(/"/g,'""')}"`, h.type, h.pay,
    `"${h.items.map(x => typeof x === "string" ? x : `${x.name} (${x.qty}x${x.disc ? ` -${x.disc}%` : ""})`).join(", ")}"`,
    h.sub ?? h.total, h.disc || 0, h.total, h.paid ?? h.total, h.change || 0
  ].join(","));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([[head.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" }));
  a.download = `laporan-oktagon-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
}

const clearHistory = () => confirm("Kosongkan semua riwayat?") && (history = [], saveHistDB());

$("search")?.addEventListener("input", renderMenu);
renderCats(); renderCart();