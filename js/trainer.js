// ============================================================
// LOGIKA DASHBOARD TRAINER (LOGIN PATEN)
// ============================================================

const TRAINER_CREDENTIALS = {
  username: 'trainerjai',
  password: 'trainerjai27'
};
const SESSION_KEY = 'jai_trainer_logged_in';

let masterAreas = [];
let masterJobdesks = [];
let masterTests = [];
let semuaHasil = [];
let semuaRapor = [];
let soalAktif = [];
let padTrainer = null;
let sedangDinilai = null;
let ttdTrainerBaruUploaded = null;

// ============================================================
// 1. CEK LOGIN & INISIALISASI
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  padTrainer = initSignaturePad('canvas-ttd-trainer');
  bindEvents();

  if (sessionStorage.getItem(SESSION_KEY) === 'true') {
    const dimuat = tampilkanDashboard();
    if (location.hash === '#raport') {
      pilihTab('raport');
      dimuat.then(() => setTimeout(pulihkanPilihanRapor));
    }
  } else {
    tampilkanLogin();
  }

  window.addEventListener('resize', () => {
    if (!document.getElementById('modal-nilai').classList.contains('hidden') && padTrainer) {
      padTrainer.resize(true);
    }
  });
});

function pulihkanPilihanRapor() {
  const p = new URLSearchParams(location.search);
  const batch = document.getElementById('raport-batch');
  batch.value = p.get('batch') || '';
  batch.dispatchEvent(new Event('input'));
  batch.dispatchEvent(new Event('change'));
  const row = semuaHasil.find((d) => nikDari(d) === p.get('nik'));
  if (row) {
    document.getElementById('raport-select-nik').value = nikDari(row);
    document.getElementById('raport-search-nik').value = nikDari(row);
  }
  renderRaport();
}

function tampilkanLogin() {
  document.getElementById('view-dashboard').classList.add('hidden');
  document.getElementById('view-login').classList.remove('hidden');
}

async function tampilkanDashboard() {
  document.getElementById('view-login').classList.add('hidden');
  document.getElementById('view-dashboard').classList.remove('hidden');
  document.getElementById('trainer-username').textContent = TRAINER_CREDENTIALS.username;
  await muatSemuaData();
}

function bindEvents() {
  // Login & Logout Paten
  document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');

    if (username === TRAINER_CREDENTIALS.username && password === TRAINER_CREDENTIALS.password) {
      errEl.classList.add('hidden');
      sessionStorage.setItem(SESSION_KEY, 'true');
      showToast('Berhasil login sebagai Trainer.', 'success');
      await tampilkanDashboard();
    } else {
      errEl.textContent = 'Username atau password salah!';
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    document.getElementById('form-login').reset();
    document.getElementById('login-error').classList.add('hidden');
    tampilkanLogin();
  });

  document.getElementById('btn-refresh').addEventListener('click', () => muatSemuaData());

  // Tab switcher
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => pilihTab(btn.dataset.tab));
  });

  // Filter Rekap
  document.getElementById('filter-search').addEventListener('input', renderTabelRekap);
  document.getElementById('filter-area').addEventListener('change', renderTabelRekap);
  const batchF = document.getElementById('filter-batch');
  batchF.addEventListener('input', renderStatistikDanRekap);
  document.getElementById('btn-semua-tgl').addEventListener('click', () => { batchF.value = ''; renderStatistikDanRekap(); });
  document.getElementById('raport-batch').addEventListener('input', renderRaport);
  document.querySelectorAll('[data-unduh]').forEach((b) => b.addEventListener('click', () => {
    const batch = document.getElementById('raport-batch').value.trim();
    if (!semuaHasil.some((d) => batchDari(nikDari(d)) === batch) || !batch) return showToast('Pilih batch yang ada dulu.', 'warning');
    // Dikerjakan di bingkai tersembunyi supaya tetap di dashboard
    document.getElementById('frame-unduh')?.remove();
    const frame = document.createElement('iframe');
    frame.id = 'frame-unduh';
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1200px;height:900px;border:0;';
    frame.src = `rapor-fa-sa.html?batch=${encodeURIComponent(batch)}&aksi=${b.dataset.unduh}`;
    document.body.appendChild(frame);
    showToast('Menyiapkan unduhan, tunggu sebentar...', 'success');
  }));
  // Isi batch langsung dari tabel
  document.getElementById('tbody-rekap').addEventListener('change', async (e) => {
    const nik = e.target.dataset.batch;
    if (!nik) return;
    const kunciNeop = 'NEOP|' + nik;
    const lama = await window.db.from('rapor_penilaian').select('*');
    if (lama.error) return showToast('Gagal menyimpan batch: ' + lama.error.message, 'error');
    const data = { ...lama.data.find((r) => r.nik === kunciNeop)?.data, tbatch: e.target.value.trim() };
    const { error } = await window.db.from('rapor_penilaian').upsert({ nik: kunciNeop, tanggal: TGL_TETAP, data });
    if (error) return showToast('Gagal menyimpan batch: ' + error.message, 'error');
    semuaRapor = semuaRapor.filter((r) => r.nik !== kunciNeop).concat({ nik: kunciNeop, tanggal: TGL_TETAP, data });
    renderStatistikDanRekap();
    renderRaport();
  });
  ['tes-area', 'tes-jobdesk'].forEach((id) => document.getElementById(id).addEventListener('change', renderMasterLists));

  // Event delegasi tombol tabel rekap
  document.getElementById('tbody-rekap').addEventListener('click', (e) => {
    const btnNilai = e.target.closest('[data-action="nilai"]');
    const btnRaport = e.target.closest('[data-action="raport"]');
    const btnHapus = e.target.closest('[data-action="hapus-hasil"]');
    if (btnNilai) bukaModalNilai(btnNilai.dataset.id);
    if (btnRaport) {
      const row = semuaHasil.find((d) => String(d.id) === btnRaport.dataset.id);
      if (row) location.href = `rapor-fa-sa.html?${new URLSearchParams({ batch: batchDari(nikDari(row)), nik: nikDari(row) })}`;
    }
    if (btnHapus) hapusHasilTraining(btnHapus.dataset.id);
  });

  // Raport
  document.getElementById('raport-select-nik').addEventListener('change', renderRaport);
  document.getElementById('raport-filter-area').addEventListener('change', renderRaport);
  bindRaportNikSearch();
  // Batch menyesuaikan NIK yang dipilih, dan sebaliknya
  const cariNik = document.getElementById('raport-search-nik');
  const pilihan = document.getElementById('raport-select-nik');
  const batchR = document.getElementById('raport-batch');
  cariNik.addEventListener('input', () => {
    if (!pilihan.value || batchR.value.trim() === batchDari(pilihan.value)) return;
    batchR.value = batchDari(pilihan.value);
    batchR.dispatchEvent(new Event('input'));
  });
  batchR.addEventListener('change', () => {
    if (!pilihan.value || !batchR.value.trim() || batchDari(pilihan.value) === batchR.value.trim()) return;
    cariNik.value = '';
    pilihan.value = '';
    renderRaport();
  });
  document.getElementById('btn-isi-sa').addEventListener('click', () => {
    const nik = pilihan.value;
    const batch = batchR.value.trim() || (nik ? batchDari(nik) : '');
    if (!batch && !nik) return showToast('Pilih batch atau NIK dulu.', 'warning');
    if (batch && !semuaHasil.some((d) => batchDari(nikDari(d)) === batch)) return showToast('Tidak ada peserta di batch ini.', 'warning');
    location.href = `rapor-fa-sa.html?${new URLSearchParams({ batch, nik })}`;
  });

  // Modal Nilai & TTD
  document.getElementById('btn-tutup-modal-nilai').addEventListener('click', tutupModalNilai);
  document.getElementById('btn-close-modal-x').addEventListener('click', tutupModalNilai);
  document.getElementById('modal-nilai').addEventListener('click', (e) => {
    if (e.target.id === 'modal-nilai') tutupModalNilai();
  });
  document.getElementById('nilai-praktik').addEventListener('input', hitungSkorModalOtomatis);
  document.getElementById('nilai-auto-avg').addEventListener('change', hitungSkorModalOtomatis);
  document.getElementById('nilai-akhir').addEventListener('input', () => {
    document.getElementById('nilai-auto-avg').checked = false;
    updatePreviewModalNilai();
  });
  document.getElementById('btn-clear-ttd-trainer').addEventListener('click', () => {
    if (padTrainer) padTrainer.clear();
    ttdTrainerBaruUploaded = null;
  });
  document.getElementById('input-upload-ttd-trainer').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToPngDataUrl(file, 600);
      ttdTrainerBaruUploaded = dataUrl;
      if (padTrainer) padTrainer.loadDataURL(dataUrl);
      showToast('Gambar TTD berhasil dimuat.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      e.target.value = '';
    }
  });
  document.getElementById('form-nilai').addEventListener('submit', simpanPenilaian);

  // Bank Soal
  document.getElementById('soal-area').addEventListener('change', () => {
    isiDropdownJobdesk('soal-area', 'soal-jobdesk', 'soal-tes');
    resetFormSoal();
    muatBankSoal();
  });
  document.getElementById('soal-jobdesk').addEventListener('change', () => {
    isiDropdownTes('soal-jobdesk', 'soal-tes');
    resetFormSoal();
    muatBankSoal();
  });
  document.getElementById('soal-tes').addEventListener('change', () => {
    resetFormSoal();
    muatBankSoal();
  });
  document.getElementById('form-soal').addEventListener('submit', simpanSoal);
  document.getElementById('btn-batal-edit-soal').addEventListener('click', resetFormSoal);
  document.getElementById('container-bank-soal').addEventListener('click', (e) => {
    const btnEdit = e.target.closest('[data-action="edit-soal"]');
    const btnHapus = e.target.closest('[data-action="hapus-soal"]');
    if (btnEdit) editSoal(btnEdit.dataset.id);
    if (btnHapus) hapusSoal(btnHapus.dataset.id);
  });

  // Master Data
  document.getElementById('form-area').addEventListener('submit', simpanArea);
  document.getElementById('btn-batal-area').addEventListener('click', resetFormArea);
  document.getElementById('list-area').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-action="edit-area"]');
    const del = e.target.closest('[data-action="hapus-area"]');
    if (edit) isiFormEditArea(edit.dataset.id);
    if (del) hapusArea(del.dataset.id);
  });

  document.getElementById('form-jobdesk').addEventListener('submit', simpanJobdesk);
  document.getElementById('btn-batal-jobdesk').addEventListener('click', resetFormJobdesk);
  document.getElementById('list-jobdesk').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-action="edit-jobdesk"]');
    const del = e.target.closest('[data-action="hapus-jobdesk"]');
    if (edit) isiFormEditJobdesk(edit.dataset.id);
    if (del) hapusJobdesk(del.dataset.id);
  });

  document.getElementById('tes-area').addEventListener('change', () => {
    isiDropdownJobdesk('tes-area', 'tes-jobdesk');
  });
  document.getElementById('form-tes').addEventListener('submit', simpanTes);
  document.getElementById('btn-batal-tes').addEventListener('click', resetFormTes);
  document.getElementById('list-tes').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-action="edit-tes"]');
    const del = e.target.closest('[data-action="hapus-tes"]');
    if (edit) isiFormEditTes(edit.dataset.id);
    if (del) hapusTes(del.dataset.id);
  });
}

