// ============================================================
// HELPER UMUM (KEAMANAN XSS, FORMAT, JUDGEMENT, TOAST, TTD)
// ============================================================

function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isSafeImageDataUrl(value) {
  if (typeof value !== 'string') return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function formatTanggal(isoString, includeTime = true) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  const options = {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  };
  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  return date.toLocaleDateString('id-ID', options);
}

function formatDurasi(totalDetik) {
  const s = Math.max(0, Math.floor(totalDetik));
  const menit = String(Math.floor(s / 60)).padStart(2, '0');
  const detik = String(s % 60).padStart(2, '0');
  return `${menit}:${detik}`;
}

function formatAngka(val) {
  if (val === null || val === undefined || val === '' || Number.isNaN(Number(val))) {
    return '-';
  }
  const num = Number(val);
  return Number.isInteger(num) ? String(num) : num.toFixed(1).replace(/\.0$/, '');
}

// Ubah ambang poin pengurangan sesuai standar perusahaan jika diperlukan
function hitungJudgementPoin(skor) {
  const val = Number(skor);
  if (Number.isNaN(val)) return null;
  if (val >= 95.1) return 0;
  if (val >= 90.1) return -1;
  if (val >= 85.1) return -2;
  if (val >= 80.0) return -5;
  return -10;
}

function badgeStatusClass(status) {
  return status === 'LULUS'
    ? 'bg-emerald-100 text-emerald-700'
    : 'bg-red-100 text-red-700';
}

function pesanErrorSupabase(error) {
  if (!error) return 'Terjadi kesalahan tidak diketahui.';
  if (error.code === '23505') return 'Data tersebut sudah ada, gunakan nama lain.';
  if (error.code === '23503') return 'Data masih terkait dengan data lain.';
  if (error.code === '42501') return 'Akses ditolak. Pastikan policy RLS di Supabase sudah diperbarui.';
  return error.message || 'Gagal memproses permintaan ke database.';
}

// Notifikasi Toast
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'no-print fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none px-4 sm:px-0';
    document.body.appendChild(container);
  }

  const colorMap = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-red-600 text-white',
    warning: 'bg-amber-500 text-white',
    info: 'bg-slate-800 text-white'
  };

  const el = document.createElement('div');
  el.className = `toast-item pointer-events-auto rounded-xl px-4 py-2.5 text-xs font-medium shadow-lg ${colorMap[type] || colorMap.info}`;
  el.textContent = message;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 250);
  }, 3500);
}

// Kompresi file gambar tanda tangan upload (PNG/JPG -> PNG base64 kecil)
function compressImageToPngDataUrl(file, maxWidth = 600) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Pilih file gambar (PNG/JPG/WEBP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak valid.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Reusable Signature Pad (mendukung mouse & layar sentuh)
function initSignaturePad(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  let drawing = false;
  let empty = true;
  let lastPoint = null;

  function configureStroke() {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0f172a';
  }

  function resize(preserveContent = true) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const snapshot = preserveContent && !empty ? canvas.toDataURL('image/png') : null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    configureStroke();

    if (snapshot) {
      loadDataURL(snapshot);
    }
  }

  function getPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // Abaikan jika pointer capture tidak didukung
    }
    drawing = true;
    lastPoint = getPoint(e);
    ctx.beginPath();
    ctx.arc(lastPoint.x, lastPoint.y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    empty = false;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const point = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPoint = point;
    empty = false;
  });

  function stopDrawing(e) {
    if (!drawing) return;
    drawing = false;
    lastPoint = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (_) {
      // Abaikan jika pointer sudah dilepas
    }
  }

  canvas.addEventListener('pointerup', stopDrawing);
  canvas.addEventListener('pointercancel', stopDrawing);

  function clear() {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width || canvas.width, rect.height || canvas.height);
    empty = true;
  }

  function isEmpty() {
    return empty;
  }

  function toDataURL() {
    if (empty) return null;
    return canvas.toDataURL('image/png');
  }

  function loadDataURL(dataUrl) {
    if (!isSafeImageDataUrl(dataUrl)) {
      clear();
      return;
    }
    const img = new Image();
    img.onload = () => {
      const rect = canvas.getBoundingClientRect();
      const targetW = rect.width || canvas.width;
      const targetH = rect.height || canvas.height;
      ctx.clearRect(0, 0, targetW, targetH);

      // Gambar dengan rasio tetap agar tidak penyok
      const ratio = Math.min(targetW / img.width, targetH / img.height);
      const drawW = img.width * ratio;
      const drawH = img.height * ratio;
      const offsetX = (targetW - drawW) / 2;
      const offsetY = (targetH - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      empty = false;
    };
    img.onerror = () => clear();
    empty = false;
    img.src = dataUrl;
  }

  resize(false);

  return { clear, isEmpty, toDataURL, loadDataURL, resize };
}