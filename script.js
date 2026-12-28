// Ganti dengan firebaseConfig milikmu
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
const histRef = db.collection("pos_oktagon").doc("history");

const $ = id => document.getElementById(id);
const rp = n => "Rp " + n.toLocaleString("id-ID");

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

let menu = [], history = [], cart = [], activeCat = "Semua", orderType = "Dine In", payMethod = "Tunai", editId = null;

const saveMenuDB = () => menuRef.set({ items: menu });
const saveHistDB = () => histRef.set({ items: history });

menuRef.onSnapshot(d => {
  menu = d.exists && d.data().items ? d.data().items : (saveMenuDB(), defaultMenu.map(x => ({ ...x })));
  if (!d.exists) saveMenuDB();
  renderMenu();
  if ($("m-edit").classList.contains("show")) openEdit();
});

histRef.onSnapshot(d => {
  history = d.exists && d.data().items ? d.data().items : [];
  if ($("m-history").classList.contains("show")) openHistory();
});

const togglePanel = f => $("panel-backdrop").classList.toggle("show", $("order-panel").classList.toggle("open", f));
const toggleModal = (id, s) => $(id).classList.toggle("show", !!s);
const closeModals = () => { resetForm(); ["m-edit","m-history","m-receipt"].forEach(id => toggleModal(id, 0)); };
const backdropClose = (e, id) => { if (e.target.id === id) { if (id === "m-edit") resetForm(); toggleModal(id, 0); } };

const calcTotal = () => {
  let sub = 0, disc = 0;
  cart.forEach(i => {
    const raw = i.price * i.qty;
    sub += raw;
    disc += Math.round(raw * Math.min(100, Math.max(0, i.disc || 0)) / 100);
  });
  const total = sub - disc;
  const paid = payMethod === "Tunai" ? (+$("in-pay").value || 0) : total;
  return { sub, disc, total, paid, change: paid - total };
};

// --- MENU ---
function renderCats() {
  $("categories").innerHTML = ["Semua","Makanan","Minuman","Lainnya"].map(c =>
    `<button class="cat-tab ${c === activeCat ? 'active' : ''}" onclick="activeCat='${c}';renderCats();renderMenu()">${c}</button>`
  ).join("");
}

function renderMenu() {
  const q = $("search").value.toLowerCase();
  const list = menu.filter(m => (activeCat === "Semua" || m.cat === activeCat) && m.name.toLowerCase().includes(q));
  $("menu-grid").innerHTML = list.map(m => {
    const c = cart.find(x => x.id === m.id);
    return `
      <div class="card glass ${c ? 'selected' : ''}" onclick="addCart(${m.id})">
        ${c ? `<span class="qty-badge">${c.qty}x</span>` : ""}
        <div class="pill">${m.icon}</div>
        <h4>${m.name}</h4><p>${rp(m.price)}</p>
        <span class="pick-tag">${c ? '+ Tambah Lagi' : '+ Pilih Menu'}</span>
      </div>`;
  }).join("") || `<p class="empty">Menu tidak ditemukan</p>`;
}

// --- EDIT MENU ---
function openEdit() {
  $("edit-list").innerHTML = menu.length ? menu.map(m => `
    <div class="h-item row">
      <div><b>${m.icon} ${m.name}</b><br><small>${m.cat} • ${rp(m.price)}</small></div>
      <div class="flex">
        <button class="btn-edit" onclick="startEdit(${m.id})">Edit</button>
        <button class="btn-del" onclick="delMenu(${m.id})">Hapus</button>
      </div>
    </div>`).join("") : `<p class="empty">Belum ada menu.</p>`;
  toggleModal("m-edit", 1);
}

function startEdit(id) {
  const m = menu.find(x => x.id === id);
  if (!m) return;
  editId = id;
  $("f-name").value = m.name; $("f-cat").value = m.cat; $("f-price").value = m.price; $("f-icon").value = m.icon;
  $("f-submit").textContent = "Simpan Perubahan"; $("f-cancel").style.display = "block";
}