function pilihTab(tabName) {
  ['rekap', 'raport', 'soal', 'master'].forEach((t) => {
    const panel = document.getElementById(`tab-${t}`);
    const btn = document.getElementById(`btn-tab-${t}`);
    if (t === tabName) {
      panel.classList.remove('hidden');
      btn.className = 'tab-btn px-4 py-2 rounded-lg text-xs font-semibold bg-white text-indigo-600 shadow-sm transition';
    } else {
      panel.classList.add('hidden');
      btn.className = 'tab-btn px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';
    }
  });
}

// ============================================================
// 2. MUAT SEMUA DATA DARI SUPABASE
// ============================================================
async function muatSemuaData() {
  const [resArea, resJob, resTes, resHasil] = await Promise.all([
    window.db.from('area_kerja').select('*').order('nama_area'),
    window.db.from('jobdesk').select('*').order('nama_jobdesk'),
    window.db.from('daftar_tes').select('*').order('judul_tes'),
    window.db.from('hasil_training').select('*').order('created_at', { ascending: false })
  ]);

  const err = resArea.error || resJob.error || resTes.error || resHasil.error;
  if (err) {
    showToast(`Gagal memuat data: ${pesanErrorSupabase(err)}`, 'error');
    return;
  }

  masterAreas = resArea.data || [];
  masterJobdesks = resJob.data || [];
  masterTests = resTes.data || [];
  semuaHasil = resHasil.data || [];
  const resRapor = await window.db.from('rapor_penilaian').select('*');
  semuaRapor = resRapor.data || [];

  renderDropdownAreaSemua();
  renderStatistikDanRekap();
  renderDropdownRaport();
  renderMasterLists();
}

