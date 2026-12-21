(() => {
  const priceBook = {
    motor: {
      label: "Motor / Maxi / Sport",
      shortLabel: "Motor",
      icon: "🏍",
      packages: [
        { name: "Cuci Cepat Tangan", price: 20000, duration: 25, description: "Bersih harian untuk bodi dan roda.", features: ["Cuci tangan bagian luar", "Lap microfiber", "Estimasi 25 menit"] },
        { name: "Drop & Go Komplit", price: 35000, duration: 35, description: "Paket lengkap untuk motor harian.", featured: true, features: ["Cuci bodi dan roda detail", "Semir ban", "Pilihan titip kunci"] },
        { name: "Kilap Detail & Wax", price: 65000, duration: 60, description: "Finishing ekstra untuk hasil lebih kinclong.", features: ["Cuci komplit", "Wax bodi", "Detail sela motor"] }
      ]
    },
    citycar: {
      label: "City Car / Sedan",
      shortLabel: "City car",
      icon: "🚘",
      packages: [
        { name: "Cuci Cepat Tangan", price: 50000, duration: 40, description: "Bersih harian untuk mobil kecil.", features: ["Cuci bodi dan kaca", "Bersihkan velg", "Estimasi 40 menit"] },
        { name: "Drop & Go Komplit", price: 85000, duration: 60, description: "Perawatan luar dan kabin lebih menyeluruh.", featured: true, features: ["Cuci eksterior detail", "Vakum kabin", "Pilihan titip kunci"] },
        { name: "Kilap Detail & Wax", price: 150000, duration: 90, description: "Finishing dan wax untuk bodi mobil.", features: ["Cuci komplit", "Wax bodi", "Detail interior"] }
      ]
    },
    mpv: {
      label: "MPV / SUV",
      shortLabel: "MPV / SUV",
      icon: "🚙",
      packages: [
        { name: "Cuci Cepat Tangan", price: 65000, duration: 50, description: "Bersih harian untuk kendaraan keluarga.", features: ["Cuci bodi dan kaca", "Bersihkan velg", "Estimasi 50 menit"] },
        { name: "Drop & Go Komplit", price: 110000, duration: 75, description: "Detail ekstra untuk kabin dan eksterior.", featured: true, features: ["Cuci eksterior detail", "Vakum kabin", "Pilihan titip kunci"] },
        { name: "Kilap Detail & Wax", price: 185000, duration: 110, description: "Finishing menyeluruh untuk bodi lebih berkilau.", features: ["Cuci komplit", "Wax bodi", "Detail interior"] }
      ]
    }
  };
  const storageKeys = { bookings: "kilapo.bookings.v1", garage: "kilapo.garage.v1", maintenance: "kilapo.maintenance.v1" };
  const whatsappNumber = (window.KILAPO_CONFIG && window.KILAPO_CONFIG.whatsappNumber) || "";
  const stages = [
    { title: "Booking diterima", detail: "Tiket berhasil dibuat dan jadwal sudah tercatat." },
    { title: "Kendaraan diterima", detail: "Kendaraan check-in dan siap masuk tahap pencucian." },
    { title: "Cuci tangan & detail", detail: "Pengerjaan dilakukan dengan perlengkapan cuci yang sesuai." },
    { title: "Pengeringan & quality check", detail: "Tim melakukan pemeriksaan akhir sebelum kendaraan diambil." },
    { title: "Selesai & siap diambil", detail: "Kendaraan selesai. Tunjukkan tiket saat pengambilan." }
  ];

  const money = amount => `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));

  let toastTimer;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.id = "app-toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 4200);
  }

  function readList(key) {
    const raw = localStorage.getItem(key);
    if (!raw) return [];

    let value;
    try {
      value = JSON.parse(raw);
    } catch (error) {
      if (error instanceof SyntaxError) {
        showToast("Data lokal tidak terbaca. Hapus data situs Kilapo lalu coba lagi.");
        return null;
      }
      throw error;
    }
    if (!Array.isArray(value)) {
      showToast("Format data lokal Kilapo tidak valid. Hapus data situs lalu coba lagi.");
      return null;
    }
    return value;
  }

  function writeList(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function localDateValue(date) {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 10);
  }

  function dateLabel(value) {
    if (!value) return "Tanggal belum ditentukan";
    return new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(`${value}T00:00:00`));
  }

  function bookingId() {
    const random = window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID().replace(/-/g, "").slice(0, 6)
      : Math.random().toString(36).slice(2, 8);
    return `KP-${random.toUpperCase()}`;
  }

  function setCurrentYear() {
    document.querySelectorAll("[data-current-year]").forEach(node => {
      node.textContent = new Date().getFullYear();
    });
  }

  function setupNavigation() {
    const page = document.body.dataset.page;
    const currentLink = document.querySelector(`[data-nav="${page}"]`);
    if (currentLink) currentLink.setAttribute("aria-current", "page");

    const toggle = document.querySelector("[data-menu-toggle]");
    const nav = document.getElementById("primary-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        nav.classList.toggle("is-open", open);
      });
    }
  }

  function renderServiceCard(category, item, index, compact) {
    const features = item.features.map(feature => `<li>${escapeHtml(feature)}</li>`).join("");
    const tag = item.featured ? '<span class="service-tag">Pilihan populer</span>' : "";
    return `
      <article class="service-card${item.featured ? " featured" : ""}">
        <div class="service-card-top"><span class="service-icon" aria-hidden="true">${priceBook[category].icon}</span>${tag}</div>
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.description)}</p>
        ${compact ? "" : `<ul class="service-card-features">${features}</ul>`}
        <div class="service-price-row"><span class="service-price">${money(item.price)} <small>/ sekali cuci</small></span><a class="button ${item.featured ? "button-primary" : "button-light"}" href="booking.html?vehicle=${category}&amp;package=${index}">Pilih paket</a></div>
      </article>
    `;
  }

  function renderFeaturedServices() {
    const target = document.querySelector("[data-featured-services]");
    if (!target) return;
    target.innerHTML = ["motor", "citycar", "mpv"].map(category => {
      const item = priceBook[category].packages[1];
      return renderServiceCard(category, item, 1, true);
    }).join("");
  }

  function setupCampaignCarousel() {
    const carousel = document.querySelector("[data-campaign-carousel]");
    if (!carousel) return;

    const track = carousel.querySelector("[data-campaign-track]");
    const slides = Array.from(track.querySelectorAll("[data-ad-slide]"));
    const dotsContainer = document.querySelector("[data-carousel-dots]");
    const status = document.querySelector("[data-carousel-status]");
    const toggle = document.querySelector("[data-carousel-toggle]");
    const previous = document.querySelector("[data-carousel-prev]");
    const next = document.querySelector("[data-carousel-next]");
    if (!slides.length || !dotsContainer || !status || !toggle || !previous || !next) return;

    let activeIndex = 0;
    let timerId = 0;
    let playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pointerInside = false;
    let focusInside = false;
    let pointerStart = null;
    let suppressClick = false;
    toggle.textContent = playing ? "Jeda tayangan" : "Lanjutkan tayangan";
    toggle.setAttribute("aria-pressed", String(!playing));
    const dots = slides.map((slide, index) => {
      const dot = document.createElement("button");
      dot.className = "carousel-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", `Tampilkan iklan ${index + 1}: ${slide.dataset.adTitle}`);
      dot.setAttribute("aria-pressed", "false");
      dot.addEventListener("click", () => showSlide(index));
      dotsContainer.appendChild(dot);
      return dot;
    });

    function syncTimer() {
      window.clearInterval(timerId);
      timerId = 0;
      if (!playing || pointerInside || focusInside || document.hidden) return;
      timerId = window.setInterval(() => showSlide(activeIndex + 1), 6500);
    }

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;
      track.style.transform = `translateX(-${activeIndex * 100}%)`;
      slides.forEach((slide, slideIndex) => {
        const active = slideIndex === activeIndex;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        slide.inert = !active;
        dots[slideIndex].setAttribute("aria-pressed", String(active));
      });
      status.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")} · ${slides[activeIndex].dataset.adTitle}`;
      syncTimer();
    }

    previous.addEventListener("click", () => showSlide(activeIndex - 1));
    next.addEventListener("click", () => showSlide(activeIndex + 1));
    toggle.addEventListener("click", () => {
      playing = !playing;
      toggle.textContent = playing ? "Jeda tayangan" : "Lanjutkan tayangan";
      toggle.setAttribute("aria-pressed", String(!playing));
      syncTimer();
    });
    carousel.addEventListener("pointerenter", () => {
      pointerInside = true;
      syncTimer();
    });
    carousel.addEventListener("pointerleave", () => {
      pointerInside = false;
      syncTimer();
    });
    carousel.addEventListener("focusin", () => {
      focusInside = true;
      syncTimer();
    });
    carousel.addEventListener("focusout", event => {
      if (!carousel.contains(event.relatedTarget)) {
        focusInside = false;
        syncTimer();
      }
    });
    carousel.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        showSlide(activeIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showSlide(activeIndex + 1);
      }
    });
    carousel.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") pointerStart = event.clientX;
    });
    carousel.addEventListener("pointerup", event => {
      if (pointerStart === null) return;
      const distance = event.clientX - pointerStart;
      pointerStart = null;
      if (Math.abs(distance) > 45) {
        suppressClick = true;
        showSlide(activeIndex + (distance < 0 ? 1 : -1));
        window.setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
    });
    carousel.addEventListener("click", event => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    });
    carousel.addEventListener("pointercancel", () => {
      pointerStart = null;
    });
    document.addEventListener("visibilitychange", syncTimer);
    showSlide(0);
  }

  function setupServiceCatalog() {
    const target = document.querySelector("[data-service-cards]");
    if (!target) return;
    const tabs = Array.from(document.querySelectorAll("[data-service-category]"));

    function render(category) {
      target.innerHTML = priceBook[category].packages.map((item, index) => renderServiceCard(category, item, index, false)).join("");
      tabs.forEach(tab => {
        const active = tab.dataset.serviceCategory === category;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
        tab.tabIndex = active ? 0 : -1;
      });
    }

    tabs.forEach(tab => tab.addEventListener("click", () => render(tab.dataset.serviceCategory)));
    render("motor");
  }

  function setupBooking() {
    const form = document.getElementById("booking-form");
    if (!form) return;

    const vehicle = document.getElementById("vehicle-type");
    const packageSelect = document.getElementById("package-index");
    const lockerSection = document.getElementById("locker-section");
    const lockerButtons = Array.from(document.querySelectorAll("[data-locker]"));
    let selectedLocker = "04";

    const params = new URLSearchParams(window.location.search);
    if (priceBook[params.get("vehicle")]) vehicle.value = params.get("vehicle");
    const queryPackage = params.get("package");
    let preferredPackage = /^[0-2]$/.test(queryPackage || "") ? Number(queryPackage) : 1;

    function renderPackageOptions() {
      const packages = priceBook[vehicle.value].packages;
      const index = packages[preferredPackage] ? preferredPackage : 1;
      packageSelect.innerHTML = packages.map((item, itemIndex) =>
        `<option value="${itemIndex}">${escapeHtml(item.name)} — ${money(item.price)}</option>`
      ).join("");
      packageSelect.value = String(index);
      preferredPackage = index;
      document.querySelector("[data-package-description]").textContent = packages[index].description;
      updateSummary();
    }

    function updateSummary() {
      const packageItem = priceBook[vehicle.value].packages[Number(packageSelect.value)];
      const visit = form.querySelector('input[name="visit"]:checked').value;
      const locker = visit === "drop" ? `#${selectedLocker}` : "Tidak diperlukan";
      document.querySelector("[data-summary-category]").textContent = priceBook[vehicle.value].shortLabel;
      document.querySelector("[data-summary-package]").textContent = packageItem.name;
      document.querySelector("[data-summary-duration]").textContent = `Estimasi ${packageItem.duration} menit`;
      document.querySelector("[data-summary-price]").textContent = money(packageItem.price);
      document.querySelector("[data-summary-total]").textContent = money(packageItem.price);
      document.querySelector("[data-summary-visit]").textContent = visit === "drop" ? "Drop & Go" : "Tunggu di studio";
      document.querySelector("[data-summary-locker]").textContent = locker;
      lockerSection.hidden = visit !== "drop";
      document.querySelectorAll("[data-visit-card]").forEach(card => {
        const radio = card.querySelector("input");
        card.classList.toggle("selected", radio.checked);
      });
      lockerButtons.forEach(button => {
        const active = button.dataset.locker === selectedLocker;
        button.classList.toggle("selected", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }

    vehicle.addEventListener("change", renderPackageOptions);
    packageSelect.addEventListener("change", () => {
      preferredPackage = Number(packageSelect.value);
      updateSummary();
    });
    form.querySelectorAll('input[name="visit"]').forEach(radio => radio.addEventListener("change", updateSummary));
    lockerButtons.forEach(button => button.addEventListener("click", () => {
      selectedLocker = button.dataset.locker;
      updateSummary();
    }));

    const dateInput = document.getElementById("booking-date");
    dateInput.min = localDateValue(new Date());
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const bookings = readList(storageKeys.bookings);
      const garage = readList(storageKeys.garage);
      if (!bookings || !garage) return;

      const data = new FormData(form);
      const selectedPackage = priceBook[data.get("vehicle")].packages[Number(data.get("package"))];
      const plate = String(data.get("plate")).trim().toUpperCase();
      const model = String(data.get("model")).trim();
      const name = String(data.get("name")).trim();
      const phone = String(data.get("phone")).replace(/[^\d+]/g, "").trim();
      if (model.length < 2) {
        showToast("Masukkan merek atau tipe kendaraan yang valid.");
        document.getElementById("vehicle-model").focus();
        return;
      }
      if (!/^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{0,3}$/.test(plate)) {
        showToast("Masukkan nomor polisi dengan format yang valid.");
        document.getElementById("vehicle-plate").focus();
        return;
      }
      if (name.length < 2) {
        showToast("Masukkan nama pelanggan.");
        document.getElementById("customer-name").focus();
        return;
      }
      if (!/^(\+62|62|0)\d{8,13}$/.test(phone)) {
        showToast("Masukkan nomor WhatsApp yang valid.");
        document.getElementById("customer-phone").focus();
        return;
      }
      if (data.get("date") < localDateValue(new Date())) {
        showToast("Tanggal kunjungan tidak boleh sebelum hari ini.");
        dateInput.focus();
        return;
      }
      const createdAt = new Date().toISOString();
      const ticket = {
        id: bookingId(),
        vehicle: data.get("vehicle"),
        model,
        plate,
        name,
        phone,
        packageName: selectedPackage.name,
        price: selectedPackage.price,
        duration: selectedPackage.duration,
        visit: data.get("visit"),
        locker: data.get("visit") === "drop" ? selectedLocker : "",
        date: data.get("date"),
        time: data.get("time"),
        stage: 0,
        createdAt,
        statusHistory: [{ stage: 0, title: stages[0].title, timestamp: createdAt }]
      };

      bookings.unshift(ticket);
      writeList(storageKeys.bookings, bookings.slice(0, 30));
      if (!garage.some(item => item.plate.toUpperCase() === plate)) {
        garage.unshift({ id: ticket.id, vehicle: ticket.vehicle, model, plate });
        writeList(storageKeys.garage, garage);
      }
      window.location.href = `tracking.html?ticket=${encodeURIComponent(ticket.id)}`;
    });

    renderPackageOptions();
  }

  function renderTimeline(booking) {
    const currentStage = Math.max(0, Math.min(Number(booking.stage) || 0, stages.length - 1));
    const history = Array.isArray(booking.statusHistory) ? booking.statusHistory : [];
    return stages.map((stage, index) => {
      const state = index < currentStage ? "is-done" : index === currentStage ? "is-current" : "";
      const statusEntry = history.find(entry => Number(entry.stage) === index);
      const time = statusEntry
        ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(statusEntry.timestamp))
        : index < currentStage ? "Selesai" : index === currentStage ? "Sedang berjalan" : "Menunggu";
      return `<div class="timeline-step ${state}"><span class="timeline-marker">${index < currentStage ? "✓" : index + 1}</span><div><b>${stage.title}</b><p>${stage.detail}</p></div><time>${time}</time></div>`;
    }).join("");
  }

  function setupTracking() {
    const form = document.getElementById("ticket-search");
    if (!form) return;
    const input = document.getElementById("ticket-number");
    const result = document.querySelector("[data-track-results]");
    const notice = document.querySelector("[data-track-notice]");
    let activeBooking = null;
    let sampleTicket = false;

    function findBooking(code) {
      const bookings = readList(storageKeys.bookings);
      if (!bookings) return null;
      return bookings.find(booking => booking.id.toUpperCase() === code.toUpperCase()) || null;
    }

    function openWhatsApp(booking) {
      const text = [
        "Ringkasan Booking Kilapo",
        `ID: ${booking.id}`,
        `Nama: ${booking.name || "-"}`,
        `Kendaraan: ${booking.model} (${booking.plate})`,
        `Paket: ${booking.packageName}`,
        `Total: ${money(Number(booking.price))}`,
        `Jadwal: ${dateLabel(booking.date)} · ${booking.time || "-"}`,
        `Metode: ${booking.visit === "drop" ? "Drop & Go" : "Tunggu di studio"}`
      ].join("\n");
      if (!whatsappNumber) {
        showToast("Nomor WhatsApp bisnis belum dikonfigurasi.");
        return;
      }
      const normalized = whatsappNumber.replace(/[^\d]/g, "");
      window.open(`https://wa.me/${normalized}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    }

    function render(booking, isSample) {
      if (!booking) {
        result.innerHTML = `<div class="empty-state"><span class="empty-icon">◎</span><h2>Tiket belum ditemukan</h2><p>Periksa kode tiket. Untuk melihat contoh alur, coba KP-8492.</p><a class="button button-primary" href="booking.html">Buat booking baru</a></div>`;
        activeBooking = null;
        return;
      }

      activeBooking = booking;
      sampleTicket = isSample;
      const stage = Math.max(0, Math.min(Number(booking.stage) || 0, stages.length - 1));
      const status = stage === stages.length - 1 ? "Siap diambil" : stages[stage].title;
      result.innerHTML = `
        <div class="ticket-result">
          <article class="ticket-main">
            <div class="ticket-banner"><div><small>${isSample ? "TIKET CONTOH" : "TIKET BOOKING"} · ${escapeHtml(booking.id)}</small><h2>${escapeHtml(booking.model)} · ${escapeHtml(booking.plate)}</h2></div><span class="ticket-status">${status}</span></div>
            <div class="ticket-facts">
              <div class="ticket-fact"><small>Paket</small><b>${escapeHtml(booking.packageName)}</b></div>
              <div class="ticket-fact"><small>Jadwal</small><b>${dateLabel(booking.date)} · ${escapeHtml(booking.time || "—")}</b></div>
              <div class="ticket-fact"><small>Total</small><b>${money(Number(booking.price))}</b></div>
            </div>
            <h3 class="timeline-title">Progres pengerjaan</h3>
            <div class="ticket-timeline">${renderTimeline(booking)}</div>
            <div class="ticket-main-actions">
              <button class="button button-primary" type="button" data-advance-ticket ${stage === stages.length - 1 ? "disabled" : ""}>${stage === stages.length - 1 ? "Sudah selesai ✓" : "Simulasikan progres berikutnya →"}</button>
              <a class="button button-light" href="garage.html">Buka garasi</a>
            </div>
          </article>
          <aside class="ticket-side">
            <h3>Ringkasan Drop &amp; Go</h3>
            <div class="locker-visual" aria-hidden="true"><span></span><span></span><span></span><span></span><span class="active"></span><span></span><span></span><span></span><span></span></div>
            <p class="locker-code">${booking.locker ? `Loker #${escapeHtml(booking.locker)}` : "Tunggu di studio"}</p>
            <p>Metode kunjungan: <b>${booking.visit === "drop" ? "Drop & Go" : "Tunggu di studio"}</b>. Informasi ini disimpan di browser yang digunakan untuk booking.</p>
            <a class="button button-dark" href="booking.html">Buat booking lagi</a>
            <button class="button button-light" type="button" data-whatsapp-confirmation>Konfirmasi via WhatsApp</button>
          </aside>
        </div>
      `;
      result.querySelector("[data-advance-ticket]").addEventListener("click", advanceStage);
      const whatsappButton = result.querySelector("[data-whatsapp-confirmation]");
      whatsappButton.addEventListener("click", () => openWhatsApp(booking));
    }

    function advanceStage() {
      if (!activeBooking) return;
      const nextStage = Math.min((Number(activeBooking.stage) || 0) + 1, stages.length - 1);
      const updatedHistory = Array.isArray(activeBooking.statusHistory)
        ? [...activeBooking.statusHistory]
        : [{ stage: 0, title: stages[0].title, timestamp: activeBooking.createdAt || new Date().toISOString() }];
      updatedHistory.push({ stage: nextStage, title: stages[nextStage].title, timestamp: new Date().toISOString() });
      const next = { ...activeBooking, stage: nextStage, statusHistory: updatedHistory };
      if (!sampleTicket) {
        const bookings = readList(storageKeys.bookings);
        if (!bookings) return;
        const index = bookings.findIndex(item => item.id === next.id);
        if (index < 0) {
          notice.textContent = "Tiket tidak lagi tersimpan di browser ini.";
          return;
        }
        bookings[index] = next;
        writeList(storageKeys.bookings, bookings);
      }
      notice.textContent = next.stage === stages.length - 1 ? "Simulasi selesai. Kendaraan siap diambil." : "Progres simulasi berhasil diperbarui.";
      render(next, sampleTicket);
    }

    function search(code) {
      const query = code.trim().toUpperCase();
      if (!query) return;
      notice.textContent = "";
      const booking = findBooking(query);
      if (booking) {
        render(booking, false);
      } else if (query === "KP-8492") {
        render({ id: "KP-8492", model: "Honda Vario 160", plate: "B 4821 KZT", packageName: "Drop & Go Komplit", price: 35000, duration: 35, visit: "drop", locker: "04", date: localDateValue(new Date()), time: "09.00–10.00", stage: 2 }, true);
      } else {
        render(null, false);
      }
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      search(input.value);
    });
    const queryTicket = new URLSearchParams(window.location.search).get("ticket");
    if (queryTicket) {
      input.value = queryTicket;
      search(queryTicket);
    }
  }

  function setupGarage() {
    const list = document.querySelector("[data-garage-list]");
    if (!list) return;
    const historyTarget = document.querySelector("[data-booking-history]");
    const form = document.getElementById("garage-form");
    const formNotice = document.createElement("p");
    formNotice.className = "form-notice";
    formNotice.setAttribute("aria-live", "polite");
    form.appendChild(formNotice);

    function render() {
      const garage = readList(storageKeys.garage);
      const bookings = readList(storageKeys.bookings);
      if (!garage || !bookings) return;
      document.querySelector("[data-garage-count]").textContent = garage.length;

      if (!garage.length) {
        list.innerHTML = '<div class="empty-garage">Belum ada kendaraan tersimpan. Tambahkan kendaraan untuk mulai mengisi garasimu.</div>';
      } else {
        list.innerHTML = garage.map(item => `
          <article class="garage-card">
            <div class="garage-card-top"><span class="vehicle-icon" aria-hidden="true">${priceBook[item.vehicle]?.icon || "🚘"}</span><span class="vehicle-type-pill">${escapeHtml(priceBook[item.vehicle]?.shortLabel || "Kendaraan")}</span></div>
            <h3>${escapeHtml(item.model)}</h3><span class="garage-plate">${escapeHtml(item.plate)}</span>
            <div class="garage-card-bottom"><a class="button button-primary" href="booking.html?vehicle=${encodeURIComponent(item.vehicle)}">Booking kendaraan</a><button class="remove-vehicle" type="button" data-remove-vehicle="${escapeHtml(item.id)}">Hapus</button></div>
          </article>
        `).join("");
      }

      if (!bookings.length) {
        historyTarget.innerHTML = '<div class="empty-history">Belum ada booking tersimpan. Booking demo yang dibuat dari browser ini akan muncul di sini.</div>';
      } else {
        historyTarget.innerHTML = bookings.slice(0, 12).map(booking => `
          <a class="history-item" href="tracking.html?ticket=${encodeURIComponent(booking.id)}">
            <div><h3>${escapeHtml(booking.model)} · ${escapeHtml(booking.plate)}</h3><p>${escapeHtml(booking.packageName)} · ${dateLabel(booking.date)} · ${escapeHtml(booking.time || "")}</p></div>
            <b class="history-price">${money(Number(booking.price))}</b>
            <span class="history-status">${Number(booking.stage) >= stages.length - 1 ? "Selesai" : "Lihat tiket"} · ${escapeHtml(booking.id)}</span>
          </a>
        `).join("");
      }
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const garage = readList(storageKeys.garage);
      if (!garage) return;
      const data = new FormData(form);
      const plate = String(data.get("plate")).trim().toUpperCase();
      if (garage.some(item => item.plate.toUpperCase() === plate)) {
        formNotice.textContent = "Nomor polisi ini sudah ada di garasi.";
        return;
      }
      garage.unshift({ id: bookingId(), model: String(data.get("model")).trim(), plate, vehicle: data.get("vehicle") });
      writeList(storageKeys.garage, garage);
      form.reset();
      formNotice.textContent = "Kendaraan berhasil disimpan di browser ini.";
      render();
    });

    list.addEventListener("click", event => {
      const button = event.target.closest("[data-remove-vehicle]");
      if (!button) return;
      const garage = readList(storageKeys.garage);
      if (!garage) return;
      const updated = garage.filter(item => item.id !== button.dataset.removeVehicle);
      writeList(storageKeys.garage, updated);
      render();
    });
    render();
  }

  function setupVehicleTools() {
    const fuelForm = document.querySelector("[data-fuel-calculator]");
    const maintenanceForm = document.querySelector("[data-maintenance-form]");
    const maintenanceList = document.querySelector("[data-maintenance-list]");

    if (fuelForm) {
      const result = document.querySelector("[data-fuel-result]");
      fuelForm.addEventListener("submit", event => {
        event.preventDefault();
        result.hidden = true;
        result.textContent = "";
        if (!fuelForm.reportValidity()) return;

        const formData = new FormData(fuelForm);
        const distance = Number(formData.get("distance"));
        const efficiency = Number(formData.get("efficiency"));
        const price = Number(formData.get("price"));
        if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(efficiency) || efficiency <= 0 || !Number.isFinite(price) || price <= 0) {
          showToast("Periksa kembali jarak, efisiensi, dan harga BBM.");
          return;
        }

        const fuelNeeded = distance / efficiency;
        const estimatedCost = Math.round(fuelNeeded * price);
        if (!Number.isFinite(fuelNeeded) || !Number.isFinite(estimatedCost)) {
          showToast("Nilai terlalu besar untuk dihitung. Periksa kembali data perjalanan.");
          return;
        }
        const fuelLabel = Number(fuelNeeded.toFixed(1)).toLocaleString("id-ID", { maximumFractionDigits: 1 });
        result.textContent = `Perkiraan kebutuhan ${fuelLabel} liter BBM, dengan biaya sekitar ${money(estimatedCost)}.`;
        result.hidden = false;
      });
    }

    if (!maintenanceForm || !maintenanceList) return;

    const feedback = document.querySelector("[data-maintenance-feedback]");
    const dateInput = maintenanceForm.elements.date;
    dateInput.min = localDateValue(new Date());

    function saveReminders(reminders) {
      try {
        writeList(storageKeys.maintenance, reminders);
      } catch (error) {
        if (error && (error.name === "QuotaExceededError" || error.name === "SecurityError")) {
          showToast("Pengingat tidak dapat disimpan. Periksa ruang penyimpanan atau pengaturan browser.");
          return false;
        }
        throw error;
      }
      return true;
    }

    function isValidReminder(reminder) {
      if (!reminder || typeof reminder.id !== "string" || typeof reminder.vehicle !== "string" || typeof reminder.task !== "string" || typeof reminder.date !== "string") {
        return false;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(reminder.date)) return false;
      const date = new Date(`${reminder.date}T00:00:00`);
      return Number.isFinite(date.getTime())
        && date.getFullYear() === Number(reminder.date.slice(0, 4))
        && date.getMonth() + 1 === Number(reminder.date.slice(5, 7))
        && date.getDate() === Number(reminder.date.slice(8, 10));
    }

    function renderReminders() {
      const reminders = readList(storageKeys.maintenance);
      if (!reminders) return;

      const validReminders = reminders.filter(isValidReminder);
      if (validReminders.length !== reminders.length) {
        feedback.textContent = "Sebagian catatan tidak valid dan tidak ditampilkan.";
      }
      validReminders.sort((first, second) => first.date.localeCompare(second.date));

      if (!validReminders.length) {
        maintenanceList.innerHTML = '<li class="empty-reminder">Belum ada pengingat. Tambahkan jadwal perawatan di atas.</li>';
        return;
      }

      const today = localDateValue(new Date());
      maintenanceList.innerHTML = validReminders.map(reminder => {
        const dayDifference = Math.round(
          (new Date(`${reminder.date}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000
        );
        const status = dayDifference < 0 ? "Lewat jadwal" : dayDifference === 0 ? "Hari ini" : "Mendatang";
        const statusClass = dayDifference < 0 ? " reminder-status-overdue" : "";
        return `
          <li class="reminder-item">
            <div class="reminder-copy">
              <strong>${escapeHtml(reminder.task)}</strong>
              <span>${escapeHtml(reminder.vehicle)} · ${dateLabel(reminder.date)}</span>
            </div>
            <span class="reminder-status${statusClass}">${status}</span>
            <button class="remove-reminder" type="button" data-remove-reminder="${escapeHtml(reminder.id)}" aria-label="Hapus pengingat ${escapeHtml(reminder.task)} untuk ${escapeHtml(reminder.vehicle)}">Hapus</button>
          </li>
        `;
      }).join("");
    }

    maintenanceForm.addEventListener("submit", event => {
      event.preventDefault();
      if (!maintenanceForm.reportValidity()) return;

      const reminders = readList(storageKeys.maintenance);
      if (!reminders) return;
      const formData = new FormData(maintenanceForm);
      const reminder = {
        id: `RM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        vehicle: String(formData.get("vehicle")).trim(),
        task: String(formData.get("task")).trim(),
        date: String(formData.get("date"))
      };
      if (!reminder.vehicle || !reminder.task) {
        feedback.textContent = "Isi nama kendaraan dan perawatan yang ingin diingat.";
        return;
      }

      reminders.push(reminder);
      if (!saveReminders(reminders)) return;
      maintenanceForm.reset();
      dateInput.min = localDateValue(new Date());
      feedback.textContent = "Pengingat berhasil disimpan di browser ini.";
      renderReminders();
    });

    maintenanceList.addEventListener("click", event => {
      const button = event.target.closest("[data-remove-reminder]");
      if (!button) return;

      const reminders = readList(storageKeys.maintenance);
      if (!reminders) return;
      const updatedReminders = reminders.filter(reminder => !reminder || reminder.id !== button.dataset.removeReminder);
      if (!saveReminders(updatedReminders)) return;
      feedback.textContent = "Pengingat dihapus.";
      renderReminders();
    });

    renderReminders();
  }

  function setupRoadsideHelp() {
    const form = document.querySelector("[data-roadside-form]");
    const cityList = document.querySelector("[data-branch-city-list]");
    const result = document.querySelector("[data-roadside-result]");
    const summary = document.querySelector("[data-roadside-summary]");
    if (!form || !cityList || !result || !summary) return;

    const citySelect = form.querySelector('[name="city"]');
    const cities = Array.from(citySelect.options)
      .map(option => option.value)
      .filter(Boolean);
    cityList.innerHTML = cities.map(city => `<li>${escapeHtml(city)}</li>`).join("");

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const formData = new FormData(form);
      const details = String(formData.get("details")).trim();
      if (!details) {
        form.querySelector('[name="details"]').setCustomValidity("Ceritakan kendala kendaraan secara singkat.");
        form.reportValidity();
        form.querySelector('[name="details"]').setCustomValidity("");
        return;
      }

      summary.value = [
        "KILAPO — DRAFT BANTUAN MOGOK (BELUM TERKIRIM)",
        `Kota: ${String(formData.get("city"))}`,
        `Kendaraan: ${String(formData.get("vehicle"))}`,
        `Kendala: ${String(formData.get("issue"))}`,
        `Gejala: ${details}`
      ].join("\n");
      result.hidden = false;
    });
  }

  setCurrentYear();
  setupNavigation();
  renderFeaturedServices();
  setupCampaignCarousel();
  setupServiceCatalog();
  setupBooking();
  setupTracking();
  setupGarage();
  setupVehicleTools();
  setupRoadsideHelp();
})();