function resetForm() {
  editId = null; $("f-menu").reset();
  $("f-submit").textContent = "+ Tambah Menu"; $("f-cancel").style.display = "none";
}

function saveMenu(e) {
  e.preventDefault();
  const d = { name: $("f-name").value.trim(), cat: $("f-cat").value, price: +$("f-price").value, icon: $("f-icon").value.trim() || "🍽️" };
  if (editId) {
    Object.assign(menu.find(x => x.id === editId) || {}, d);
    const c = cart.find(x => x.id === editId); if (c) Object.assign(c, d);
  } else menu.push({ id: Date.now(), ...d });
  saveMenuDB(); resetForm(); renderCart();
}

function delMenu(id) {
  if (!confirm("Hapus menu ini?")) return;
  if (editId === id) resetForm();
  menu = menu.filter(x => x.id !== id); cart = cart.filter(x => x.id !== id);
  if (!cart.length) togglePanel(false);
  saveMenuDB(); renderCart();
}

function resetDefault() {
  if (!confirm("Kembalikan ke menu bawaan?")) return;
  menu = defaultMenu.map(x => ({ ...x })); cart = [];
  resetForm(); togglePanel(false); saveMenuDB(); renderCart();
}

// --- KERANJANG & DISKON PER ITEM ---
function addCart(id) {
  const c = cart.find(x => x.id === id);
  c ? c.qty++ : cart.push({ ...menu.find(x => x.id === id), qty: 1, disc: 0 });
  if (window.innerWidth > 768) togglePanel(true);
  renderMenu(); renderCart();
}

function qty(id, d) {
  const c = cart.find(x => x.id === id); if (!c) return;
  if ((c.qty += d) <= 0) cart = cart.filter(x => x.id !== id);
  if (!cart.length) togglePanel(false);
  renderMenu(); renderCart();
}

function setDisc(id, v) {
  const i = cart.find(x => x.id === id); if (!i) return;
  i.disc = Math.min(100, Math.max(0, +v || 0));
  const raw = i.price * i.qty, net = raw - Math.round(raw * i.disc / 100);
  const el = $("p-" + id);
  if (el) el.innerHTML = i.disc ? `<span class="price-cut">${rp(raw)}</span>${rp(net)}` : rp(raw);
  updateSummary();
}

function clearCart() {
  cart = []; $("in-pay").value = ""; $("in-customer").value = "";
  togglePanel(false); renderMenu(); renderCart();
}

function renderCart() {
  $("cart-items").innerHTML = cart.length ? cart.map(i => {
    const raw = i.price * i.qty, net = raw - Math.round(raw * (i.disc || 0) / 100);
    return `
      <div class="cart-row">
        <div class="row">
          <div><b>${i.name}</b><br><small id="p-${i.id}">${i.disc ? `<span class="price-cut">${rp(raw)}</span>${rp(net)}` : rp(raw)}</small></div>
          <div class="flex qty"><button onclick="qty(${i.id},-1)">-</button><span>${i.qty}</span><button onclick="qty(${i.id},1)">+</button></div>
        </div>
        <div class="item-disc"><span>Diskon:</span><input type="number" min="0" max="100" value="${i.disc || 0}" oninput="setDisc(${i.id},this.value)"><span>%</span></div>
      </div>`;
  }).join("") : `<p class="empty">Belum ada pesanan</p>`;
  updateSummary();
}

function updateSummary() {
  const { sub, disc, total, paid, change } = calcTotal(), pay = $("in-pay");
  pay.readOnly = payMethod !== "Tunai";
  if (pay.readOnly) pay.value = total || "";
  const t = rp(total), n = cart.reduce((s, i) => s + i.qty, 0);
  $("subtotal").textContent = rp(sub); $("total-disc").textContent = "-" + rp(disc);
  $("total").textContent = $("nav-total").textContent = $("nav-total-m").textContent = t;
  $("nav-count").textContent = $("nav-count-m").textContent = n;
  $("change").textContent = !paid ? "Rp 0" : change >= 0 ? rp(change) : "Kurang " + rp(-change);
}