function renderDropdownAreaSemua() {
  const prevFilterArea = document.getElementById('filter-area').value;
  const prevRaportArea = document.getElementById('raport-filter-area').value;
  const prevSoalArea = document.getElementById('soal-area').value;
  const prevSoalJob = document.getElementById('soal-jobdesk').value;
  const prevSoalTes = document.getElementById('soal-tes').value;
  const prevJobArea = document.getElementById('jobdesk-area').value;
  const prevTesArea = document.getElementById('tes-area').value;

  const optsAllArea = '<option value="">Semua Area Kerja</option>' +
    masterAreas.map((a) => `<option value="${escapeHtml(a.nama_area)}">${escapeHtml(a.nama_area)}</option>`).join('');

  document.getElementById('filter-area').innerHTML = optsAllArea;
  document.getElementById('filter-area').value = prevFilterArea;

  document.getElementById('raport-filter-area').innerHTML = optsAllArea;
  document.getElementById('raport-filter-area').value = prevRaportArea;

  const optsAreaId = '<option value="">-- Pilih Area --</option>' +
    masterAreas.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.nama_area)}</option>`).join('');

  document.getElementById('soal-area').innerHTML = optsAreaId;
  document.getElementById('soal-area').value = prevSoalArea;
  isiDropdownJobdesk('soal-area', 'soal-jobdesk', 'soal-tes', prevSoalJob, prevSoalTes);

  document.getElementById('jobdesk-area').innerHTML = optsAreaId;
  document.getElementById('jobdesk-area').value = prevJobArea;

  document.getElementById('tes-area').innerHTML = optsAreaId;
  document.getElementById('tes-area').value = prevTesArea;
  isiDropdownJobdesk('tes-area', 'tes-jobdesk');
}

function isiDropdownJobdesk(areaSelectId, jobSelectId, tesSelectId = null, restoreJobId = '', restoreTesId = '') {
  const areaId = document.getElementById(areaSelectId).value;
  const jobEl = document.getElementById(jobSelectId);

  if (!areaId) {
    jobEl.disabled = true;
    jobEl.innerHTML = '<option value="">-- Pilih Area dahulu --</option>';
    if (tesSelectId) {
      const tesEl = document.getElementById(tesSelectId);
      tesEl.disabled = true;
      tesEl.innerHTML = '<option value="">-- Pilih Jobdesk dahulu --</option>';
    }
    return;
  }

  const jobs = masterJobdesks.filter((j) => j.area_id === areaId);
  jobEl.disabled = jobs.length === 0;
  jobEl.innerHTML = jobs.length === 0
    ? '<option value="">Belum ada jobdesk</option>'
    : '<option value="">-- Pilih Jobdesk --</option>' +
      jobs.map((j) => `<option value="${escapeHtml(j.id)}">${escapeHtml(j.nama_jobdesk)}</option>`).join('');

  if (restoreJobId && jobs.some((j) => j.id === restoreJobId)) {
    jobEl.value = restoreJobId;
  }
  if (tesSelectId) {
    isiDropdownTes(jobSelectId, tesSelectId, restoreTesId);
  }
}

function isiDropdownTes(jobSelectId, tesSelectId, restoreTesId = '') {
  const jobId = document.getElementById(jobSelectId).value;
  const tesEl = document.getElementById(tesSelectId);

  if (!jobId) {
    tesEl.disabled = true;
    tesEl.innerHTML = '<option value="">-- Pilih Jobdesk dahulu --</option>';
    return;
  }

  const tests = masterTests.filter((t) => t.jobdesk_id === jobId);
  tesEl.disabled = tests.length === 0;
  tesEl.innerHTML = tests.length === 0
    ? '<option value="">Belum ada test</option>'
    : '<option value="">-- Pilih Test --</option>' +
      tests.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.judul_tes)}</option>`).join('');

  if (restoreTesId && tests.some((t) => t.id === restoreTesId)) {
    tesEl.value = restoreTesId;
  }
}

// ============================================================
// 3. TAB REKAP & PENILAIAN
// ============================================================
function getSkorAkhir(row) {
  if (row.skor_akhir !== null && row.skor_akhir !== undefined) return Number(row.skor_akhir);
  if (row.skor_teori !== null && row.skor_teori !== undefined) return Number(row.skor_teori);
  return Number(row.skor || 0);
}

const hariLokal = (v) => new Date(v).toLocaleDateString('en-CA');
// Batch peserta = "Batch trainee" di check sheet (baris NEOP|nik)
const TGL_TETAP = '1970-01-01';
// Isian trainer didahulukan, selain itu batch yang tercatat saat ujian
const batchDari = (nik) => String(semuaRapor.find((r) => r.nik === 'NEOP|' + nik)?.data?.tbatch
  || semuaHasil.find((d) => nikDari(d) === nik && d.batch)?.batch || '').trim();
function perBatch(id) {
  const b = document.getElementById(id).value.trim();
  return b ? semuaHasil.filter((d) => batchDari(nikDari(d)) === b) : semuaHasil;
}

const poinB = (t) => (t <= 144 ? 0 : t <= 158 ? -1 : t <= 172 ? -2 : t <= 187 ? -5 : -10);

// Sama dengan hitungan lembar rapor: 100 + A + B + C + D, per peserta (semua tanggal)
const POLA_TES = [/def.*(sub|suba|setting)/, /def.*taping/, /general/, /wire/, /material/, /sub assy|suba/];
function hitungTotalRapor(nik) {
  const milik = semuaHasil.filter((d) => nikDari(d) === nik);
  const fa = (d) => (/final|^fa$/i.test(String(d.nama_area || '').trim()) ? 0 : 1);
  milik.sort((a, b) => fa(a) - fa(b));
  const slot = new Map();
  milik.forEach((d) => {
    const nama = String(d.nama_tes || '').toLowerCase().replace(/deff/g, 'def').replace(/[^a-z0-9]+/g, ' ');
    const i = POLA_TES.findIndex((p, n) => p.test(nama) && !(n === 5 && nama.includes('def')));
    const skor = d.skor_teori ?? d.skor;
    if (i >= 0 && !slot.has(i) && skor !== null && skor !== undefined && skor !== '') slot.set(i, Number(skor));
  });
  if (!slot.size) return null;
  const rata = Math.round(([...slot.values()].reduce((s, v) => s + v, 0) / slot.size) * 10) / 10;
  const a = rata >= 95.1 ? 0 : rata >= 90.1 ? -1 : rata >= 85.1 ? -2 : rata >= 80 ? -5 : -10;
  const isi = semuaRapor.filter((r) => r.nik === nik).sort((x, y) => String(x.tanggal).localeCompare(String(y.tanggal))).pop()?.data || {};
  // B: waktu tercepat Test 1-3 (= tercepat dari semua input hari 1-3 di check sheet), target 144 detik
  const neop = semuaRapor.find((r) => r.nik === 'NEOP|' + nik)?.data || {};
  const waktu = Object.keys(neop).filter((k) => /^c[123]-/.test(k)).map((k) => Number(neop[k])).filter((v) => v > 0);
  const b = waktu.length ? poinB(Math.min(...waktu)) : 0;
  const c = (isi.c || []).reduce((s, v) => s - 5 * (Number(v) || 0), 0);
  return Math.round((100 + a + b + c - (isi.d || []).length - 3 * (isi.k || []).length) * 10) / 10;
}

function renderStatistikDanRekap() {
  const data = perBatch('filter-batch');
  const set = (id, v) => { document.getElementById(id).textContent = v; };
  set('stat-peserta', new Set(data.map((d) => String(d.nik || '').trim().toUpperCase()).filter(Boolean)).size);
  set('stat-tes', data.length);
  renderTabelRekap();
}

