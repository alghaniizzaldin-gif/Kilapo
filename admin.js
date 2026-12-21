(function () {
  const loginSection = document.querySelector("[data-admin-login]");
  const dashboard = document.querySelector("[data-admin-dashboard]");
  const loginForm = document.getElementById("admin-login-form");
  if (!loginSection || !dashboard || !loginForm) return;

  const stages = [
    "Booking diterima",
    "Kendaraan diterima",
    "Cuci tangan & detail",
    "Pengeringan & quality check",
    "Selesai & siap diambil"
  ];
  const sessionKey = "kilapo.admin.session";
  const bookingKey = "kilapo.bookings.v1";

  const readBookings = () => {
    try {
      return JSON.parse(localStorage.getItem(bookingKey) || "[]");
    } catch {
      return [];
    }
  };

  const writeBookings = bookings => localStorage.setItem(bookingKey, JSON.stringify(bookings));
  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const money = value => `Rp ${new Intl.NumberFormat("id-ID").format(Number(value) || 0)}`;

  function showDashboard(show) {
    loginSection.hidden = show;
    dashboard.hidden = !show;
    if (show) render();
  }

  function render() {
    const bookings = readBookings();
    const pending = bookings.filter(item => Number(item.stage) === 0).length;
    const active = bookings.filter(item => Number(item.stage) > 0 && Number(item.stage) < stages.length - 1).length;
    const completed = bookings.filter(item => Number(item.stage) === stages.length - 1).length;
    document.querySelector("[data-admin-stats]").innerHTML = `
      <article><span>Total booking</span><b>${bookings.length}</b></article>
      <article><span>Menunggu</span><b>${pending}</b></article>
      <article><span>Sedang aktif</span><b>${active}</b></article>
      <article><span>Selesai</span><b>${completed}</b></article>
    `;

    const bookingList = document.querySelector("[data-admin-bookings]");
    if (!bookings.length) {
      bookingList.innerHTML = '<p class="empty-history">Belum ada booking tersimpan.</p>';
    } else {
      bookingList.innerHTML = bookings.map((booking, index) => `
        <article class="admin-booking">
          <div><h3>${escapeHtml(booking.model)} · ${escapeHtml(booking.plate)}</h3><p>${escapeHtml(booking.id)} · ${escapeHtml(booking.packageName)} · ${money(booking.price)}</p></div>
          <label><span>Status</span><select data-admin-status="${index}">
            ${stages.map((stage, stageIndex) => `<option value="${stageIndex}" ${Number(booking.stage) === stageIndex ? "selected" : ""}>${escapeHtml(stage)}</option>`).join("")}
          </select></label>
        </article>
      `).join("");
    }

    const customers = [];
    const customerMap = new Map();
    bookings.forEach(booking => {
      const key = booking.phone || booking.name || booking.plate;
      if (!customerMap.has(key)) customerMap.set(key, booking);
    });
    customerMap.forEach(booking => customers.push(booking));
    const customerList = document.querySelector("[data-admin-customers]");
    customerList.innerHTML = customers.length
      ? customers.map(booking => `
        <article class="admin-customer">
          <b>${escapeHtml(booking.name || "Pelanggan")}</b>
          <p>${escapeHtml(booking.phone || "-")} · ${escapeHtml(booking.model)} · ${escapeHtml(booking.plate)}</p>
        </article>
      `).join("")
      : '<p class="empty-history">Belum ada pelanggan tersimpan.</p>';

    bookingList.querySelectorAll("[data-admin-status]").forEach(select => {
      select.addEventListener("change", () => {
        const nextBookings = readBookings();
        const index = Number(select.dataset.adminStatus);
        const stage = Number(select.value);
        const timestamp = new Date().toISOString();
        const history = Array.isArray(nextBookings[index].statusHistory) ? [...nextBookings[index].statusHistory] : [];
        history.push({ stage, title: stages[stage], timestamp });
        nextBookings[index].stage = stage;
        nextBookings[index].statusHistory = history;
        writeBookings(nextBookings);
        render();
      });
    });
  }

  loginForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    const data = new FormData(loginForm);
    const username = String(data.get("username")).trim();
    const password = String(data.get("password"));
    const firebaseEnabled = window.KILAPO_CONFIG && window.KILAPO_CONFIG.firebase.enabled;
    const notice = document.querySelector("[data-admin-login-notice]");

    if (firebaseEnabled) {
      notice.textContent = "Firebase aktif belum memiliki autentikasi UI. Hubungkan Firebase Auth sebelum membuka produksi.";
      return;
    }

    if (username.toLowerCase() !== "admin" || password !== "kilapo") {
      notice.textContent = "Nama atau kata sandi demo tidak sesuai.";
      return;
    }
    sessionStorage.setItem(sessionKey, "demo-admin");
    showDashboard(true);
  });

  document.querySelector("[data-admin-logout]").addEventListener("click", () => {
    sessionStorage.removeItem(sessionKey);
    showDashboard(false);
  });

  showDashboard(sessionStorage.getItem(sessionKey) === "demo-admin");
})();