function setOpt(btn, kind) {
  btn.parentElement.querySelectorAll(".opt").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  if (kind === "type") orderType = btn.textContent;
  else { payMethod = btn.textContent; if (payMethod === "Tunai") $("in-pay").value = ""; updateSummary(); }
}

// --- CHECKOUT, STRUK & RIWAYAT ---
function showReceipt(t) {
  const items = t.items.map(i => typeof i === "string"
    ? `<div class="row"><span>${i}</span></div>`
    : `<div class="row"><span>${i.name} (${i.qty}x)${i.disc ? ` <small>(-${i.disc}%)</small>` : ""}</span><span>${rp(i.sub)}</span></div>`
  ).join("");

  $("receipt-body").innerHTML = `
    <div class="r-head">
      <h3 class="brand-receipt">oktagon</h3>
      <small>${t.id} • ${t.time}</small><br>
      <small>${t.customer || "Pelanggan Umum"} • ${t.type} • ${t.pay}</small>
    </div>
    <div class="r-items">${items}</div>
    <div class="r-foot">
      <div class="row"><span>Subtotal</span><span>${rp(t.sub ?? t.total)}</span></div>
      <div class="row"><span>Total Diskon</span><span>-${rp(t.disc || 0)}</span></div>
      <div class="row total"><span>Total Bayar</span><span>${rp(t.total)}</span></div>
      <div class="row"><span>Bayar</span><span>${rp(t.paid ?? t.total)}</span></div>
      <div class="row"><span>Kembali</span><b>${rp(t.change || 0)}</b></div>
    </div>
    <p class="r-thanks">Terima kasih atas kunjungan Anda!</p>`;
  toggleModal("m-receipt", 1);
}

function checkout() {
  if (!cart.length) return alert("Keranjang masih kosong!");
  const { sub, disc, total, paid, change } = calcTotal();
  if (paid < total) return alert("Uang pembayaran kurang!");

  const trx = {
    id: "TRX-" + String(history.length + 1).padStart(3, "0"),
    time: new Date().toLocaleString("id-ID"),
    customer: $("in-customer").value.trim() || "Pelanggan Umum",
    type: orderType, pay: payMethod, sub, disc, total, paid, change,
    items: cart.map(i => {
      const raw = i.price * i.qty, pct = Math.min(100, Math.max(0, i.disc || 0));
      return { name: i.name, qty: i.qty, disc: pct, sub: raw - Math.round(raw * pct / 100) };
    })
  };
  history.unshift(trx); saveHistDB(); clearCart(); showReceipt(trx);
}

function openHistory() {
  $("h-trx").textContent = history.length;
  $("h-inc").textContent = rp(history.reduce((s, h) => s + h.total, 0));
  $("h-list").innerHTML = history.length ? history.map((h, i) => `
    <div class="h-item">
      <div class="row"><b>${h.id} • ${h.customer || "Umum"}</b><b>${rp(h.total)}</b></div>
      <small>${h.time} • ${h.type} • ${h.pay} • Diskon ${rp(h.disc || 0)}</small>
      <div class="row h-foot">
        <span>${h.items.map(x => typeof x === "string" ? x : `${x.name} (${x.qty}x${x.disc ? `, -${x.disc}%` : ""})`).join(", ")}</span>
        <button class="btn-reprint" onclick="toggleModal('m-history',0);showReceipt(history[${i}])">Cetak Struk</button>
      </div>
    </div>`).join("") : `<p class="empty">Belum ada riwayat.</p>`;
  toggleModal("m-history", 1);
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

function clearHistory() { if (confirm("Kosongkan semua riwayat?")) { history = []; saveHistDB(); } }

$("search").addEventListener("input", renderMenu);
renderCats(); renderCart();