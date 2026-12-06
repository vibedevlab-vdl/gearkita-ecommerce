(() => {
  'use strict';

  const GK = (window.GK = window.GK || {
    user: null,
    csrf: '',
    products: [],
    settings: {},
    categories: [],
    favorites: [],
    notifications: [],
  });

  const publicMedia = v => String(v).startsWith('public-') ? 'api/index.php?action=public.media&id='+encodeURIComponent(v) : 'public/media/'+encodeURIComponent(v||'camera.jpg');
  const CART_KEY = 'gearkita_cart_v1';

  const statusLabels = {
    pending_payment: 'Menunggu Pembayaran',
    confirmed: 'Dikonfirmasi',
    preparing: 'Sedang Disiapkan',
    ready: 'Siap Diambil / Dikirim',
    active: 'Sedang Disewa',
    returned: 'Dikembalikan',
    inspection: 'Pemeriksaan Kondisi',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
    disputed: 'Dalam Penanganan Sengketa',
    processing: 'Sedang Diproses',
    packed: 'Dikemas',
    shipped: 'Dalam Pengiriman',
    delivered: 'Diterima',
    submitted: 'Diajukan',
    scheduled: 'Jadwal Dikonfirmasi',
    received: 'Alat Diterima',
    diagnosing: 'Sedang Didiagnosis',
    awaiting_approval: 'Menunggu Persetujuan Estimasi',
    approved: 'Estimasi Disetujui',
    repairing: 'Sedang Diperbaiki',
    testing: 'Uji Fungsi (QC)',
    rejected: 'Estimasi Ditolak',
    unpaid: 'Belum Dibayar',
    pending: 'Menunggu Verifikasi Petugas',
    paid: 'Lunas',
    refunded: 'Dana Dikembalikan',
    none: 'Tidak Ada',
    requested: 'Refund Diajukan',
    processed: 'Refund Selesai',
    held: 'Ditahan Sementara',
    partially_refunded: 'Dikembalikan Sebagian',
  };

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function money(val) {
    return 'Rp' + new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(val) || 0);
  }

  function formatDate(val) {
    if (!val) return '—';
    try {
      const normalized = String(val).includes('T')
        ? String(val)
        : String(val).length === 10
          ? `${val}T00:00:00+08:00`
          : String(val).replace(' ', 'T');
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Makassar',
      }).format(new Date(normalized));
    } catch {
      return String(val);
    }
  }

  function todayWita() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(new Date());
  }

  function statusText(code) {
    return statusLabels[code] || code || '—';
  }

  function statusBadgeClass(code) {
    if (['paid', 'completed', 'verified', 'approved', 'delivered'].includes(code)) return 'badge green';
    if (['cancelled', 'rejected', 'disputed'].includes(code)) return 'badge gray';
    return 'badge';
  }

  function toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const item = document.createElement('div');
    item.className = `toast ${type === 'error' ? 'error' : type === 'info' ? 'info' : ''}`.trim();
    item.textContent = message;
    container.appendChild(item);
    setTimeout(() => {
      item.classList.add('toast-out');
      setTimeout(() => {
        item.remove();
      }, 220);
    }, 4000);
  }

  async function api(action, payload, query) {
    const isPost = payload !== undefined && payload !== null;
    const params = new URLSearchParams({ action });
    if (query && typeof query === 'object') {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== '') {
          params.set(k, String(v));
        }
      }
    }

    const headers = {};
    let body;
    if (isPost) {
      headers['X-CSRF-Token'] = GK.csrf || '';
      if (payload instanceof FormData) {
        body = payload;
      } else {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(payload);
      }
    }

    const res = await fetch(`api/index.php?${params.toString()}`, {
      method: isPost ? 'POST' : 'GET',
      headers,
      body,
      credentials: 'same-origin',
    });

    const raw = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Respons server tidak dapat dibaca. Silakan muat ulang halaman.');
    }

    if (parsed?.data && typeof parsed.data === 'object' && typeof parsed.data.csrf === 'string') {
      GK.csrf = parsed.data.csrf;
    }

    if (!res.ok || !parsed?.ok) {
      const err = new Error(parsed?.error || 'Permintaan belum dapat diproses.');
      err.code = parsed?.code || 'ERROR';
      err.status = res.status;
      throw err;
    }

    return parsed.data;
  }

  async function upload(kind, file, orderId = '') {
    if (!file || !(file instanceof File) || file.size === 0) {
      throw new Error('Pilih file gambar terlebih dahulu.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Ukuran gambar maksimal 5 MB.');
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      throw new Error('Format gambar harus JPEG, PNG, atau WebP.');
    }
    const fd = new FormData();
    fd.append('kind', kind);
    fd.append('file', file);
    if (orderId) fd.append('orderId', orderId);
    const data = await api('upload', fd);
    return data.uploadId;
  }

  function calcInclusiveDays(startDate, endDate) {
    if (!startDate || !endDate) return 1;
    const s = new Date(`${startDate}T00:00:00`);
    const e = new Date(`${endDate}T00:00:00`);
    const diff = Math.round((e - s) / 86400000) + 1;
    return diff > 0 ? diff : 1;
  }

  function getProduct(productId) {
    return (GK.products || []).find((p) => p.id === productId) || null;
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item) => item && typeof item.productId === 'string' && getProduct(item.productId));
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
    updateCartBadge();
  }

  function updateCartBadge() {
    const items = getCart();
    const totalCount = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(totalCount);
      el.hidden = totalCount <= 0;
    });
  }

  function makeIdempotencyKey(prefix = 'gk') {
    const rand = Math.random().toString(36).slice(2, 10);
    return `${prefix}-${Date.now()}-${rand}`;
  }

  // Expose shared helper for admin.js and storefront scripts
  window.GearKita = {
    api,
    upload,
    toast,
    money,
    formatDate,
    getCart,
    saveCart,
    updateCartBadge,
  };

  // 1. Product Detail & Availability
  function initProductDetail() {
    const mainImg = document.querySelector('.detail-image > img');
    document.querySelectorAll('.thumbnail[data-image]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mainImg && btn.dataset.image) {
          mainImg.src = btn.dataset.image;
        }
      });
    });

    const reviewBox = document.querySelector('[data-product-reviews]');
    if (reviewBox) {
      const productId = reviewBox.dataset.productReviews;
      api('reviews', undefined, { productId })
        .then((reviews) => {
          if (!Array.isArray(reviews) || reviews.length === 0) {
            reviewBox.innerHTML = '<p class="muted">Belum ada ulasan pelanggan untuk gear ini. Ulasan hanya dapat dikirim dari pesanan yang telah selesai.</p>';
            return;
          }
          reviewBox.innerHTML = reviews
            .map(
              (r) => `<article class="review-item">
                <div class="review-stars" aria-label="Rating ${Number(r.rating)} dari 5">${'★'.repeat(Number(r.rating) || 5)}${'☆'.repeat(Math.max(0, 5 - (Number(r.rating) || 5)))}</div>
                <strong>${esc(r.name || 'Pelanggan Terverifikasi')}</strong> · <small>${esc(formatDate(r.createdAt))}</small>
                <p>${esc(r.comment)}</p>
              </article>`
            )
            .join('');
        })
        .catch(() => {
          reviewBox.innerHTML = '<p class="muted">Ulasan belum dapat dimuat saat ini.</p>';
        });
    }

    const form = document.getElementById('product-form');
    if (!form) return;

    const productId = form.dataset.productId;
    const kind = form.dataset.kind;
    const checkBtn = document.getElementById('check-availability');
    const checkBtnText = document.getElementById('check-btn-text');
    const resultEl = document.getElementById('availability-result');
    let isAvailabilityOpen = false;

    const packagePills = form.querySelectorAll('.rental-package-pill');
    const otherDurationSelect = document.getElementById('rental-other-duration');
    const packageInput = document.getElementById('rental-package-input');
    const durationInput = document.getElementById('rental-duration-hours');
    const customDaysWrap = document.getElementById('custom-days-wrap');
    const customDaysInput = document.getElementById('custom-days-input');
    const startDateInput = document.getElementById('rental-start-date');
    const startTimeSelect = document.getElementById('rental-start-time');
    const endDateInput = document.getElementById('rental-end-date');
    const endTimeInput = document.getElementById('rental-end-time');
    const displayStart = document.getElementById('schedule-display-start');
    const displayEnd = document.getElementById('schedule-display-end');

    function calcRentalRate(basePrice, pkg, hours, days) {
      const prod = getProduct(productId);
      const rates = prod?.rentalRates || {};
      const p = Number(basePrice) || 0;
      if (pkg === '6h' || hours === 6) {
        const pr = rates['6h']?.price || Math.round(p * 0.50);
        return { price: pr, label: '6 Jam', unit: '/ 6 jam' };
      }
      if (pkg === '12h' || hours === 12) {
        const pr = rates['12h']?.price || Math.round(p * 0.70);
        return { price: pr, label: '12 Jam', unit: '/ 12 jam' };
      }
      if (pkg === '18h' || hours === 18) {
        const pr = rates['18h']?.price || Math.round(p * 0.85);
        return { price: pr, label: '18 Jam', unit: '/ 18 jam' };
      }
      if (pkg === '24h' || hours === 24) {
        const pr = rates['24h']?.price || p;
        return { price: pr, label: '1 Hari (24 Jam)', unit: '/ 1 hari' };
      }
      if (pkg === '2d' || hours === 48) {
        const pr = rates['2d']?.price || (p * 2);
        return { price: pr, label: '2 Hari', unit: '/ 2 hari' };
      }
      if (pkg === 'custom' || hours > 48) {
        const d = Math.max(3, Number(days) || 3);
        const perDay = rates['custom']?.price || p;
        return { price: perDay * d, label: `${d} Hari`, unit: `/ ${d} hari` };
      }
      return { price: p, label: '1 Hari (24 Jam)', unit: '/ 1 hari' };
    }

    function updateRentalSchedule() {
      if (kind !== 'rental' || !startDateInput || !startTimeSelect) return;
      const sDate = startDateInput.value || todayWita();
      const sTime = startTimeSelect.value || '09:00';
      let durHours = parseInt(durationInput?.value || '24', 10);
      const selectedPkg = packageInput?.value || '24h';
      const prod = getProduct(productId);
      const basePrice = prod ? Number(prod.price) : 0;
      const deposit = prod ? Number(prod.deposit) : 0;
      const customHintEl = document.getElementById('custom-days-rate-hint');
      if (customHintEl) {
        const customPerDay = Number(prod?.rentalRates?.custom?.price || prod?.rentalRates?.['24h']?.price || basePrice);
        customHintEl.textContent = `Tarif sewa (>2 hari): ${money(customPerDay)} / hari.`;
      }

      let days = 1;
      if (selectedPkg === 'custom') {
        days = Math.max(3, parseInt(customDaysInput?.value || '3', 10) || 3);
        durHours = days * 24;
        if (durationInput) durationInput.value = String(durHours);
      }

      // Auto update harga yang ditampilkan secara real-time
      const rate = calcRentalRate(basePrice, selectedPkg, durHours, days);
      const priceDisplayAmount = document.getElementById('price-display-amount');
      const priceDisplayUnit = document.getElementById('price-display-unit');
      const priceDisplayMuted = document.getElementById('price-display-muted');
      if (priceDisplayAmount) priceDisplayAmount.textContent = money(rate.price);
      if (priceDisplayUnit) priceDisplayUnit.textContent = rate.unit;
      if (priceDisplayMuted) priceDisplayMuted.textContent = `Tarif paket sewa ${rate.label}. Titipan deposit: ${money(deposit)}`;

      const livePkgName = document.getElementById('live-pkg-name');
      const livePkgPrice = document.getElementById('live-pkg-price');
      const liveDepositPrice = document.getElementById('live-deposit-price');
      const liveDurationText = document.getElementById('live-duration-text');
      if (livePkgName) livePkgName.textContent = rate.label;
      if (livePkgPrice) livePkgPrice.textContent = money(rate.price);
      if (liveDepositPrice) liveDepositPrice.textContent = money(deposit);
      if (liveDurationText) liveDurationText.textContent = `Durasi: ${rate.label}`;

      const bookingSubmitText = document.getElementById('booking-submit-text');
      if (bookingSubmitText) {
        bookingSubmitText.textContent = `Tambah ke keranjang sewa — ${money(rate.price)}`;
      }

      const [y, m, d] = sDate.split('-').map(Number);
      const [hh, mm] = sTime.split(':').map(Number);
      const startDt = new Date(y, m - 1, d, hh, mm, 0);
      const endDt = new Date(startDt.getTime() + durHours * 3600 * 1000);

      const endYear = endDt.getFullYear();
      const endMonth = String(endDt.getMonth() + 1).padStart(2, '0');
      const endDay = String(endDt.getDate()).padStart(2, '0');
      const endHour = String(endDt.getHours()).padStart(2, '0');
      const endMinute = String(endDt.getMinutes()).padStart(2, '0');

      const endDateStr = `${endYear}-${endMonth}-${endDay}`;
      const endTimeStr = `${endHour}:${endMinute}`;

      if (endDateInput) endDateInput.value = endDateStr;
      if (endTimeInput) endTimeInput.value = endTimeStr;

      if (displayStart) {
        displayStart.textContent = `${formatDate(sDate)}, ${sTime} WITA`;
      }
      if (displayEnd) {
        displayEnd.textContent = `${formatDate(endDateStr)}, ${endTimeStr} WITA`;
      }
    }

    if (packagePills && packagePills.length > 0) {
      packagePills.forEach((pill) => {
        pill.addEventListener('click', () => {
          packagePills.forEach((p) => {
            p.classList.remove('is-selected');
            p.setAttribute('aria-checked', 'false');
          });
          pill.classList.add('is-selected');
          pill.setAttribute('aria-checked', 'true');
          if (otherDurationSelect) {
            otherDurationSelect.value = '';
            otherDurationSelect.classList.remove('is-active');
          }
          const pkg = pill.dataset.package;
          const hours = parseInt(pill.dataset.hours || '24', 10);
          if (packageInput) packageInput.value = pkg;
          if (durationInput) durationInput.value = String(hours);

          if (customDaysWrap) {
            customDaysWrap.style.display = pkg === 'custom' ? 'block' : 'none';
          }
          updateRentalSchedule();
          if (isAvailabilityOpen) {
            checkProductAvailability();
          }
        });
      });
    }

    if (otherDurationSelect) {
      otherDurationSelect.addEventListener('change', () => {
        const val = otherDurationSelect.value;
        if (!val) return;
        packagePills.forEach((p) => {
          p.classList.remove('is-selected');
          p.setAttribute('aria-checked', 'false');
        });
        otherDurationSelect.classList.add('is-active');
        const selOpt = otherDurationSelect.selectedOptions ? otherDurationSelect.selectedOptions[0] : null;
        const hours = parseInt(selOpt?.dataset.hours || (val === 'custom' ? '72' : '24'), 10);
        if (packageInput) packageInput.value = val;
        if (durationInput) durationInput.value = String(hours);

        if (customDaysWrap) {
          customDaysWrap.style.display = val === 'custom' ? 'block' : 'none';
        }
        updateRentalSchedule();
        if (isAvailabilityOpen) {
          checkProductAvailability();
        }
      });
    }

    if (startDateInput) {
      startDateInput.addEventListener('change', () => {
        updateRentalSchedule();
        if (isAvailabilityOpen) {
          checkProductAvailability();
        }
      });
    }
    if (startTimeSelect) {
      startTimeSelect.addEventListener('change', () => {
        updateRentalSchedule();
        if (isAvailabilityOpen) {
          checkProductAvailability();
        }
      });
    }
    if (customDaysInput) {
      const handleCustomDays = () => {
        updateRentalSchedule();
        if (isAvailabilityOpen) {
          checkProductAvailability();
        }
      };
      customDaysInput.addEventListener('input', handleCustomDays);
      customDaysInput.addEventListener('change', handleCustomDays);
    }

    if (kind === 'rental') {
      updateRentalSchedule();
    }

    async function checkProductAvailability() {
      if (kind !== 'rental' || !resultEl) return null;
      const fd = new FormData(form);
      const startDate = String(startDateInput?.value || fd.get('startDate') || '');
      const endDate = String(endDateInput?.value || fd.get('endDate') || startDate);
      const pkg = String(packageInput?.value || fd.get('package') || '24h');
      const startTime = String(startTimeSelect?.value || fd.get('startTime') || '09:00');
      const endTime = String(endTimeInput?.value || fd.get('endTime') || '15:00');
      const durationHours = parseInt(String(durationInput?.value || fd.get('durationHours') || '24'), 10);
      const quantity = Math.max(1, Number(fd.get('quantity') || 1));

      resultEl.innerHTML = '<div class="notice">Memeriksa ketersediaan jadwal unit…</div>';
      try {
        const res = await api('availability', undefined, {
          productId,
          startDate,
          endDate,
          package: pkg,
          startTime,
          endTime,
          durationHours,
          quantity,
        });
        const toneClass = res.available ? 'notice-success' : 'notice-warning';
        resultEl.innerHTML = `<div class="notice ${toneClass}" style="margin:12px 0 16px;border-radius:10px;padding:12px 14px;">
          <strong style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:6px;">
            <span>${res.available ? '✓' : '⚠'}</span>
            <span>${esc(res.message)}</span>
          </strong>
          <div style="font-size:11px;line-height:1.6;color:var(--ink);">
            <div>Paket: <strong>${esc(res.packageName || pkg)}</strong> · Unit siap: <strong>${Number(res.availableUnits)} unit</strong></div>
            <div style="color:var(--theme-muted);font-size:10px;">${esc(formatDate(startDate))} ${esc(res.startTime || startTime)} – ${esc(formatDate(endDate))} ${esc(res.endTime || endTime)} WITA</div>
            <div style="margin-top:6px;padding-top:6px;border-top:1px dashed color-mix(in srgb, currentColor 18%, transparent);display:flex;justify-content:space-between;align-items:center;">
              <span>Biaya Sewa (${Number(quantity)} unit):</span>
              <strong style="color:var(--orange);font-size:13px;">${money(res.subtotal)}</strong>
            </div>
            <div style="font-size:10px;color:var(--theme-muted);display:flex;justify-content:space-between;">
              <span>Titipan Deposit (Refunable):</span>
              <span>${money(res.deposit)}</span>
            </div>
          </div>
        </div>`;
        return res;
      } catch (err) {
        resultEl.innerHTML = `<div class="notice notice-warning" style="margin:12px 0 16px;border-radius:10px;padding:12px 14px;"><strong>Jadwal sewa belum dapat digunakan</strong><p style="margin:4px 0 0;font-size:11px">${esc(err.message)}</p></div>`;
        return null;
      }
    }

    if (checkBtn) {
      checkBtn.addEventListener('click', async () => {
        if (isAvailabilityOpen) {
          isAvailabilityOpen = false;
          if (resultEl) resultEl.style.display = 'none';
          checkBtn.classList.remove('is-open');
          if (checkBtnText) checkBtnText.textContent = 'Cek Ketersediaan';
        } else {
          isAvailabilityOpen = true;
          if (resultEl) resultEl.style.display = 'block';
          checkBtn.classList.add('is-open');
          if (checkBtnText) checkBtnText.textContent = 'Tutup Info Ketersediaan';
          await checkProductAvailability();
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const quantity = Math.max(1, parseInt(String(fd.get('quantity') || '1'), 10) || 1);
      const product = getProduct(productId);
      if (!product) {
        toast('Produk tidak ditemukan.', 'error');
        return;
      }

      if (kind === 'rental') {
        const startDate = String(startDateInput?.value || fd.get('startDate') || '');
        const endDate = String(endDateInput?.value || fd.get('endDate') || startDate);
        const pkg = String(packageInput?.value || fd.get('package') || '24h');
        const startTime = String(startTimeSelect?.value || fd.get('startTime') || '09:00');
        const endTime = String(endTimeInput?.value || fd.get('endTime') || '15:00');
        const durationHours = parseInt(String(durationInput?.value || fd.get('durationHours') || '24'), 10);

        const avail = await checkProductAvailability();
        if (!avail || !avail.available) {
          isAvailabilityOpen = true;
          if (resultEl) resultEl.style.display = 'block';
          checkBtn?.classList.add('is-open');
          if (checkBtnText) checkBtnText.textContent = 'Tutup Info Ketersediaan';
          toast(avail?.message || 'Pilih rentang jadwal sewa yang tersedia terlebih dahulu.', 'error');
          return;
        }
        const items = getCart();
        const existingIdx = items.findIndex((i) => i.productId === productId && i.kind === 'rental');
        const entry = {
          productId,
          kind: 'rental',
          quantity,
          startDate,
          endDate,
          package: pkg,
          packageName: avail.packageName || pkg,
          startTime: avail.startTime || startTime,
          endTime: avail.endTime || endTime,
          durationHours: Number(avail.durationHours || durationHours),
          days: avail.days || 1,
          unitPrice: avail.unitPrice || 0,
        };
        if (existingIdx >= 0) {
          items[existingIdx] = entry;
        } else {
          items.push(entry);
        }
        saveCart(items);
        toast(`${product.name} ditambahkan ke keranjang rental.`);
        window.location.href = 'index.php?page=cart&type=rental';
      } else {
        if (quantity > Number(product.stock || 0)) {
          toast(`Stok tersedia hanya ${product.stock} unit.`, 'error');
          return;
        }
        const items = getCart();
        const existingIdx = items.findIndex((i) => i.productId === productId && i.kind === 'sale');
        if (existingIdx >= 0) {
          items[existingIdx].quantity = Math.min(Number(product.stock || 20), items[existingIdx].quantity + quantity);
        } else {
          items.push({
            productId,
            kind: 'sale',
            quantity,
          });
        }
        saveCart(items);
        toast(`${product.name} ditambahkan ke keranjang belanja.`);
        window.location.href = 'index.php?page=cart&type=sale';
      }
    });
  }

  // 2. Cart & Checkout
  function initCartAndCheckout() {
    const cartContainer = document.getElementById('cart-items');
    if (!cartContainer) return;

    const type = cartContainer.dataset.type === 'sale' ? 'sale' : 'rental';
    const isCheckout = cartContainer.dataset.checkout === 'true';
    const summaryContainer = document.querySelector('#cart-summary [data-summary]');
    const checkoutForm = document.getElementById('checkout-form');
    const promoInput = document.getElementById('checkout-promo-input');
    const applyPromoBtn = document.getElementById('apply-promo-btn');
    const promoFeedback = document.getElementById('promo-feedback');
    let appliedPromo = null;
    let currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);

    // Muat daftar item yang dibagikan lewat parameter ?shared=id:qty,... jika keranjang kosong
    const sharedParam = new URLSearchParams(window.location.search).get('shared');
    if (sharedParam) {
      const currentCart = getCart();
      if (!currentCart.some((i) => i.kind === type)) {
        const todayStr = todayWita();
        const sharedEntries = [];
        for (const pair of sharedParam.split(',')) {
          const [pidRaw, qtyRaw] = pair.split(':');
          const p = getProduct(decodeURIComponent(pidRaw || ''));
          if (p && p.kind === type) {
            const q = Math.max(1, Math.min(20, parseInt(qtyRaw || '1', 10) || 1));
            sharedEntries.push(
              type === 'rental'
                ? { productId: p.id, kind: 'rental', quantity: q, startDate: todayStr, endDate: todayStr, package: '24h', packageName: '24 Jam (1 Hari)', startTime: '09:00', endTime: '09:00', durationHours: 24, days: 1 }
                : { productId: p.id, kind: 'sale', quantity: q }
            );
          }
        }
        if (sharedEntries.length) {
          saveCart([...currentCart, ...sharedEntries]);
          toast('Daftar perlengkapan dari tautan yang dibagikan telah dimuat.', 'info');
        }
      }
    }

    function renderCartView() {
      const allItems = getCart();
      const items = allItems.filter((i) => i.kind === type);

      if (items.length === 0) {
        cartContainer.innerHTML = `<div class="empty-state">
          <h2>Keranjang ${type === 'sale' ? 'belanja' : 'rental'} masih kosong</h2>
          <p>Pilih perlengkapan ${type === 'sale' ? 'yang ingin kamu miliki' : 'beserta tanggal sewa'} dari katalog terlebih dahulu.</p>
          <a class="button" href="index.php?page=${type === 'sale' ? 'sale' : 'rental'}">Jelajahi katalog ${type === 'sale' ? 'produk' : 'rental'}</a>
        </div>`;
        if (summaryContainer) {
          summaryContainer.innerHTML = `<div class="summary-line"><span>Subtotal</span><strong>Rp0</strong></div>`;
        }
        if (checkoutForm) {
          const btn = checkoutForm.querySelector('button[type="submit"], button:not([type])');
          if (btn) btn.disabled = true;
        }
        return;
      }

      function getRentalItemRate(prod, item) {
        const rates = prod?.rentalRates || {};
        const base = Number(rates['24h']?.price || prod?.price || 0);
        const pkg = item.package || '';
        const dur = Number(item.durationHours) || 0;
        const days = item.days || calcInclusiveDays(item.startDate, item.endDate);
        if (pkg === '6h' || (pkg === '' && dur === 6)) return Number(rates['6h']?.price || Math.round(base * 0.50));
        if (pkg === '12h' || (pkg === '' && dur === 12)) return Number(rates['12h']?.price || Math.round(base * 0.70));
        if (pkg === '18h' || (pkg === '' && dur === 18)) return Number(rates['18h']?.price || Math.round(base * 0.85));
        if (pkg === '24h' || (pkg === '' && (dur === 24 || (dur === 0 && days === 1)))) return base;
        if (pkg === '2d' || (pkg === '' && (dur === 48 || (dur === 0 && days === 2)))) return Number(rates['2d']?.price || (base * 2));
        if (pkg === 'custom' || days > 2 || dur > 48) {
          const d = Math.max(3, Number(days) || 3);
          const perDay = Number(rates['custom']?.price || base);
          return perDay * d;
        }
        return days > 0 ? base * days : base;
      }

      let subtotal = 0;
      let depositTotal = 0;

      cartContainer.innerHTML = items
        .map((item) => {
          const p = getProduct(item.productId);
          if (!p) return '';
          const qty = Math.max(1, Number(item.quantity) || 1);
          const days = type === 'rental' ? calcInclusiveDays(item.startDate, item.endDate) : 1;
          const unitRate = type === 'rental' ? getRentalItemRate(p, item) : Number(p.price);
          const linePrice = unitRate * qty;
          const lineDeposit = type === 'rental' ? Number(p.deposit || 0) * qty : 0;
          subtotal += linePrice;
          depositTotal += lineDeposit;

          const packageDisplay = item.packageName || (item.durationHours ? `${item.durationHours} Jam` : `${days} Hari`);
          const timeDisplay = (item.startTime && item.endTime) ? `${item.startTime} – ${item.endTime} WITA` : '';

          return `<article class="cart-item" data-cart-product="${esc(p.id)}">
            <img src="${publicMedia(p.image)}" alt="${esc(p.name)}">
            <div class="cart-item-body">
              <h3><a href="index.php?page=product&id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>
              <p>${esc(p.brand || p.category)} · ${money(p.price)} / ${type === 'sale' ? 'produk' : 'hari'}</p>
              ${
                type === 'rental'
                  ? `<p>Paket: <strong>${esc(packageDisplay)}</strong>${timeDisplay ? ` · Jam: <strong>${esc(timeDisplay)}</strong>` : ''}</p>
                     <p>Jadwal: <strong>${esc(formatDate(item.startDate))} – ${esc(formatDate(item.endDate))}</strong> (${days} hari) · Deposit: ${money(lineDeposit)}</p>
                     <p style="font-size:10px;color:var(--orange);margin-top:2px;">Keterlambatan pengembalian melebihi jadwal akan dikenakan charge langsung di toko.</p>
                     ${
                       !isCheckout
                         ? `<div class="form-row" style="margin-top:8px">
                              <label style="margin:0;font-size:10px">Ambil<input type="date" data-cart-start="${esc(p.id)}" value="${esc(item.startDate)}" min="${todayWita()}" style="padding:6px;font-size:11px"></label>
                              <label style="margin:0;font-size:10px">Kembali<input type="date" data-cart-end="${esc(p.id)}" value="${esc(item.endDate)}" min="${esc(item.startDate)}" style="padding:6px;font-size:11px"></label>
                            </div>`
                         : ''
                     }`
                  : `<p>Stok tersedia: ${Number(p.stock)} produk</p>`
              }
              <div class="cart-item-bottom">
                <label>Jumlah: <input type="number" min="1" max="${type === 'sale' ? Math.max(1, Number(p.stock)) : 20}" value="${qty}" data-cart-qty="${esc(p.id)}" ${isCheckout ? 'readonly' : ''}></label>
                <strong>${money(linePrice)}</strong>
              </div>
              <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px;padding-top:6px;border-top:1px dashed var(--line);">
                <button type="button" class="cart-share-btn" data-share-product="${esc(p.id)}" data-share-title="${esc(p.name)}" data-share-url="index.php?page=product&id=${encodeURIComponent(p.id)}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
                  Bagikan link gear
                </button>
              </div>
            </div>
            ${!isCheckout ? `<button type="button" class="cart-remove" data-cart-remove="${esc(p.id)}" aria-label="Hapus ${esc(p.name)}">Hapus</button>` : ''}
          </article>`;
        })
        .join('');

      if (summaryContainer) {
        let discount = 0;
        if (appliedPromo) {
          discount = appliedPromo.kind === 'fixed'
            ? Math.min(subtotal, Number(appliedPromo.discount || 0))
            : Math.min(subtotal, Math.round(subtotal * Number(appliedPromo.discount || 0) / 100));
        }
        const netSubtotal = Math.max(0, subtotal - discount);
        const total = netSubtotal + depositTotal;
        summaryContainer.innerHTML = `
          <div class="summary-line"><span>Subtotal ${type === 'sale' ? 'produk' : 'sewa'}</span><strong>${money(subtotal)}</strong></div>
          ${discount > 0 ? `<div class="summary-line discount"><span>Promo (${esc(appliedPromo.code)})</span><strong>-${money(discount)}</strong></div>` : ''}
          ${
            type === 'rental'
              ? `<div class="summary-line"><span>Deposit titipan (dikembalikan setelah inspeksi)</span><strong>${money(depositTotal)}</strong></div>`
              : ''
          }
          <div class="summary-line total"><span>Total tagihan</span><strong>${money(total)}</strong></div>
        `;
      }
    }

    if (applyPromoBtn && promoInput) {
      applyPromoBtn.addEventListener('click', async () => {
        const code = promoInput.value.trim().toUpperCase();
        promoInput.value = code;
        if (!code) {
          appliedPromo = null;
          if (promoFeedback) promoFeedback.textContent = 'Kode promo dibatalkan.';
          currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);
          renderCartView();
          return;
        }
        try {
          const promos = await api('promos');
          const match = (Array.isArray(promos) ? promos : []).find(
            (pr) => String(pr.code || '').toUpperCase() === code && (!pr.appliesTo || pr.appliesTo === 'all' || pr.appliesTo === type)
          );
          if (!match) {
            appliedPromo = null;
            if (promoFeedback) promoFeedback.textContent = 'Kode promo tidak valid, kedaluwarsa, atau tidak berlaku untuk layanan ini.';
            renderCartView();
            return;
          }
          appliedPromo = match;
          if (promoFeedback) {
            promoFeedback.textContent = `Promo ${match.code} diterapkan (${match.kind === 'fixed' ? money(match.discount) : `${match.discount}%`} potongan).`;
          }
          currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);
          renderCartView();
        } catch (err) {
          if (promoFeedback) promoFeedback.textContent = err.message;
        }
      });
    }

    cartContainer.addEventListener('change', async (e) => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const allItems = getCart();

      if (target.dataset.cartQty) {
        const pid = target.dataset.cartQty;
        const qty = Math.max(1, parseInt(target.value, 10) || 1);
        const item = allItems.find((i) => i.productId === pid && i.kind === type);
        if (item) {
          item.quantity = qty;
          saveCart(allItems);
          currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);
          renderCartView();
        }
      } else if (target.dataset.cartStart || target.dataset.cartEnd) {
        const pid = target.dataset.cartStart || target.dataset.cartEnd;
        const item = allItems.find((i) => i.productId === pid && i.kind === 'rental');
        if (item) {
          const startInput = cartContainer.querySelector(`[data-cart-start="${CSS.escape(pid)}"]`);
          const endInput = cartContainer.querySelector(`[data-cart-end="${CSS.escape(pid)}"]`);
          const newStart = startInput ? startInput.value : item.startDate;
          const newEnd = endInput ? endInput.value : item.endDate;
          const newDays = calcInclusiveDays(newStart, newEnd);
          const inferredPkg = newDays === 1 ? '24h' : newDays === 2 ? '2d' : 'custom';
          try {
            const avail = await api('availability', undefined, {
              productId: pid,
              startDate: newStart,
              endDate: newEnd,
              package: inferredPkg,
              quantity: item.quantity,
            });
            if (!avail.available) {
              toast(avail.message || 'Unit tidak cukup pada tanggal tersebut.', 'error');
              renderCartView();
              return;
            }
            item.startDate = avail.startDate || newStart;
            item.endDate = avail.endDate || newEnd;
            item.days = avail.days || newDays;
            item.package = avail.package || inferredPkg;
            item.packageName = avail.packageName || `${item.days} Hari`;
            item.durationHours = avail.durationHours || (item.days * 24);
            delete item.startTime;
            delete item.endTime;
            saveCart(allItems);
            currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);
            toast('Tanggal dan tarif sewa diperbarui.');
            renderCartView();
          } catch (err) {
            toast(err.message, 'error');
            renderCartView();
          }
        }
      }
    });

    cartContainer.addEventListener('click', (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-cart-remove]') : null;
      if (!btn) return;
      const pid = btn.getAttribute('data-cart-remove');
      const remaining = getCart().filter((i) => !(i.productId === pid && i.kind === type));
      saveCart(remaining);
      currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);
      toast('Item dihapus dari keranjang.', 'info');
      renderCartView();
    });

    if (checkoutForm) {
      checkoutForm.addEventListener('input', () => {
        currentIdempotencyKey = makeIdempotencyKey(`chk-${type}`);
      });

      checkoutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = checkoutForm.querySelector('.form-error');
        if (errBox) errBox.textContent = '';

        const allItems = getCart();
        const items = allItems.filter((i) => i.kind === type);
        if (items.length === 0) {
          if (errBox) errBox.textContent = 'Keranjang kosong. Tambahkan perlengkapan terlebih dahulu.';
          return;
        }

        const fd = new FormData(checkoutForm);
        const delivery = String(fd.get('delivery') || 'pickup');
        const address = String(fd.get('address') || '').trim();
        const promoCode = (appliedPromo?.code || String(fd.get('promoCode') || '').trim()).toUpperCase();
        const note = String(fd.get('note') || '').trim();
        const consent = fd.get('consent') === 'on';

        if (delivery === 'delivery' && address.length < 10) {
          if (errBox) errBox.textContent = 'Masukkan alamat lengkap (minimal 10 karakter) untuk pengiriman.';
          return;
        }

        const submitBtn = checkoutForm.querySelector('button');
        if (submitBtn) submitBtn.disabled = true;

        try {
          const order = await api('checkout.create', {
            type,
            items: items.map((i) => ({
              productId: i.productId,
              quantity: Number(i.quantity) || 1,
              ...(type === 'rental' ? {
                startDate: i.startDate,
                endDate: i.endDate,
                package: i.package || '24h',
                ...(i.startTime ? { startTime: i.startTime, endTime: i.endTime } : {}),
                durationHours: Number(i.durationHours) || (calcInclusiveDays(i.startDate, i.endDate) * 24),
              } : {}),
            })),
            delivery,
            address,
            promoCode,
            note,
            consent,
            idempotencyKey: currentIdempotencyKey,
          });
          // Clear only items of this transaction type
          saveCart(allItems.filter((i) => i.kind !== type));
          toast(`Pesanan ${order.id} berhasil dibuat.`);
          window.location.href = `index.php?page=order&id=${encodeURIComponent(order.id)}`;
        } catch (err) {
          if (errBox) errBox.textContent = err.message;
          toast(err.message, 'error');
          if (submitBtn && GK.user?.verificationStatus === 'verified') {
            submitBtn.disabled = false;
          }
        }
      });
    }

    renderCartView();
  }

  // 3. Auth, Demo Login, Password Toggle & Logout
  function initAuth() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = btn.parentElement?.querySelector('input');
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Sembunyikan' : 'Tampilkan';
      });
    });

    const authForm = document.getElementById('auth-form');
    if (authForm) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errBox = authForm.querySelector('.form-error');
        if (errBox) errBox.textContent = '';
        const action = authForm.dataset.action || 'auth.login';
        const nextPage = authForm.dataset.next || 'account';
        const nextId = authForm.dataset.nextId || '';
        const fd = new FormData(authForm);
        const payload = Object.fromEntries(fd.entries());
        const submitBtn = authForm.querySelector('button[type="submit"], button:not([type])');
        if (submitBtn) submitBtn.disabled = true;

        try {
          const res = await api(action, payload);
          GK.user = res.user;
          toast(action === 'auth.register' ? 'Akun berhasil dibuat.' : 'Berhasil masuk.');
          const targetPage = res.user?.role && res.user.role !== 'customer' && nextPage === 'account' ? 'admin' : nextPage;
          const url = new URL('index.php', window.location.href);
          url.searchParams.set('page', targetPage);
          if (nextId) url.searchParams.set('id', nextId);
          window.location.href = url.pathname + url.search;
        } catch (err) {
          if (errBox) errBox.textContent = err.message;
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }

    document.querySelectorAll('[data-demo-login]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const email = btn.getAttribute('data-demo-login');
        if (!email) return;
        btn.disabled = true;
        try {
          const res = await api('auth.login', { email, password: 'GearKita!2026' });
          GK.user = res.user;
          const nextPage = authForm?.dataset.next || (res.user?.role !== 'customer' ? 'admin' : 'account');
          const nextId = authForm?.dataset.nextId || '';
          const url = new URL('index.php', window.location.href);
          url.searchParams.set('page', res.user?.role !== 'customer' && nextPage === 'account' ? 'admin' : nextPage);
          if (nextId) url.searchParams.set('id', nextId);
          window.location.href = url.pathname + url.search;
        } catch (err) {
          toast(err.message, 'error');
          btn.disabled = false;
        }
      });
    });

    document.querySelectorAll('[data-logout]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api('auth.logout', {});
          window.location.href = 'index.php?page=login';
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  }

  // 4. Service Request Form
  function initServiceForm() {
    const form = document.getElementById('service-form');
    if (!form) return;
    let idempotencyKey = makeIdempotencyKey('srv');
    form.addEventListener('input', () => {
      idempotencyKey = makeIdempotencyKey('srv');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = form.querySelector('.form-error');
      if (errBox) errBox.textContent = '';
      const fd = new FormData(form);
      const submitBtn = form.querySelector('button[type="submit"], button:not([type])');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const order = await api('service.create', {
          serviceProductId: String(fd.get('serviceProductId') || ''),
          device: String(fd.get('device') || '').trim(),
          brand: String(fd.get('brand') || '').trim(),
          model: String(fd.get('model') || '').trim(),
          complaint: String(fd.get('complaint') || '').trim(),
          accessories: String(fd.get('accessories') || '').trim(),
          appointment: String(fd.get('appointment') || '').trim(),
          diagnosisConsent: fd.get('diagnosisConsent') === 'on',
          idempotencyKey,
        });
        toast(`Tiket servis ${order.id} berhasil diajukan.`);
        window.location.href = `index.php?page=service-tracking&id=${encodeURIComponent(order.id)}`;
      } catch (err) {
        if (errBox) errBox.textContent = err.message;
        if (submitBtn && GK.user?.verificationStatus === 'verified') submitBtn.disabled = false;
      }
    });
  }

  // 5. Orders List & History
  function initOrdersList() {
    const listEl = document.getElementById('orders-list');
    if (!listEl) return;

    const tabs = document.querySelectorAll('#order-tabs [data-order-filter]');
    let activeFilter = listEl.dataset.history === 'true' ? 'history' : 'all';
    let orders = [];

    function syncTabState() {
      tabs.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.orderFilter === activeFilter);
      });
    }

    function renderList() {
      const filtered = orders.filter((o) => {
        if (activeFilter === 'history') {
          return ['completed', 'cancelled', 'returned', 'rejected'].includes(o.status);
        }
        if (activeFilter === 'all') return true;
        return o.type === activeFilter;
      });

      if (filtered.length === 0) {
        listEl.className = '';
        listEl.innerHTML = `<div class="empty-state">
          <h2>Belum ada pesanan pada kategori ini</h2>
          <p>Mulai sewa perlengkapan, belanja produk, atau ajukan servis dari katalog ${esc(GK.settings?.shopName || 'toko')}.</p>
          <a class="button" href="index.php?page=categories">Jelajahi katalog</a>
        </div>`;
        return;
      }

      listEl.className = '';
      listEl.innerHTML = filtered
        .map((o) => {
          const isService = o.type === 'service';
          const isRental = o.type === 'rental';
          const firstItem = o.items?.[0];
          const title = isService
            ? `${o.service?.device || 'Perangkat'} — ${o.service?.brand || ''} ${o.service?.model || ''}`.trim()
            : firstItem?.name || `Pesanan ${o.id}`;
          const extraCount = (o.items?.length || 0) > 1 ? ` (+${o.items.length - 1} item lainnya)` : '';
          const thumb = firstItem?.image || 'camera.jpg';
          const detailPage = isService ? 'service-tracking' : 'order';

          return `<article class="order-card">
            <div class="order-card-header">
              <div>
                <strong>${esc(o.id)}</strong> · <span>${esc(isRental ? 'RENTAL' : isService ? 'SERVICE' : 'PEMBELIAN')}</span> · <small>${esc(formatDate(o.createdAt))}</small>
              </div>
              <div>
                <span class="${statusBadgeClass(o.status)}">${esc(statusText(o.status))}</span>
                <span class="${statusBadgeClass(o.paymentStatus)}">${esc(statusText(o.paymentStatus))}</span>
              </div>
            </div>
            <div class="order-card-main">
              <img src="${publicMedia(thumb)}" alt="${esc(title)}">
              <div>
                <h3>${esc(title + extraCount)}</h3>
                ${
                  isRental
                    ? `<p>Periode sewa: <strong>${esc(formatDate(o.startDate))} – ${esc(formatDate(o.endDate))}</strong> · Deposit: ${money(o.deposit)}</p>`
                    : isService
                      ? `<p>Keluhan: ${esc(o.service?.complaint || '—')} · Jadwal usulan: ${esc(formatDate(o.service?.appointment))}</p>`
                      : `<p>Metode: ${o.delivery === 'delivery' ? 'Pengiriman' : 'Ambil di toko'}${o.trackingNumber ? ` · Resi: ${esc(o.trackingNumber)}` : ''}</p>`
                }
              </div>
              <strong>${money(o.total)}</strong>
            </div>
            <div class="order-card-footer">
              <span>${esc(o.events?.[o.events.length - 1]?.note || 'Klik detail untuk melihat tahapan lengkap.')}</span>
              <div class="action-row">
                ${
                  isRental
                    ? `<a class="button button-outline" href="index.php?page=tracking&id=${encodeURIComponent(o.id)}">Pelacakan</a>
                       <a class="button button-outline" href="index.php?page=handover&id=${encodeURIComponent(o.id)}">Serah terima</a>`
                    : isService
                      ? `<a class="button button-outline" href="index.php?page=estimate&id=${encodeURIComponent(o.id)}">Estimasi</a>`
                      : `<a class="button button-outline" href="index.php?page=tracking&id=${encodeURIComponent(o.id)}">Lacak kirim</a>`
                }
                ${
                  o.status === 'completed' && firstItem
                    ? `<a class="button button-outline" href="index.php?page=reviews&orderId=${encodeURIComponent(o.id)}&productId=${encodeURIComponent(firstItem.productId)}">Ulas gear</a>`
                    : ''
                }
                <a class="button" href="index.php?page=${detailPage}&id=${encodeURIComponent(o.id)}">Lihat detail</a>
              </div>
            </div>
          </article>`;
        })
        .join('');
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.orderFilter || 'all';
        syncTabState();
        renderList();
      });
    });

    syncTabState();
    api('orders')
      .then((data) => {
        orders = Array.isArray(data) ? data : [];
        renderList();
      })
      .catch((err) => {
        listEl.className = '';
        listEl.innerHTML = `<div class="empty-state"><h2>Pesanan belum dapat dimuat</h2><p>${esc(err.message)}</p></div>`;
      });
  }

  // 6. Order Detail & Lifecycle Screens (P12-P16, P22, P27-P29)
  function initOrderDetail() {
    const container = document.getElementById('order-detail');
    if (!container) return;

    let orderId = container.dataset.orderId || '';
    const currentView = container.dataset.view || 'order';

    async function loadOrder() {
      container.className = 'loading-state';
      container.textContent = 'Memuat detail pesanan…';
      try {
        let order;
        let allOrders = [];
        if (!orderId) {
          allOrders = await api('orders');
          if (!Array.isArray(allOrders) || allOrders.length === 0) {
            container.className = '';
            container.innerHTML = `<div class="empty-state">
              <h2>Belum ada pesanan</h2>
              <p>Buat pesanan rental, pembelian, atau pengajuan servis untuk memantau progres di halaman ini.</p>
              <a class="button" href="index.php?page=categories">Mulai jelajahi katalog</a>
            </div>`;
            return;
          }
          const wantService = ['service-tracking', 'estimate', 'service-results'].includes(currentView);
          const wantRental = ['handover', 'return', 'extension'].includes(currentView);
          order =
            allOrders.find((o) => (wantService ? o.type === 'service' : wantRental ? o.type === 'rental' : true)) ||
            allOrders[0];
          orderId = order.id;
        } else {
          order = await api('order', undefined, { id: orderId });
        }
        renderOrderDetail(order, allOrders);
      } catch (err) {
        container.className = '';
        container.innerHTML = `<div class="empty-state">
          <h2>Pesanan tidak ditemukan</h2>
          <p>${esc(err.message)}</p>
          <a class="button" href="index.php?page=orders">Kembali ke daftar pesanan</a>
        </div>`;
      }
    }

    function renderOrderDetail(o, allOrders = []) {
      container.className = '';
      const isRental = o.type === 'rental';
      const isService = o.type === 'service';
      const isSale = o.type === 'sale';

      const viewTabs = isRental
        ? [
            ['order', 'Ringkasan & Pembayaran'],
            ['tracking', 'Persiapan & Pengambilan'],
            ['handover', 'Bukti Serah Terima'],
            ['extension', 'Masa Sewa & Perpanjangan'],
            ['return', 'Pengembalian & Inspeksi'],
          ]
        : isService
          ? [
              ['service-tracking', 'Pelacakan Tiket Servis'],
              ['estimate', 'Persetujuan Estimasi'],
              ['service-results', 'Hasil & Garansi'],
            ]
          : [
              ['order', 'Ringkasan & Pembayaran'],
              ['tracking', 'Pelacakan Pengiriman'],
            ];

      const switcherHtml =
        allOrders.length > 1
          ? `<div class="panel" style="padding:14px 18px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <span>Pilih pesanan untuk ditampilkan:</span>
              <select id="order-switcher" style="max-width:320px">
                ${allOrders
                  .map(
                    (item) =>
                      `<option value="${esc(item.id)}" ${item.id === o.id ? 'selected' : ''}>${esc(item.id)} — ${esc(statusText(item.status))}</option>`
                  )
                  .join('')}
              </select>
            </div>`
          : '';

      const checklistText =
        typeof o.handoverChecklist === 'string'
          ? o.handoverChecklist
          : Array.isArray(o.handoverChecklist)
            ? o.handoverChecklist.join(', ')
            : '';

      const canPay =
        (o.paymentStatus === 'unpaid' || (o.extension?.status === 'approved' && o.extension?.paymentStatus === 'unpaid')) &&
        !['cancelled', 'completed', 'rejected', 'returned'].includes(o.status) &&
        (!isService || o.service?.estimateStatus === 'approved');

      const canCancel =
        o.paymentStatus === 'unpaid' && ['pending_payment', 'submitted', 'scheduled'].includes(o.status);

      const canDecideEstimate =
        isService && o.status === 'awaiting_approval' && o.service?.estimateStatus === 'pending';

      const canRequestExtension =
        isRental &&
        o.paymentStatus === 'paid' &&
        ['confirmed', 'preparing', 'ready', 'active'].includes(o.status) &&
        o.extension?.status !== 'pending';

      const bankName = GK.settings?.bankName || 'Rekening dikonfirmasi manual oleh staf';
      const bankAccount = GK.settings?.bankAccount || 'Hubungi petugas untuk nomor rekening';
      const bankHolder = GK.settings?.bankHolder || GK.settings?.shopName || 'GearKita';

      container.innerHTML = `
        ${switcherHtml}
        <div class="order-heading">
          <div>
            <span class="eyebrow">${esc(isRental ? 'PESANAN RENTAL' : isService ? 'TIKET JASA SERVICE' : 'PESANAN PEMBELIAN')}</span>
            <h1>${esc(o.id)}</h1>
            <p>Dibuat pada ${esc(formatDate(o.createdAt))} · Pelanggan: ${esc(o.customerName)}</p>
          </div>
          <div class="action-row">
            <span class="${statusBadgeClass(o.status)}">${esc(statusText(o.status))}</span>
            <span class="${statusBadgeClass(o.paymentStatus)}">Pembayaran: ${esc(statusText(o.paymentStatus))}</span>
          </div>
        </div>

        <div class="tabs">
          ${viewTabs
            .map(
              ([pageKey, label]) =>
                `<a class="${currentView === pageKey ? 'active' : ''}" href="index.php?page=${encodeURIComponent(pageKey)}&id=${encodeURIComponent(o.id)}">${esc(label)}</a>`
            )
            .join('')}
        </div>

        <div class="order-detail-layout">
          <div>
            ${
              isService
                ? `<div class="panel">
                    <h2>Detail perangkat & diagnosis servis</h2>
                    <div class="order-data">
                      <div><small>Perangkat</small><strong>${esc(o.service?.device || '—')}</strong></div>
                      <div><small>Merek / Model</small><strong>${esc(`${o.service?.brand || ''} ${o.service?.model || ''}`.trim() || '—')}</strong></div>
                      <div><small>Usulan jadwal penyerahan</small><strong>${esc(formatDate(o.service?.appointment))}</strong></div>
                      <div><small>Teknisi penanggung jawab</small><strong>${esc(o.service?.technicianName || 'Menunggu penugasan tim')}</strong></div>
                      <div><small>Kelengkapan dititipkan</small><strong>${esc(o.service?.accessories || 'Tidak ada catatan tambahan')}</strong></div>
                      <div><small>Status estimasi</small><strong>${esc(statusText(o.service?.estimateStatus || 'none'))} (Versi ${Number(o.service?.estimateVersion || 0)})</strong></div>
                    </div>
                    <div class="notice" style="margin-top:18px">
                      <strong>Keluhan awal pelanggan</strong>
                      <p>${esc(o.service?.complaint || '—')}</p>
                    </div>
                    <div class="notice ${o.service?.diagnosis ? 'notice-success' : ''}">
                      <strong>Hasil diagnosis teknisi & estimasi biaya</strong>
                      <p>${esc(o.service?.diagnosis || 'Teknisi belum menerbitkan hasil diagnosis dan estimasi biaya perbaikan.')}</p>
                      ${
                        Number(o.service?.estimate || 0) > 0
                          ? `<p>Estimasi biaya perbaikan: <strong>${money(o.service.estimate)}</strong></p>`
                          : ''
                      }
                    </div>
                    ${
                      canDecideEstimate
                        ? `<div class="panel" style="background:#fff9f4;border-color:#ffd6ba;margin-top:16px">
                            <h3>Keputusan estimasi servis (P28)</h3>
                            <p>Perbaikan berbiaya hanya dikerjakan apabila kamu menyetujui estimasi terbaru ini.</p>
                            <div class="action-row">
                              <button type="button" class="button" data-estimate-decision="approve">Setujui estimasi & lanjutkan perbaikan</button>
                              <button type="button" class="button button-outline" data-estimate-decision="reject">Tolak estimasi & minta pengembalian alat</button>
                            </div>
                          </div>`
                        : ''
                    }
                    ${
                      currentView === 'service-results' || ['ready', 'completed'].includes(o.status)
                        ? `<div class="notice">
                            <strong>Hasil servis & ketentuan garansi pekerjaan (P29)</strong>
                            <p>Status pekerjaan: <strong>${esc(statusText(o.status))}</strong>. Pemeriksaan fungsi dilakukan sebelum serah terima kembali. Garansi pekerjaan mengikuti komponen dan tindakan yang tercatat pada tiket ini.</p>
                          </div>`
                        : ''
                    }
                  </div>`
                : `<div class="panel">
                    <h2>Daftar perlengkapan</h2>
                    ${(o.items || [])
                      .map(
                        (item) => `<div class="order-items-mini">
                          <img src="${publicMedia(item.image)}" alt="${esc(item.name)}">
                          <div>
                            <strong><a href="index.php?page=product&id=${encodeURIComponent(item.productId)}">${esc(item.name)}</a></strong>
                            <p>${Number(item.quantity)} unit × ${money(item.price)}${
                              isRental
                                ? ` (${item.package === '6h' ? '6 Jam' : item.package === '12h' ? '12 Jam' : item.package === '18h' ? '18 Jam' : `${Number(item.days || 1)} hari`} · ${esc(formatDate(item.startDate))} – ${esc(formatDate(item.endDate))})`
                                : ''
                            }</p>
                          </div>
                          <span>${money(Number(item.price) * Number(item.quantity))}</span>
                        </div>`
                      )
                      .join('')}
                    <div class="order-data" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
                      <div><small>Metode penyerahan</small><strong>${o.delivery === 'delivery' ? 'Pengiriman ke alamat' : 'Ambil di lokasi toko'}</strong></div>
                      <div><small>Lokasi / alamat</small><strong>${esc(o.address || GK.settings?.address || ('Ambil di gerai '+(GK.settings?.shopName||'toko')))}</strong></div>
                      ${
                        isRental
                          ? `<div><small>Periode sewa</small><strong>${esc(formatDate(o.startDate))} – ${esc(formatDate(o.endDate))}</strong></div>
                             <div><small>Jam operasional pickup</small><strong>${esc(GK.settings?.pickupHours || '09.00–17.00 WITA')}</strong></div>`
                          : `<div><small>Nomor resi / pengiriman</small><strong>${esc(o.trackingNumber || 'Belum diterbitkan petugas')}</strong></div>`
                      }
                      <div><small>Catatan pesanan</small><strong>${esc(o.note || 'Tidak ada catatan')}</strong></div>
                    </div>
                  </div>`
            }

            ${
              isRental
                ? `<div class="panel">
                    <h2>Bukti serah terima, kondisi unit & pengembalian (P14–P16)</h2>
                    <div class="order-data">
                      <div><small>Checklist kelengkapan & kondisi</small><strong>${esc(checklistText || 'Dicatat petugas saat pengambilan dan pengembalian unit.')}</strong></div>
                      <div><small>Status deposit titipan</small><strong>${esc(statusText(o.depositStatus || 'unpaid'))} (${money(o.deposit)})</strong></div>
                    </div>
                    ${
                      Array.isArray(o.uploadIds) && o.uploadIds.length > 0
                        ? `<p style="margin-top:14px"><strong>Dokumentasi foto kondisi yang tercatat:</strong></p>
                           <div class="action-row">
                             ${o.uploadIds
                               .map(
                                 (uid, idx) =>
                                   `<a class="button button-outline" href="api/index.php?action=document&id=${encodeURIComponent(uid)}" target="_blank" rel="noopener">Lihat foto dokumentasi #${idx + 1}</a>`
                               )
                               .join('')}
                           </div>`
                        : '<p class="muted" style="margin-top:12px">Belum ada foto serah terima yang diunggah pada pesanan ini.</p>'
                    }
                    ${
                      o.extension
                        ? `<div class="notice" style="margin-top:16px">
                            <strong>Permintaan perpanjangan sewa (P15)</strong>
                            <p>Usulan tanggal kembali baru: <strong>${esc(formatDate(o.extension.endDate))}</strong> · Status: <strong>${esc(statusText(o.extension.status))}</strong>${
                              o.extension.additionalAmount ? ` · Tambahan biaya: ${money(o.extension.additionalAmount)} · Pembayaran tambahan: ${esc(statusText(o.extension.paymentStatus))}` : ''
                            }${o.extension.reason ? ` · Catatan: ${esc(o.extension.reason)}` : ''}</p>
                          </div>`
                        : ''
                    }
                    ${
                      canRequestExtension
                        ? `<form id="extension-form" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
                            <h3>Ajukan perpanjangan tanggal kembali (P15)</h3>
                            <p class="field-hint">Perpanjangan tidak aktif otomatis; sistem memeriksa ketersediaan kalender unit dan memerlukan persetujuan tim.</p>
                            <div class="form-row">
                              <label>Tanggal kembali baru<input type="date" name="endDate" required min="${esc(o.endDate || todayWita())}"></label>
                            </div>
                            <div class="form-error" role="alert"></div>
                            <button type="submit" class="button button-outline">Kirim pengajuan perpanjangan</button>
                          </form>`
                        : ''
                    }
                  </div>`
                : ''
            }

            <div class="panel">
              <h2>Riwayat & lini status pesanan</h2>
              <ol class="timeline">
                ${(o.events || [])
                  .slice()
                  .reverse()
                  .map(
                    (ev) => `<li>
                      <h3>${esc(statusText(ev.status))}</h3>
                      <p>${esc(ev.note || '')}</p>
                      <small>${esc(formatDate(ev.at))}</small>
                    </li>`
                  )
                  .join('')}
              </ol>
            </div>
          </div>

          <aside>
            <div class="panel">
              <h2>Rincian biaya & pembayaran</h2>
              <div class="summary-line"><span>Subtotal ${isRental ? 'sewa' : isService ? 'servis' : 'produk'}</span><strong>${money(o.subtotalBeforeDiscount ?? o.subtotal)}</strong></div>
              ${o.discountAmount > 0 ? `<div class="summary-line discount"><span>Promo (${esc(o.promoCode || 'PROMO')})</span><strong>-${money(o.discountAmount)}</strong></div>` : ''}
              ${
                isRental
                  ? `<div class="summary-line"><span>Deposit titipan</span><strong>${money(o.deposit)}</strong></div>`
                  : ''
              }
              <div class="summary-line total"><span>Total tagihan</span><strong>${money(o.total)}</strong></div>
              ${
                o.refundStatus && o.refundStatus !== 'none'
                  ? `<div class="notice"><strong>Status refund / pengembalian dana</strong><p>${esc(statusText(o.refundStatus))}${o.refund?.amount ? ` · ${money(o.refund.amount)}` : ''}${o.refund?.reason ? ` — ${esc(o.refund.reason)}` : ''}</p></div>`
                  : ''
              }
              <div class="notice">
                <strong>Instruksi pembayaran manual</strong>
                <p>Bank: <strong>${esc(bankName)}</strong><br>Rekening: <strong>${esc(bankAccount)}</strong><br>Atas nama: <strong>${esc(bankHolder)}</strong></p>
                <p>Pengiriman bukti pembayaran akan diverifikasi secara manual oleh staf keuangan sebelum status berubah menjadi Lunas.</p>
              </div>

              ${
                canPay
                  ? `<form id="payment-form" style="margin-top:16px">
                      <h3>Kirim bukti / referensi pembayaran</h3>${o.extension?.status === 'approved' && o.extension?.paymentStatus === 'unpaid' ? `<p>Tagihan tambahan perpanjangan: <strong>${money(o.extension.additionalAmount)}</strong></p>` : ''}
                      <label>Nomor referensi / nama pengirim<input name="reference" required minlength="3" placeholder="Contoh: TRF-BCA-982341 Budi"></label>
                      <label>Catatan pembayaran (opsional)<textarea name="note" rows="2" placeholder="Jam transfer atau keterangan tambahan"></textarea></label>
                      <label>Foto bukti transfer (opsional, maks 5 MB)<input type="file" name="proof" accept="image/jpeg,image/png,image/webp"></label>
                      <div class="form-error" role="alert"></div>
                      <button type="submit" class="button full">Kirim konfirmasi pembayaran</button>
                    </form>`
                  : ''
              }

              ${
                canCancel
                  ? `<form id="cancel-order-form" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
                      <h3>Batalkan pesanan</h3>
                      <label>Alasan pembatalan<input name="reason" required minlength="3" placeholder="Contoh: Ingin mengubah jadwal / item"></label>
                      <div class="form-error" role="alert"></div>
                      <button type="submit" class="button button-quiet full">Batalkan pesanan ini</button>
                    </form>`
                  : ''
              }

              <div class="action-row" style="margin-top:18px">
                ${
                  o.status === 'completed' && o.items?.[0]
                    ? `<a class="button button-outline full" href="index.php?page=reviews&orderId=${encodeURIComponent(o.id)}&productId=${encodeURIComponent(o.items[0].productId)}">Beri ulasan gear</a>`
                    : ''
                }
                <a class="button button-outline full" href="index.php?page=help&orderId=${encodeURIComponent(o.id)}&subject=${encodeURIComponent('Bantuan pesanan ' + o.id)}">Hubungi bantuan pesanan</a>
              </div>
            </div>
          </aside>
        </div>
      `;

      const switcher = document.getElementById('order-switcher');
      if (switcher) {
        switcher.addEventListener('change', () => {
          window.location.href = `index.php?page=${encodeURIComponent(currentView)}&id=${encodeURIComponent(switcher.value)}`;
        });
      }

      const payForm = document.getElementById('payment-form');
      if (payForm) {
        payForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const errBox = payForm.querySelector('.form-error');
          if (errBox) errBox.textContent = '';
          const btn = payForm.querySelector('button[type="submit"]');
          if (btn) btn.disabled = true;

          try {
            const fd = new FormData(payForm);
            const fileInput = payForm.querySelector('input[name="proof"]');
            const file = fileInput?.files?.[0];
            let uploadId = '';
            if (file && file.size > 0) {
              uploadId = await upload('payment', file, o.id);
            }
            const updated = await api('payment.submit', {
              orderId: o.id,
              reference: String(fd.get('reference') || '').trim(),
              note: String(fd.get('note') || '').trim(),
              ...(uploadId ? { uploadId } : {}),
            });
            toast('Referensi pembayaran berhasil dikirim dan menunggu pemeriksaan petugas.');
            renderOrderDetail(updated, allOrders);
          } catch (err) {
            if (errBox) errBox.textContent = err.message;
            if (btn) btn.disabled = false;
          }
        });
      }

      const cancelForm = document.getElementById('cancel-order-form');
      if (cancelForm) {
        cancelForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const errBox = cancelForm.querySelector('.form-error');
          if (errBox) errBox.textContent = '';
          const btn = cancelForm.querySelector('button[type="submit"]');
          if (btn) btn.disabled = true;
          try {
            const fd = new FormData(cancelForm);
            const updated = await api('order.cancel', {
              orderId: o.id,
              reason: String(fd.get('reason') || '').trim(),
            });
            toast('Pesanan telah dibatalkan.');
            renderOrderDetail(updated, allOrders);
          } catch (err) {
            if (errBox) errBox.textContent = err.message;
            if (btn) btn.disabled = false;
          }
        });
      }

      container.querySelectorAll('[data-estimate-decision]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const decision = btn.getAttribute('data-estimate-decision');
          if (!decision) return;
          btn.disabled = true;
          try {
            const updated = await api('service.estimate', {
              orderId: o.id,
              decision,
            });
            toast(
              decision === 'approve'
                ? 'Estimasi disetujui. Silakan lanjutkan pembayaran servis saat tagihan tersedia.'
                : 'Estimasi ditolak. Tim akan menyiapkan pengembalian perangkat.'
            );
            renderOrderDetail(updated, allOrders);
          } catch (err) {
            toast(err.message, 'error');
            btn.disabled = false;
          }
        });
      });

      const extForm = document.getElementById('extension-form');
      if (extForm) {
        extForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const errBox = extForm.querySelector('.form-error');
          if (errBox) errBox.textContent = '';
          const btn = extForm.querySelector('button[type="submit"]');
          if (btn) btn.disabled = true;
          try {
            const fd = new FormData(extForm);
            const updated = await api('extension.request', {
              orderId: o.id,
              endDate: String(fd.get('endDate') || '').trim(),
            });
            toast('Pengajuan perpanjangan dikirim dan menunggu persetujuan tim.');
            renderOrderDetail(updated, allOrders);
          } catch (err) {
            if (errBox) errBox.textContent = err.message;
            if (btn) btn.disabled = false;
          }
        });
      }
    }

    loadOrder();
  }

  // 7. Identity Verification Form (A04-A09)
  function initIdentityForm() {
    const form = document.getElementById('identity-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = form.querySelector('.form-error');
      if (errBox) errBox.textContent = '';
      const submitBtn = form.querySelector('button[type="submit"], button:not([type])');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const fd = new FormData(form);
        const useDemoDocuments = fd.get('useDemoDocuments') === 'on';
        const ktpInput = form.querySelector('input[name="ktp"]');
        const selfieInput = form.querySelector('input[name="selfie"]');
        const ktpFile = ktpInput?.files?.[0];
        const selfieFile = selfieInput?.files?.[0];

        let ktpUploadId = '';
        let selfieUploadId = '';

        if (ktpFile && ktpFile.size > 0) {
          ktpUploadId = await upload('ktp', ktpFile);
        }
        if (selfieFile && selfieFile.size > 0) {
          selfieUploadId = await upload('selfie', selfieFile);
        }

        if (!useDemoDocuments && (!ktpUploadId || !selfieUploadId)) {
          throw new Error('Unggah foto KTP dan foto diri terlebih dahulu, atau centang dokumen contoh pada mode demo.');
        }

        const res = await api('identity.submit', {
          fullName: String(fd.get('fullName') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          email: String(fd.get('email') || '').trim(),
          nik: String(fd.get('nik') || '').trim(),
          birthDate: String(fd.get('birthDate') || '').trim(),
          address: String(fd.get('address') || '').trim(),
          instagram: String(fd.get('instagram') || fd.get('socialInstagram') || '').trim(),
          facebook: String(fd.get('facebook') || fd.get('socialFacebook') || '').trim(),
          googleEmail: String(fd.get('googleEmail') || fd.get('socialGoogle') || '').trim(),
          socialHandle: String(fd.get('socialHandle') || '').trim(),
          consent: fd.get('consent') === 'on',
          ...(ktpUploadId ? { ktpUploadId } : {}),
          ...(selfieUploadId ? { selfieUploadId } : {}),
          ...(useDemoDocuments ? { useDemoDocuments: true } : {}),
        });

        GK.user = res.user;
        toast('Data identitas berhasil dikirim untuk ditinjau.');
        window.location.href = 'index.php?page=verification';
      } catch (err) {
        if (errBox) errBox.textContent = err.message;
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // 8. Generic API Forms (profile.update, auth.password, support.create, review.create)
  function initGenericApiForms() {
    document.querySelectorAll('form[data-api-form]').forEach((form) => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const action = form.getAttribute('data-api-form');
        if (!action) return;
        const errBox = form.querySelector('.form-error');
        if (errBox) errBox.textContent = '';
        const btn = form.querySelector('button[type="submit"], button:not([type])');
        if (btn) btn.disabled = true;

        try {
          const fd = new FormData(form);
          const payload = Object.fromEntries(fd.entries());
          if (action === 'review.create') {
            payload.rating = Number(payload.rating || 5);
          }
          const res = await api(action, payload);
          if (action === 'profile.update') {
            GK.user = res;
            toast('Profil berhasil diperbarui.');
          } else if (action === 'auth.password') {
            toast(res?.message || 'Kata sandi berhasil diperbarui.');
          } else if (action === 'support.create') {
            toast(`Pesan bantuan terkirim (Tiket ${res.id}).`);
          } else if (action === 'review.create') {
            toast('Terima kasih! Ulasan kamu telah disimpan.');
          } else {
            toast('Perubahan berhasil disimpan.');
          }
          if (form.dataset.reset === 'true') {
            form.reset();
          }
        } catch (err) {
          if (errBox) errBox.textContent = err.message;
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    });
  }

  // 9. Favorites, Notifications & Promotions
  function initGlobalInteractions() {
    document.addEventListener('click', async (e) => {
      const favBtn = e.target instanceof Element ? e.target.closest('[data-favorite]') : null;
      if (favBtn) {
        e.preventDefault();
        const productId = favBtn.getAttribute('data-favorite');
        if (!productId) return;
        if (!GK.user) {
          const currentParams = new URLSearchParams(window.location.search);
          const next = currentParams.get('page') || 'home';
          const id = currentParams.get('id') || '';
          window.location.href = `index.php?page=login&next=${encodeURIComponent(next)}${id ? `&id=${encodeURIComponent(id)}` : ''}`;
          return;
        }
        try {
          const res = await api('favorites.toggle', { productId });
          GK.favorites = res.favorites || [];
          const saved = GK.favorites.includes(productId);
          document.querySelectorAll(`[data-favorite="${CSS.escape(productId)}"]`).forEach((el) => {
            el.classList.toggle('is-saved', saved);
            el.setAttribute('aria-pressed', saved ? 'true' : 'false');
            if (saved) {
              const svg = el.querySelector('svg');
              if (svg) {
                svg.style.animation = 'none';
                void svg.offsetHeight;
                svg.style.animation = '';
              }
            }
          });
          toast(saved ? 'Disimpan ke favorit.' : 'Dihapus dari favorit.', 'info');
        } catch (err) {
          toast(err.message, 'error');
        }
        return;
      }

      const readBtn = e.target instanceof Element ? e.target.closest('[data-read-notification]') : null;
      if (readBtn) {
        const id = readBtn.getAttribute('data-read-notification');
        try {
          await api('notifications.read', { id });
          const card = readBtn.closest('.notification');
          if (card) card.classList.remove('unread');
          toast('Notifikasi ditandai sudah dibaca.', 'info');
        } catch (err) {
          toast(err.message, 'error');
        }
        return;
      }

      const shareBtn = e.target instanceof Element ? e.target.closest('[data-share-product]') : null;
      if (shareBtn) {
        e.preventDefault();
        e.stopPropagation();
        const rawUrl = shareBtn.getAttribute('data-share-url') || window.location.href;
        const title = shareBtn.getAttribute('data-share-title') || document.title;
        let fullUrl = rawUrl;
        try {
          fullUrl = new URL(rawUrl, window.location.href).href;
        } catch (_) {}

        if (navigator.share && /mobile|android|iphone|ipad/i.test(navigator.userAgent)) {
          try {
            await navigator.share({
              title,
              text: `Lihat perlengkapan ini: ${title}`,
              url: fullUrl,
            });
            return;
          } catch (err) {
            if (err.name === 'AbortError') return;
          }
        }

        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(fullUrl);
            toast('Tautan produk berhasil disalin ke clipboard!', 'info');
          } else {
            prompt('Salin tautan produk berikut:', fullUrl);
          }
        } catch (_) {
          prompt('Salin tautan produk berikut:', fullUrl);
        }
        return;
      }

      const shareCheckout = e.target instanceof Element ? e.target.closest('[data-share-checkout]') : null;
      if (shareCheckout) {
        e.preventDefault();
        const url = new URL(window.location.href);
        const typeParam = url.searchParams.get('type') === 'sale' ? 'sale' : 'rental';
        const activeItems = getCart().filter((i) => i.kind === typeParam);
        if (activeItems.length) {
          url.searchParams.set('shared', activeItems.map((i) => `${encodeURIComponent(i.productId)}:${Number(i.quantity) || 1}`).join(','));
        }
        const currentUrl = url.href;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(currentUrl);
            toast('Tautan daftar perlengkapan berhasil disalin!', 'info');
          } else {
            prompt('Salin tautan:', currentUrl);
          }
        } catch (_) {
          prompt('Salin tautan:', currentUrl);
        }
        return;
      }
    });

    const readAllBtn = document.getElementById('read-notifications');
    if (readAllBtn) {
      readAllBtn.addEventListener('click', async () => {
        try {
          await api('notifications.read', {});
          document.querySelectorAll('.notification.unread').forEach((el) => el.classList.remove('unread'));
          toast('Semua notifikasi ditandai sudah dibaca.', 'info');
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    const promoList = document.getElementById('promotions-list');
    if (promoList) {
      api('promos')
        .then((promos) => {
          if (!Array.isArray(promos) || promos.length === 0) return;
          promoList.innerHTML = `<div class="service-types">
            ${promos
              .map(
                (p) => `<article class="panel">
                  <span class="badge">${esc(p.code)}</span>
                  <h3 style="margin-top:12px">${esc(p.title)}</h3>
                  <p>Berlaku untuk: <strong>${esc(p.appliesTo === 'rental' ? 'Rental Gear' : p.appliesTo === 'sale' ? 'Belanja Produk' : 'Semua Layanan')}</strong></p>
                  <p>Potongan: <strong>${p.kind === 'fixed' ? money(p.discount) : `${Number(p.discount)}%`}</strong></p>
                  <p>Periode: ${esc(formatDate(p.startsAt))} – ${esc(formatDate(p.endsAt))}</p>
                  <a class="text-link" href="index.php?page=${p.appliesTo === 'sale' ? 'sale' : 'categories'}">Gunakan saat checkout →</a>
                </article>`
              )
              .join('')}
          </div>`;
        })
        .catch(() => {});
    }

    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
      window.addEventListener('scroll', () => {
        if (window.scrollY > 320) {
          backToTopBtn.classList.add('is-visible');
        } else {
          backToTopBtn.classList.remove('is-visible');
        }
      }, { passive: true });
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  // 10. Apple-Style Motion & Smooth Page Navigation
  function initApplePageTransitions() {
    window.addEventListener('pageshow', () => {
      document.body.classList.remove('page-exiting');
    });

    document.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented || e.button !== 0) return;

      const link = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!link) return;

      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      if (link.hasAttribute('download') || link.getAttribute('target') === '_blank') return;
      if (link.hasAttribute('data-no-transition')) return;

      try {
        const targetUrl = new URL(link.href, window.location.href);
        if (targetUrl.origin !== window.location.origin) return;
        if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search && targetUrl.hash) return;
      } catch {
        return;
      }

      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      if (document.startViewTransition && document.body.dataset.nativeViewTransition === 'true') {
        return;
      }

      if (document.body.classList.contains('page-exiting')) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      document.body.classList.add('page-exiting');
      setTimeout(() => {
        window.location.href = link.href;
      }, 140);
    });
  }

  // Initialize storefront features
  updateCartBadge();
  initProductDetail();
  initCartAndCheckout();
  initAuth();
  initServiceForm();
  initOrdersList();
  initOrderDetail();
  initIdentityForm();
  initGenericApiForms();
  initGlobalInteractions();
  initApplePageTransitions();
})();


document.querySelectorAll('[data-reload-page]').forEach(button => button.addEventListener('click', () => location.reload()));