function renderTabelRekap() {
  const kata = document.getElementById('filter-search').value.trim().toLowerCase();
  const area = document.getElementById('filter-area').value;
  const rows = perBatch('filter-batch').filter((d) => (!kata || String(d.nik || '').toLowerCase().includes(kata)) && (!area || d.nama_area === area));
  const tombol = 'class="px-2.5 py-1 text-[11px] font-semibold rounded-lg';
  document.getElementById('tbody-rekap').innerHTML = rows.length ? rows.map((d) => `
    <tr>
      <td class="p-3"><div class="font-bold">${escapeHtml(d.nama)}</div><div class="text-[11px]">${escapeHtml(d.nik || '-')}</div></td>
      <td class="p-3 text-xs">${escapeHtml(d.nama_area || '-')} / ${escapeHtml(d.nama_jobdesk || '-')}<br>${escapeHtml(d.nama_tes || '-')}</td>
      <td class="p-3"><input type="text" class="jai-input rv-batch" data-batch="${escapeHtml(nikDari(d))}" value="${escapeHtml(batchDari(nikDari(d)))}" placeholder="-" inputmode="numeric" aria-label="Batch" /></td>
      <td class="p-3 font-bold">${escapeHtml(formatAngka(hitungTotalRapor(nikDari(d), hariLokal(d.created_at))))}</td>
      <td class="p-3 whitespace-nowrap">
        <button type="button" data-action="nilai" data-id="${escapeHtml(d.id)}" ${tombol} bg-indigo-50 text-indigo-600">Nilai</button>
        <button type="button" data-action="raport" data-id="${escapeHtml(d.id)}" ${tombol} bg-slate-100">Raport</button>
        <button type="button" data-action="hapus-hasil" data-id="${escapeHtml(d.id)}" ${tombol} bg-red-50 text-red-600">Hapus</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="5" class="p-6 text-center">Tidak ada data.</td></tr>';
}

function bukaModalNilai(id) {
  const row = semuaHasil.find((d) => String(d.id) === String(id));
  if (!row) return;

  sedangDinilai = row;
  ttdTrainerBaruUploaded = null;

  const teori = row.skor_teori !== null && row.skor_teori !== undefined ? Number(row.skor_teori) : Number(row.skor || 0);
  const akhir = getSkorAkhir(row);

  document.getElementById('nilai-id').value = row.id;
  document.getElementById('modal-nilai-info').textContent = `${row.nama} (${row.nik}) • ${row.nama_tes || 'Tes Training'}`;
  document.getElementById('nilai-teori-display').textContent = formatAngka(teori);
  document.getElementById('nilai-praktik').value = row.skor_praktik !== null && row.skor_praktik !== undefined ? row.skor_praktik : '';
  document.getElementById('nilai-akhir').value = formatAngka(akhir);
  document.getElementById('nilai-auto-avg').checked = true;
  document.getElementById('nilai-status').value = row.status || 'REMEDIAL';
  document.getElementById('nilai-catatan').value = row.catatan_trainer || '';
  document.getElementById('nilai-nama-trainer').value = row.nama_trainer
    || localStorage.getItem('jai_last_trainer_name')
    || TRAINER_CREDENTIALS.username;

  const logWrap = document.getElementById('modal-nilai-log-wrap');
  if (Number(row.jumlah_pindah_tab || 0) > 0) {
    logWrap.classList.remove('hidden');
    document.getElementById('modal-nilai-log').textContent = row.log_pindah_tab || `Terdeteksi pindah tab ${row.jumlah_pindah_tab}x.`;
  } else {
    logWrap.classList.add('hidden');
  }

  updatePreviewModalNilai();
  document.getElementById('modal-nilai').classList.remove('hidden');

  setTimeout(() => {
    if (padTrainer) {
      padTrainer.resize(false);
      padTrainer.clear();
      if (isSafeImageDataUrl(row.ttd_trainer)) {
        padTrainer.loadDataURL(row.ttd_trainer);
      }
    }
  }, 60);
}

function tutupModalNilai() {
  document.getElementById('modal-nilai').classList.add('hidden');
  sedangDinilai = null;
}

function hitungSkorModalOtomatis() {
  if (!sedangDinilai || !document.getElementById('nilai-auto-avg').checked) {
    updatePreviewModalNilai();
    return;
  }
  const teori = sedangDinilai.skor_teori !== null && sedangDinilai.skor_teori !== undefined
    ? Number(sedangDinilai.skor_teori)
    : Number(sedangDinilai.skor || 0);
  const rawPraktik = document.getElementById('nilai-praktik').value.trim();

  let akhir = teori;
  if (rawPraktik !== '' && !Number.isNaN(Number(rawPraktik))) {
    akhir = (teori + Number(rawPraktik)) / 2;
  }
  document.getElementById('nilai-akhir').value = Math.round(akhir * 10) / 10;

  const tesRef = masterTests.find((t) => t.id === sedangDinilai.tes_id);
  const kkm = tesRef ? Number(tesRef.kkm) : 75;
  document.getElementById('nilai-status').value = akhir >= kkm ? 'LULUS' : 'REMEDIAL';

  updatePreviewModalNilai();
}

function updatePreviewModalNilai() {
  const val = Number(document.getElementById('nilai-akhir').value);
  const poin = hitungJudgementPoin(val);
  document.getElementById('nilai-judgement-preview').textContent = poin === null ? '-' : `${poin}`;
}

async function simpanPenilaian(e) {
  e.preventDefault();
  if (!sedangDinilai) return;

  const rawPraktik = document.getElementById('nilai-praktik').value.trim();
  const skorPraktik = rawPraktik === '' ? null : Number(rawPraktik);
  const skorAkhir = Number(document.getElementById('nilai-akhir').value);

  if (Number.isNaN(skorAkhir) || skorAkhir < 0 || skorAkhir > 100) {
    showToast('Skor Akhir harus antara 0 sampai 100.', 'warning');
    return;
  }

  const namaTrainer = document.getElementById('nilai-nama-trainer').value.trim();
  const catatan = document.getElementById('nilai-catatan').value.trim();
  const status = document.getElementById('nilai-status').value;
  const ttdData = padTrainer && !padTrainer.isEmpty() ? padTrainer.toDataURL() : ttdTrainerBaruUploaded;
  const poin = hitungJudgementPoin(skorAkhir);

  const btn = document.getElementById('btn-simpan-nilai');
  btn.disabled = true;
  btn.textContent = 'Menyimpan...';

  const { error } = await window.db
    .from('hasil_training')
    .update({
      skor_praktik: skorPraktik,
      skor_akhir: skorAkhir,
      skor: Math.round(skorAkhir),
      judgement_poin: poin,
      status,
      nama_trainer: namaTrainer || null,
      catatan_trainer: catatan || null,
      ttd_trainer: ttdData || null
    })
    .eq('id', sedangDinilai.id);

  btn.disabled = false;
  btn.textContent = 'Simpan Penilaian & TTD';

  if (error) {
    showToast(`Gagal menyimpan nilai: ${pesanErrorSupabase(error)}`, 'error');
    return;
  }

  if (namaTrainer) {
    try {
      localStorage.setItem('jai_last_trainer_name', namaTrainer);
    } catch (_) {
      // Abaikan
    }
  }

  showToast('Penilaian & tanda tangan tersimpan.', 'success');
  tutupModalNilai();
  await muatSemuaData();
}

async function hapusHasilTraining(id) {
  if (!confirm('Hapus catatan hasil ujian ini secara permanen?')) return;
  const { error } = await window.db.from('hasil_training').delete().eq('id', id);
  if (error) {
    showToast(`Gagal menghapus: ${pesanErrorSupabase(error)}`, 'error');
    return;
  }
  showToast('Data hasil ujian dihapus.', 'success');
  await muatSemuaData();
}

// ============================================================
// 4. TAB CETAK RAPORT (DIKELOMPOKKAN BERDASARKAN NIK)
// ============================================================
function renderDropdownRaport() {
  const datalist = document.getElementById('raport-nik-list');
  const hiddenNik = document.getElementById('raport-select-nik');
  const searchInput = document.getElementById('raport-search-nik');
  const prevNik = hiddenNik.value;

  const mapPeserta = new Map();
  semuaHasil.forEach((d) => {
    const nikKey = String(d.nik || '').trim().toUpperCase();
    if (!nikKey) return;
    if (!mapPeserta.has(nikKey)) {
      mapPeserta.set(nikKey, d.nama || nikKey);
    }
  });

  const entries = Array.from(mapPeserta.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  datalist.innerHTML = entries
    .map(([nik, nama]) => `<option value="${escapeHtml(nik)} — ${escapeHtml(nama)}"></option>`)
    .join('');

  if (prevNik && mapPeserta.has(prevNik)) {
    hiddenNik.value = prevNik;
    searchInput.value = `${prevNik} — ${mapPeserta.get(prevNik)}`;
  } else if (!searchInput.value.trim()) {
    hiddenNik.value = '';
  }
  renderRaport();
}

function bindRaportNikSearch() {
  const input = document.getElementById('raport-search-nik');
  input.addEventListener('input', () => {
    const teks = input.value.split(' — ')[0].trim().toUpperCase();
    const cocok = semuaHasil.find((d) => String(d.nik || '').trim().toUpperCase() === teks)
      || semuaHasil.find((d) => String(d.nama || '').trim().toUpperCase() === teks);
    document.getElementById('raport-select-nik').value = cocok ? String(cocok.nik || '').trim().toUpperCase() : '';
    renderRaport();
  });
}

const nikDari = (d) => String(d.nik || '').trim().toUpperCase();
function isiKategori() {
  document.querySelectorAll('#r-tbody [data-kat]').forEach((sel) => {
    const total = hitungTotalRapor(...sel.dataset.kat.split('|'));
    if (total !== null) sel.textContent = total >= 80 ? 'A' : 'B';
  });
}

function renderRaport() {
  const nik = document.getElementById('raport-select-nik').value;
  const area = document.getElementById('raport-filter-area').value;
  const batch = document.getElementById('raport-batch').value.trim();
  const rows = (nik || batch ? perBatch('raport-batch') : [])
    .filter((d) => (!nik || nikDari(d) === nik) && (!area || d.nama_area === area));
  const set = (id, v) => { document.getElementById(id).textContent = v; };
  const satu = nik && rows.length;
  set('r-tanggal-cetak', formatTanggal(new Date().toISOString()));
  set('r-nama', satu ? rows[0].nama || '-' : rows.length ? 'Semua peserta' : '-');
  set('r-nik', nik || '-');
  set('r-total-tes', rows.length);
  document.getElementById('r-tbody').innerHTML = rows.length ? rows.map((d) => `
    <tr>
      <td>${escapeHtml(nikDari(d))} ${escapeHtml(d.nama || '')}</td>
      <td>${escapeHtml(d.nama_area || '-')} / ${escapeHtml(d.nama_jobdesk || '-')}</td>
      <td>${escapeHtml(d.nama_tes || '-')}</td>
      <td>${escapeHtml(batchDari(nikDari(d)) || '-')}</td>
      <td class="is-num">${escapeHtml(formatAngka(getSkorAkhir(d)))}</td>
      <td data-kat="${escapeHtml(nikDari(d) + '|' + hariLokal(d.created_at))}">-</td>
    </tr>`).join('') : `<tr><td colspan="6" style="text-align:center;padding:28px;">${nik || batch ? 'Tidak ada data.' : 'Cari NIK atau batch.'}</td></tr>`;
  isiKategori();

  const catatan = rows.filter((d) => d.catatan_trainer);
  document.getElementById('r-catatan-box').classList.toggle('hidden', !catatan.length);
  document.getElementById('r-catatan-list').innerHTML = catatan
    .map((d) => `<li>${escapeHtml(d.nama_tes || 'Tes')}: ${escapeHtml(d.catatan_trainer)}</li>`).join('');

}

// ============================================================
// 5. TAB BANK SOAL (CRUD)
// ============================================================
async function muatBankSoal() {
  const tesId = document.getElementById('soal-tes').value;
  const container = document.getElementById('container-bank-soal');
  const badge = document.getElementById('soal-count-badge');

  if (!tesId) {
    soalAktif = [];
    badge.textContent = '0 soal';
    container.innerHTML = '<p class="text-center text-sm text-slate-400 py-6">Pilih Area Kerja, Jobdesk, dan Test di atas untuk melihat atau menambah soal.</p>';
    return;
  }

  container.innerHTML = '<p class="text-center text-sm text-slate-400 py-4">Memuat soal...</p>';
  const { data, error } = await window.db
    .from('bank_soal')
    .select('*')
    .eq('tes_id', tesId)
    .order('created_at', { ascending: true });

  if (error) {
    container.innerHTML = `<p class="text-center text-sm text-red-600 py-4">Error: ${escapeHtml(pesanErrorSupabase(error))}</p>`;
    return;
  }

  soalAktif = data || [];
  badge.textContent = `${soalAktif.length} soal`;

  if (soalAktif.length === 0) {
    container.innerHTML = '<p class="text-center text-sm text-slate-400 py-6">Belum ada soal untuk test ini. Tambahkan lewat form di atas.</p>';
    return;
  }

  container.innerHTML = soalAktif.map((s, idx) => `
    <div class="border border-slate-200 rounded-xl p-4 bg-white space-y-2">
      <div class="flex items-start justify-between gap-3">
        <p class="font-semibold text-sm text-slate-800">${idx + 1}. ${escapeHtml(s.pertanyaan)}</p>
        <div class="flex gap-1.5 shrink-0">
          <button type="button" data-action="edit-soal" data-id="${escapeHtml(s.id)}"
            class="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">Edit</button>
          <button type="button" data-action="hapus-soal" data-id="${escapeHtml(s.id)}"
            class="px-2.5 py-1 text-[11px] font-semibold bg-red-50 hover:bg-red-100 text-red-600 rounded-lg">Hapus</button>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
        ${['A', 'B', 'C', 'D'].map((huruf) => {
          const isKunci = s.kunci_jawaban === huruf;
          return `
            <div class="px-2.5 py-1.5 rounded-lg border ${isKunci ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600'}">
              ${huruf}. ${escapeHtml(s['opsi_' + huruf.toLowerCase()])} ${isKunci ? '✓' : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `).join('');
}

async function simpanSoal(e) {
  e.preventDefault();
  const tesId = document.getElementById('soal-tes').value;
  if (!tesId) {
    showToast('Pilih Area Kerja, Jobdesk, dan Test terlebih dahulu.', 'warning');
    return;
  }

  const soalId = document.getElementById('soal-id').value;
  const payload = {
    tes_id: tesId,
    pertanyaan: document.getElementById('soal-pertanyaan').value.trim(),
    opsi_a: document.getElementById('soal-opsi-a').value.trim(),
    opsi_b: document.getElementById('soal-opsi-b').value.trim(),
    opsi_c: document.getElementById('soal-opsi-c').value.trim(),
    opsi_d: document.getElementById('soal-opsi-d').value.trim(),
    kunci_jawaban: document.getElementById('soal-kunci').value
  };

  const btn = document.getElementById('btn-simpan-soal');
  btn.disabled = true;

  const { error } = soalId
    ? await window.db.from('bank_soal').update(payload).eq('id', soalId)
    : await window.db.from('bank_soal').insert([payload]);

  btn.disabled = false;

  if (error) {
    showToast(`Gagal menyimpan soal: ${pesanErrorSupabase(error)}`, 'error');
    return;
  }

  showToast(soalId ? 'Soal diperbarui.' : 'Soal ditambahkan.', 'success');
  resetFormSoal();
  await muatBankSoal();
}

function editSoal(id) {
  const s = soalAktif.find((item) => item.id === id);
  if (!s) return;
  document.getElementById('soal-id').value = s.id;
  document.getElementById('soal-pertanyaan').value = s.pertanyaan;
  document.getElementById('soal-opsi-a').value = s.opsi_a;
  document.getElementById('soal-opsi-b').value = s.opsi_b;
  document.getElementById('soal-opsi-c').value = s.opsi_c;
  document.getElementById('soal-opsi-d').value = s.opsi_d;
  document.getElementById('soal-kunci').value = s.kunci_jawaban;
  document.getElementById('soal-form-title').textContent = 'Edit Soal';
  document.getElementById('btn-simpan-soal').textContent = 'Update Soal';
  document.getElementById('btn-batal-edit-soal').classList.remove('hidden');
  document.getElementById('form-soal').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetFormSoal() {
  document.getElementById('form-soal').reset();
  document.getElementById('soal-id').value = '';
  document.getElementById('soal-form-title').textContent = 'Tambah Soal Baru';
  document.getElementById('btn-simpan-soal').textContent = 'Simpan Soal';
  document.getElementById('btn-batal-edit-soal').classList.add('hidden');
}

async function hapusSoal(id) {
  if (!confirm('Hapus soal ini?')) return;
  const { error } = await window.db.from('bank_soal').delete().eq('id', id);
  if (error) {
    showToast(`Gagal menghapus soal: ${pesanErrorSupabase(error)}`, 'error');
    return;
  }
  showToast('Soal dihapus.', 'success');
  await muatBankSoal();
}

// ============================================================
// 6. TAB MASTER DATA (AREA, JOBDESK, DAFTAR TES)
// ============================================================
function renderMasterLists() {
  const listArea = document.getElementById('list-area');
  listArea.innerHTML = masterAreas.length === 0
    ? '<li class="text-slate-400 italic">Belum ada area kerja.</li>'
    : masterAreas.map((a) => `
      <li class="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
        <span class="font-semibold truncate">${escapeHtml(a.nama_area)}</span>
        <div class="flex gap-1 shrink-0">
          <button type="button" data-action="edit-area" data-id="${escapeHtml(a.id)}" class="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded">Edit</button>
          <button type="button" data-action="hapus-area" data-id="${escapeHtml(a.id)}" class="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 rounded">Hapus</button>
        </div>
      </li>
    `).join('');

  const listJob = document.getElementById('list-jobdesk');
  listJob.innerHTML = masterJobdesks.length === 0
    ? '<li class="text-slate-400 italic">Belum ada jobdesk.</li>'
    : masterJobdesks.map((j) => {
      const area = masterAreas.find((a) => a.id === j.area_id);
      return `
        <li class="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
          <div class="min-w-0">
            <div class="font-semibold truncate">${escapeHtml(j.nama_jobdesk)}</div>
            <div class="text-[10px] text-slate-400">${escapeHtml(area ? area.nama_area : '-')}</div>
          </div>
          <div class="flex gap-1 shrink-0">
            <button type="button" data-action="edit-jobdesk" data-id="${escapeHtml(j.id)}" class="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded">Edit</button>
            <button type="button" data-action="hapus-jobdesk" data-id="${escapeHtml(j.id)}" class="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 rounded">Hapus</button>
          </div>
        </li>
      `;
    }).join('');

  const listTes = document.getElementById('list-tes');
  const jobId = document.getElementById('tes-jobdesk').value;
  const tesJob = masterTests.filter((t) => String(t.jobdesk_id) === jobId);
  listTes.innerHTML = tesJob.length === 0
    ? `<li class="text-slate-400 italic">${jobId ? 'Belum ada test di jobdesk ini.' : 'Pilih jobdesk dulu.'}</li>`
    : tesJob.map((t) => {
      const job = masterJobdesks.find((j) => j.id === t.jobdesk_id);
      const area = job ? masterAreas.find((a) => a.id === job.area_id) : null;
      return `
        <li class="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
          <div class="min-w-0">
            <div class="font-semibold truncate">${escapeHtml(t.judul_tes)}</div>
            <div class="text-[10px] text-slate-400">${escapeHtml(area ? area.nama_area : '-')} • ${escapeHtml(job ? job.nama_jobdesk : '-')} • ${escapeHtml(t.durasi_menit)} mnt • KKM ${escapeHtml(formatAngka(t.kkm))}</div>
          </div>
          <div class="flex gap-1 shrink-0">
            <button type="button" data-action="edit-tes" data-id="${escapeHtml(t.id)}" class="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 rounded">Edit</button>
            <button type="button" data-action="hapus-tes" data-id="${escapeHtml(t.id)}" class="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 rounded">Hapus</button>
          </div>
        </li>
      `;
    }).join('');
}

// CRUD Area Kerja
async function simpanArea(e) {
  e.preventDefault();
  const id = document.getElementById('area-id').value;
  const nama_area = document.getElementById('area-nama').value.trim();
  const { error } = id
    ? await window.db.from('area_kerja').update({ nama_area }).eq('id', id)
    : await window.db.from('area_kerja').insert([{ nama_area }]);
  if (error) {
    showToast(pesanErrorSupabase(error), 'error');
    return;
  }
  showToast(id ? 'Area diperbarui.' : 'Area ditambahkan.', 'success');
  resetFormArea();
  await muatSemuaData();
}

function isiFormEditArea(id) {
  const a = masterAreas.find((item) => item.id === id);
  if (!a) return;
  document.getElementById('area-id').value = a.id;
  document.getElementById('area-nama').value = a.nama_area;
  document.getElementById('btn-simpan-area').textContent = 'Update Area';
  document.getElementById('btn-batal-area').classList.remove('hidden');
}

function resetFormArea() {
  document.getElementById('form-area').reset();
  document.getElementById('area-id').value = '';
  document.getElementById('btn-simpan-area').textContent = 'Tambah Area';
  document.getElementById('btn-batal-area').classList.add('hidden');
}

async function hapusArea(id) {
  if (!confirm('Hapus Area Kerja ini? Semua Jobdesk, Test, dan Soal di dalamnya ikut terhapus (riwayat nilai peserta tetap tersimpan).')) return;
  const { error } = await window.db.from('area_kerja').delete().eq('id', id);
  if (error) {
    showToast(pesanErrorSupabase(error), 'error');
    return;
  }
  showToast('Area kerja dihapus.', 'success');
  await muatSemuaData();
}

// CRUD Jobdesk
async function simpanJobdesk(e) {
  e.preventDefault();
  const id = document.getElementById('jobdesk-id').value;
  const area_id = document.getElementById('jobdesk-area').value;
  const nama_jobdesk = document.getElementById('jobdesk-nama').value.trim();
  const { error } = id
    ? await window.db.from('jobdesk').update({ area_id, nama_jobdesk }).eq('id', id)
    : await window.db.from('jobdesk').insert([{ area_id, nama_jobdesk }]);
  if (error) {
    showToast(pesanErrorSupabase(error), 'error');
    return;
  }
  showToast(id ? 'Jobdesk diperbarui.' : 'Jobdesk ditambahkan.', 'success');
  resetFormJobdesk();
  await muatSemuaData();
}

function isiFormEditJobdesk(id) {
  const j = masterJobdesks.find((item) => item.id === id);
  if (!j) return;
  document.getElementById('jobdesk-id').value = j.id;
  document.getElementById('jobdesk-area').value = j.area_id;
  document.getElementById('jobdesk-nama').value = j.nama_jobdesk;
  document.getElementById('btn-simpan-jobdesk').textContent = 'Update Jobdesk';
  document.getElementById('btn-batal-jobdesk').classList.remove('hidden');
}

function resetFormJobdesk() {
  document.getElementById('form-jobdesk').reset();
  document.getElementById('jobdesk-id').value = '';
  document.getElementById('btn-simpan-jobdesk').textContent = 'Tambah Jobdesk';
  document.getElementById('btn-batal-jobdesk').classList.add('hidden');
}

async function hapusJobdesk(id) {
  if (!confirm('Hapus Jobdesk ini beserta seluruh Test & Soal di dalamnya?')) return;
  const { error } = await window.db.from('jobdesk').delete().eq('id', id);
  if (error) {
    showToast(pesanErrorSupabase(error), 'error');
    return;
  }
  showToast('Jobdesk dihapus.', 'success');
  await muatSemuaData();
}

// CRUD Daftar Test
async function simpanTes(e) {
  e.preventDefault();
  const id = document.getElementById('tes-id').value;
  const payload = {
    jobdesk_id: document.getElementById('tes-jobdesk').value,
    judul_tes: document.getElementById('tes-judul').value.trim(),
    durasi_menit: Number(document.getElementById('tes-durasi').value || 15),
    kkm: Number(document.getElementById('tes-kkm').value || 75)
  };
  if (!payload.jobdesk_id) {
    showToast('Pilih Jobdesk terlebih dahulu.', 'warning');
    return;
  }
  const { error } = id
    ? await window.db.from('daftar_tes').update(payload).eq('id', id)
    : await window.db.from('daftar_tes').insert([payload]);
  if (error) {
    showToast(pesanErrorSupabase(error), 'error');
    return;
  }
  showToast(id ? 'Test diperbarui.' : 'Test ditambahkan.', 'success');
  resetFormTes();
  await muatSemuaData();
}

function isiFormEditTes(id) {
  const t = masterTests.find((item) => item.id === id);
  if (!t) return;
  const job = masterJobdesks.find((j) => j.id === t.jobdesk_id);
  document.getElementById('tes-id').value = t.id;
  if (job) {
    document.getElementById('tes-area').value = job.area_id;
    isiDropdownJobdesk('tes-area', 'tes-jobdesk', null, job.id);
  }
  document.getElementById('tes-judul').value = t.judul_tes;
  document.getElementById('tes-durasi').value = t.durasi_menit;
  document.getElementById('tes-kkm').value = t.kkm;
  document.getElementById('btn-simpan-tes').textContent = 'Update Test';
  document.getElementById('btn-batal-tes').classList.remove('hidden');
}

function resetFormTes() {
  document.getElementById('form-tes').reset();
  document.getElementById('tes-id').value = '';
  document.getElementById('tes-durasi').value = 15;
  document.getElementById('tes-kkm').value = 75;
  isiDropdownJobdesk('tes-area', 'tes-jobdesk');
  document.getElementById('btn-simpan-tes').textContent = 'Tambah Test';
  document.getElementById('btn-batal-tes').classList.add('hidden');
}

async function hapusTes(id) {
  if (!confirm('Hapus Test ini beserta seluruh soal di dalamnya?')) return;
  const { error } = await window.db.from('daftar_tes').delete().eq('id', id);
  if (error) {
    showToast(pesanErrorSupabase(error), 'error');
    return;
  }
  showToast('Test dihapus.', 'success');
  await muatSemuaData();
}
// TTD rapor: sekali unggah, berlaku untuk semua peserta di satu tanggal
(() => {
const $ = (id) => document.getElementById(id);
const kunci = ['approved', 'checked'];
let data = {};
function tampil(pesan) {
  const t = $('raport-batch').value.trim();
  kunci.forEach((k) => {
    $('ttd-nama-' + k).disabled = $('ttd-file-' + k).disabled = !t;
    $('ttd-nama-' + k).value = data['nama_' + k] ?? (k === 'approved' ? 'WWI' : 'NUR');
    $('ttd-img-' + k).hidden = !data[k];
    if (data[k]) $('ttd-img-' + k).src = data[k];
  });
  $('ttd-status').textContent = pesan || (t ? '' : 'Pilih batch dulu.');
}
async function muat() {
  const t = $('raport-batch').value.trim();
  kunci.forEach((k) => { $('ttd-file-' + k).value = ''; });
  data = {};
  if (!t) return tampil();
  const r = await window.db.from('rapor_penilaian').select('*');
  if ($('raport-batch').value.trim() !== t) return;
  data = (r.data || []).find((x) => x.nik === '_TTD|' + t)?.data || {};
  tampil(r.error ? 'Gagal memuat: ' + r.error.message : '');
}
function kecil(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 500 / img.width);
      const c = document.createElement('canvas');
      c.width = img.width * s; c.height = img.height * s;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/png'));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
async function simpan(kolom, nilai) {
  const batch = $('raport-batch').value.trim();
  data = { ...data, [kolom]: nilai };
  const { error } = await window.db.from('rapor_penilaian').upsert({ nik: '_TTD|' + batch, tanggal: TGL_TETAP, data });
  tampil(error ? 'Gagal menyimpan: ' + error.message : 'Tersimpan');
}
document.addEventListener('DOMContentLoaded', () => {
  $('raport-batch').addEventListener('input', muat);
  kunci.forEach((k) => {
    $('ttd-nama-' + k).addEventListener('change', (e) => simpan('nama_' + k, e.target.value));
    $('ttd-file-' + k).addEventListener('change', async (e) => {
      if (e.target.files[0]) await simpan(k, await kecil(e.target.files[0]));
    });
  });
});
})();

// Saran NIK saat diketik, di Hasil Training dan Cetak Raport
document.addEventListener('DOMContentLoaded', () => {
['filter-search', 'raport-search-nik'].forEach((id) => {
  const input = document.getElementById(id);
  const box = document.createElement('div');
  box.className = 'rv-saran';
  box.hidden = true;
  input.after(box);
  let peserta = [];
  const cari = () => {
    const q = input.value.trim().toUpperCase();
    const cocok = q ? peserta.filter(([nik]) => nik.includes(q)) : [];
    box.hidden = !q || (cocok.length === 1 && cocok[0][0] === q);
    box.textContent = '';
    const info = document.createElement('p');
    info.textContent = cocok.length ? `${cocok.length} NIK cocok` : 'NIK tidak ditemukan';
    box.append(info);
    cocok.slice(0, 50).forEach(([nik, nama]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${nik} - ${nama}`;
      b.onclick = () => {
        input.value = nik;
        input.dispatchEvent(new Event('input'));
        box.hidden = true;
      };
      box.append(b);
    });
  };
  input.addEventListener('focus', async () => {
    const { data } = await window.db.from('hasil_training').select('*').order('created_at', { ascending: false });
    peserta = [...new Map((data || []).map((d) => [String(d.nik || '').trim().toUpperCase(), d.nama || ''])).entries()].filter(([n]) => n).sort();
    cari();
  });
  input.addEventListener('input', cari);
  document.addEventListener('click', (e) => { if (!input.parentElement.contains(e.target)) box.hidden = true; });
});
});

// Area kerja: ketik untuk mencari, pengganti dropdown
document.addEventListener('DOMContentLoaded', () => {
['filter-area', 'raport-filter-area'].forEach((id) => {
  const select = document.getElementById(id);
  const wadah = document.createElement('div');
  wadah.className = 'rv-area';
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'jai-input';
  input.placeholder = 'Cari area kerja...';
  input.autocomplete = 'off';
  const box = document.createElement('div');
  box.className = 'rv-saran';
  box.hidden = true;
  wadah.append(input, box);
  select.after(wadah);
  select.style.display = 'none';
  const pilih = (nilai) => {
    select.value = nilai;
    select.dispatchEvent(new Event('change'));
  };
  const cari = () => {
    const q = input.value.trim().toLowerCase();
    const cocok = [...select.options].filter((o) => o.value && o.value.toLowerCase().includes(q));
    box.textContent = '';
    const info = document.createElement('p');
    info.textContent = cocok.length ? `${cocok.length} area cocok` : 'Area tidak ditemukan';
    box.append(info);
    cocok.forEach((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.value;
      b.onclick = () => { input.value = o.value; pilih(o.value); box.hidden = true; };
      box.append(b);
    });
    box.hidden = false;
  };
  input.addEventListener('focus', cari);
  input.addEventListener('input', () => {
    cari();
    const pas = [...select.options].find((o) => o.value.toLowerCase() === input.value.trim().toLowerCase());
    pilih(pas ? pas.value : '');
  });
  document.addEventListener('click', (e) => { if (!wadah.contains(e.target)) box.hidden = true; });
});
});
// Data trainer untuk check sheet, berlaku per tanggal
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id), f = ['nama', 'nik', 'batch'];
  const muat = async () => {
    const t = $('raport-batch').value.trim();
    f.forEach((k) => { $('trn-' + k).value = ''; $('trn-' + k).disabled = true; });
    $('trn-status').textContent = t ? 'Memuat...' : 'Pilih batch dulu.';
    if (!t) return;
    const { data, error } = await window.db.from('rapor_penilaian').select('*');
    if ($('raport-batch').value.trim() !== t) return;
    if (error) { $('trn-status').textContent = 'Gagal memuat: ' + error.message; return; }
    const isi = data.find((r) => r.nik === '_TRAINER|' + t)?.data || {};
    f.forEach((k) => { $('trn-' + k).value = isi[k] || ''; $('trn-' + k).disabled = false; });
    $('trn-status').textContent = '';
  };
  $('raport-batch').addEventListener('input', muat);
  f.forEach((k) => $('trn-' + k).addEventListener('change', async () => {
    const data = Object.fromEntries(f.map((x) => [x, $('trn-' + x).value.trim()]));
    const { error } = await window.db.from('rapor_penilaian').upsert({ nik: '_TRAINER|' + $('raport-batch').value.trim(), tanggal: TGL_TETAP, data });
    $('trn-status').textContent = error ? 'Gagal menyimpan: ' + error.message : 'Tersimpan';
  }));
});
// Saran batch saat diketik
document.addEventListener('DOMContentLoaded', () => {
  ['filter-batch', 'raport-batch'].forEach((id) => {
    const input = document.getElementById(id);
    const box = document.createElement('div');
    box.className = 'rv-saran';
    box.hidden = true;
    input.after(box);
    const cari = () => {
      const q = input.value.trim();
      const jumlah = new Map();
      new Set(semuaHasil.map(nikDari)).forEach((nik) => {
        const b = batchDari(nik);
        if (b && b.includes(q)) jumlah.set(b, (jumlah.get(b) || 0) + 1);
      });
      box.textContent = '';
      const info = document.createElement('p');
      info.textContent = jumlah.size ? `${jumlah.size} batch cocok` : 'Batch tidak ditemukan';
      box.append(info);
      [...jumlah].sort((a, b) => a[0].localeCompare(b[0], 'id', { numeric: true })).forEach(([batch, n]) => {
        const tombol = document.createElement('button');
        tombol.type = 'button';
        tombol.textContent = `Batch ${batch} (${n} peserta)`;
        tombol.onclick = () => {
          input.value = batch;
          input.dispatchEvent(new Event('input'));
          input.dispatchEvent(new Event('change'));
          box.hidden = true;
        };
        box.append(tombol);
      });
      box.hidden = false;
    };
    input.addEventListener('focus', cari);
    input.addEventListener('input', (e) => { if (e.isTrusted) cari(); });
    document.addEventListener('click', (e) => { if (!input.parentElement.contains(e.target)) box.hidden = true; });
  });
});

window.addEventListener('message', (e) => {
  const frame = document.getElementById('frame-unduh');
  if (!frame || e.source !== frame.contentWindow || e.data !== 'rv-selesai') return;
  showToast('Unduhan selesai.', 'success');
  setTimeout(() => frame.remove(), 3000);
});
