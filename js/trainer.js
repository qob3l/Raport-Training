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
    tampilkanDashboard();
  } else {
    tampilkanLogin();
  }

  window.addEventListener('resize', () => {
    if (!document.getElementById('modal-nilai').classList.contains('hidden') && padTrainer) {
      padTrainer.resize(true);
    }
  });
});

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
  document.getElementById('filter-status').addEventListener('change', renderTabelRekap);

  // Event delegasi tombol tabel rekap
  document.getElementById('tbody-rekap').addEventListener('click', (e) => {
    const btnNilai = e.target.closest('[data-action="nilai"]');
    const btnRaport = e.target.closest('[data-action="raport"]');
    const btnHapus = e.target.closest('[data-action="hapus-hasil"]');
    if (btnNilai) bukaModalNilai(btnNilai.dataset.id);
    if (btnRaport) {
      const nik = String(btnRaport.dataset.nik || '').trim().toUpperCase();
      const row = semuaHasil.find((d) => String(d.nik || '').trim().toUpperCase() === nik);
      pilihTab('raport');
      document.getElementById('raport-select-nik').value = nik;
      document.getElementById('raport-search-nik').value = row ? `${nik} — ${row.nama || nik}` : nik;
      renderRaport();
    }
    if (btnHapus) hapusHasilTraining(btnHapus.dataset.id);
  });

  // Raport
  document.getElementById('raport-select-nik').addEventListener('change', renderRaport);
  document.getElementById('raport-filter-area').addEventListener('change', renderRaport);
  bindRaportNikSearch();
  document.getElementById('btn-print-raport').addEventListener('click', () => {
<<<<<<< Updated upstream
    const nik = document.getElementById('raport-select-nik').value;
=======
    const nik = String(document.getElementById('raport-select-nik').value || '').trim().toUpperCase();
>>>>>>> Stashed changes
    if (!nik) {
      showToast('Cari dan pilih NIK karyawan terlebih dahulu.', 'warning');
      return;
    }
<<<<<<< Updated upstream
    // Muat lembar SA di bingkai tersembunyi; lembar itu membuka jendela print sendiri
    document.getElementById('frame-cetak-sa')?.remove();
    const frame = document.createElement('iframe');
    frame.id = 'frame-cetak-sa';
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:600px;height:850px;border:0;';
    frame.src = `rapor-fa-sa.html?nik=${encodeURIComponent(nik)}&print=1`;
    document.body.appendChild(frame);
    showToast('Menyiapkan lembar SA...', 'success');
  });

  document.getElementById('btn-isi-sa')?.addEventListener('click', () => {
    const nik = document.getElementById('raport-select-nik').value;
    if (!nik) {
      showToast('Cari dan pilih NIK karyawan terlebih dahulu.', 'warning');
      return;
    }
    window.open(`rapor-fa-sa.html?nik=${encodeURIComponent(nik)}`, '_blank');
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

function renderStatistikDanRekap() {
  const nikUnik = new Set(semuaHasil.map((d) => String(d.nik || '').trim().toUpperCase()).filter(Boolean));
  const lulus = semuaHasil.filter((d) => d.status === 'LULUS').length;
  const remedial = semuaHasil.filter((d) => d.status !== 'LULUS').length;

  document.getElementById('stat-peserta').textContent = nikUnik.size;
  document.getElementById('stat-tes').textContent = semuaHasil.length;
  document.getElementById('stat-lulus').textContent = lulus;
  document.getElementById('stat-remedial').textContent = remedial;

  renderTabelRekap();
}

function renderTabelRekap() {
  const keyword = document.getElementById('filter-search').value.trim().toLowerCase();
  const filterArea = document.getElementById('filter-area').value;
  const filterStatus = document.getElementById('filter-status').value;

  const filtered = semuaHasil.filter((d) => {
    const cocokCari = !keyword
      || String(d.nama || '').toLowerCase().includes(keyword)
      || String(d.nik || '').toLowerCase().includes(keyword);
    const cocokArea = !filterArea || d.nama_area === filterArea;
    const cocokStatus = !filterStatus || d.status === filterStatus;
    return cocokCari && cocokArea && cocokStatus;
  });

  const tbody = document.getElementById('tbody-rekap');
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="p-6 text-center text-slate-400">Tidak ada data yang sesuai filter.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((d) => {
    const skorTeori = d.skor_teori !== null && d.skor_teori !== undefined ? d.skor_teori : d.skor;
    const skorAkhir = getSkorAkhir(d);
    const nikUpper = String(d.nik || '').trim().toUpperCase();
    const tabBadge = Number(d.jumlah_pindah_tab || 0) > 0
      ? `<span class="inline-block ml-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">Tab ${escapeHtml(d.jumlah_pindah_tab)}x</span>`
      : '';
    const ttdInfo = d.ttd_trainer
      ? '<span class="block text-[10px] text-emerald-600 font-medium mt-0.5">✓ TTD Trainer</span>'
      : '<span class="block text-[10px] text-amber-600 mt-0.5">Belum TTD</span>';

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3">
          <div class="font-bold text-slate-800">${escapeHtml(d.nama)}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(nikUpper || '-')}</div>
        </td>
        <td class="p-3">
          <div class="text-xs font-semibold text-indigo-700">${escapeHtml(d.nama_area || '-')} • ${escapeHtml(d.nama_jobdesk || '-')}</div>
          <div class="text-xs text-slate-600">${escapeHtml(d.nama_tes || 'Tes Lama (Pre-Update)')}${tabBadge}</div>
        </td>
        <td class="p-3 text-center text-[11px] text-slate-600 whitespace-nowrap">${escapeHtml(formatTanggal(d.created_at))}</td>
        <td class="p-3 text-center font-medium">${escapeHtml(formatAngka(skorTeori))}</td>
        <td class="p-3 text-center text-slate-600">${escapeHtml(formatAngka(d.skor_praktik))}</td>
        <td class="p-3 text-center font-bold text-slate-900">${escapeHtml(formatAngka(skorAkhir))}</td>
        <td class="p-3 text-center">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeStatusClass(d.status)}">${escapeHtml(d.status)}</span>
          ${ttdInfo}
        </td>
        <td class="p-3 text-center whitespace-nowrap space-x-1">
          <button type="button" data-action="nilai" data-id="${escapeHtml(d.id)}"
            class="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg">
            Nilai &amp; TTD
          </button>
          <button type="button" data-action="raport" data-nik="${escapeHtml(nikUpper)}"
            class="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
            Raport
          </button>
          <button type="button" data-action="hapus-hasil" data-id="${escapeHtml(d.id)}"
            class="px-2 py-1 text-[11px] font-semibold bg-red-50 hover:bg-red-100 text-red-600 rounded-lg">
            Hapus
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// Modal Nilai & TTD Trainer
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
=======
    window.open(`rapor-fa-sa.html?nik=${nik}`, "_blank");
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

  // Hapus TTD Trainer (bersihkan padTrainer + paksa clearRect kanvas)
  document.getElementById('btn-clear-ttd-trainer').addEventListener('click', () => {
    if (padTrainer && typeof padTrainer.clear === 'function') {
      padTrainer.clear();
    }
    const canvas = document.getElementById('canvas-ttd-trainer');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.beginPath();
    }
    ttdTrainerBaruUploaded = null;
    const inputUpload = document.getElementById('input-upload-ttd-trainer');
    if (inputUpload) inputUpload.value = '';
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

function renderStatistikDanRekap() {
  const nikUnik = new Set(semuaHasil.map((d) => String(d.nik || '').trim().toUpperCase()).filter(Boolean));
  const lulus = semuaHasil.filter((d) => d.status === 'LULUS').length;
  const remedial = semuaHasil.filter((d) => d.status !== 'LULUS').length;

  document.getElementById('stat-peserta').textContent = nikUnik.size;
  document.getElementById('stat-tes').textContent = semuaHasil.length;
  document.getElementById('stat-lulus').textContent = lulus;
  document.getElementById('stat-remedial').textContent = remedial;

  renderTabelRekap();
}

function renderTabelRekap() {
  const keyword = document.getElementById('filter-search').value.trim().toLowerCase();
  const filterArea = document.getElementById('filter-area').value;
  const filterStatus = document.getElementById('filter-status').value;

  const filtered = semuaHasil.filter((d) => {
    const cocokCari = !keyword
      || String(d.nama || '').toLowerCase().includes(keyword)
      || String(d.nik || '').toLowerCase().includes(keyword);
    const cocokArea = !filterArea || d.nama_area === filterArea;
    const cocokStatus = !filterStatus || d.status === filterStatus;
    return cocokCari && cocokArea && cocokStatus;
  });

  const tbody = document.getElementById('tbody-rekap');
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="p-6 text-center text-slate-400">Tidak ada data yang sesuai filter.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((d) => {
    const skorTeori = d.skor_teori !== null && d.skor_teori !== undefined ? d.skor_teori : d.skor;
    const skorAkhir = getSkorAkhir(d);
    const nikUpper = String(d.nik || '').trim().toUpperCase();
    const tabBadge = Number(d.jumlah_pindah_tab || 0) > 0
      ? `<span class="inline-block ml-1 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">Tab ${escapeHtml(d.jumlah_pindah_tab)}x</span>`
      : '';
    const ttdInfo = d.ttd_trainer
      ? '<span class="block text-[10px] text-emerald-600 font-medium mt-0.5">✓ TTD Trainer</span>'
      : '<span class="block text-[10px] text-amber-600 mt-0.5">Belum TTD</span>';

    return `
      <tr class="hover:bg-slate-50">
        <td class="p-3">
          <div class="font-bold text-slate-800">${escapeHtml(d.nama)}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(nikUpper || '-')}</div>
        </td>
        <td class="p-3">
          <div class="text-xs font-semibold text-indigo-700">${escapeHtml(d.nama_area || '-')} • ${escapeHtml(d.nama_jobdesk || '-')}</div>
          <div class="text-xs text-slate-600">${escapeHtml(d.nama_tes || 'Tes Lama (Pre-Update)')}${tabBadge}</div>
        </td>
        <td class="p-3 text-center text-[11px] text-slate-600 whitespace-nowrap">${escapeHtml(formatTanggal(d.created_at))}</td>
        <td class="p-3 text-center font-medium">${escapeHtml(formatAngka(skorTeori))}</td>
        <td class="p-3 text-center text-slate-600">${escapeHtml(formatAngka(d.skor_praktik))}</td>
        <td class="p-3 text-center font-bold text-slate-900">${escapeHtml(formatAngka(skorAkhir))}</td>
        <td class="p-3 text-center">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeStatusClass(d.status)}">${escapeHtml(d.status)}</span>
          ${ttdInfo}
        </td>
        <td class="p-3 text-center whitespace-nowrap space-x-1">
          <button type="button" data-action="nilai" data-id="${escapeHtml(d.id)}"
            class="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg">
            Nilai &amp; TTD
          </button>
          <button type="button" data-action="raport" data-nik="${escapeHtml(nikUpper)}"
            class="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg">
            Raport
          </button>
          <button type="button" data-action="hapus-hasil" data-id="${escapeHtml(d.id)}"
            class="px-2 py-1 text-[11px] font-semibold bg-red-50 hover:bg-red-100 text-red-600 rounded-lg">
            Hapus
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

// Modal Nilai & TTD Trainer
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
// 4. TAB CETAK RAPORT (TANPA BLOK TTD)
// ============================================================
function bindRaportNikSearch() {
  const searchInput = document.getElementById('raport-search-nik');
  const hiddenNik = document.getElementById('raport-select-nik');

  const syncFromInput = () => {
    const raw = searchInput.value.trim();
    if (!raw) {
      hiddenNik.value = '';
      renderRaport();
      return;
    }
    const nikPart = raw.split('—')[0].trim().toUpperCase();
    const cocokNik = semuaHasil.find((d) => String(d.nik || '').trim().toUpperCase() === nikPart);
    if (cocokNik) {
      hiddenNik.value = nikPart;
    } else {
      const lower = raw.toLowerCase();
      const cocokNama = semuaHasil.find((d) => String(d.nama || '').toLowerCase() === lower);
      hiddenNik.value = cocokNama ? String(cocokNama.nik || '').trim().toUpperCase() : '';
    }
    renderRaport();
  };

  searchInput.addEventListener('input', syncFromInput);
  searchInput.addEventListener('change', syncFromInput);
}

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
>>>>>>> Stashed changes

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

<<<<<<< Updated upstream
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

function renderRaport() {
  const nik = document.getElementById('raport-select-nik').value;
  const area = document.getElementById('raport-filter-area').value;
  const milik = nik ? semuaHasil.filter((d) => String(d.nik || '').trim().toUpperCase() === nik) : [];
  const rows = milik.filter((d) => !area || d.nama_area === area);
  const set = (id, v) => { document.getElementById(id).textContent = v; };
  const poinDari = (d) => d.judgement_poin ?? hitungJudgementPoin(getSkorAkhir(d));
  const remedial = rows.filter((d) => d.status !== 'LULUS').length;

  document.getElementById('btn-print-raport').disabled = rows.length === 0;
  set('r-tanggal-cetak', formatTanggal(new Date().toISOString()));
  set('r-nama', milik.length ? milik[0].nama || '-' : '-');
  set('r-nik', nik || '-');
  set('r-total-tes', rows.length);
  set('r-rata', rows.length ? formatAngka(Math.round(rows.reduce((s, d) => s + getSkorAkhir(d), 0) / rows.length * 10) / 10) : '-');
  set('r-total-poin', rows.length ? rows.reduce((s, d) => s + Number(poinDari(d) || 0), 0) : '-');
  set('r-status-umum', !rows.length ? '-' : remedial ? `${remedial} REMEDIAL` : 'LULUS SEMUA');

  document.getElementById('r-tbody').innerHTML = rows.length ? rows.map((d) => `
    <tr>
      <td>${escapeHtml(d.nama_area || '-')} / ${escapeHtml(d.nama_jobdesk || '-')}</td>
      <td>${escapeHtml(d.nama_tes || '-')}</td>
      <td>${escapeHtml(formatTanggal(d.created_at))}</td>
      <td class="is-num">${escapeHtml(formatAngka(d.skor_teori ?? d.skor))}</td>
      <td class="is-num">${escapeHtml(formatAngka(d.skor_praktik))}</td>
      <td class="is-num">${escapeHtml(formatAngka(getSkorAkhir(d)))}</td>
      <td class="is-num">${escapeHtml(poinDari(d) ?? '-')}</td>
      <td class="is-num">${escapeHtml(d.jumlah_pindah_tab || 0)}</td>
      <td>${escapeHtml(d.status || '-')}</td>
    </tr>`).join('')
    : `<tr><td colspan="9" style="text-align:center;padding:28px;">${nik ? 'Tidak ada data di area ini.' : 'Pilih karyawan di atas untuk menampilkan raport.'}</td></tr>`;

  const catatan = rows.filter((d) => d.catatan_trainer);
  document.getElementById('r-catatan-box').classList.toggle('hidden', !catatan.length);
  document.getElementById('r-catatan-list').innerHTML = catatan
    .map((d) => `<li>${escapeHtml(d.nama_tes || 'Tes')}: ${escapeHtml(d.catatan_trainer)}</li>`).join('');

=======
function renderRaport() {
  const nik = String(document.getElementById('raport-select-nik').value || '').trim().toUpperCase();
  const filterArea = document.getElementById('raport-filter-area').value;
  const tbody = document.getElementById('r-tbody');
  const btnPrint = document.getElementById('btn-print-raport');
  const catatanBox = document.getElementById('r-catatan-box');
  const catatanList = document.getElementById('r-catatan-list');

  document.getElementById('r-tanggal-cetak').textContent = `Dicetak: ${formatTanggal(new Date().toISOString())}`;

  if (!nik) {
    btnPrint.disabled = true;
    document.getElementById('r-nama').textContent = '-';
    document.getElementById('r-nik').textContent = '-';
    document.getElementById('r-rata').textContent = '-';
    document.getElementById('r-total-poin').textContent = '-';
    document.getElementById('r-status-umum').textContent = '-';
    document.getElementById('r-total-tes').textContent = '0';
    catatanBox.classList.add('hidden');
    tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: var(--ink-secondary); padding: 28px;">Pilih karyawan di atas untuk menampilkan raport.</td></tr>';
    return;
  }

  const riwayat = semuaHasil.filter((d) => {
    const cocokNik = String(d.nik || '').trim().toUpperCase() === nik;
    const cocokArea = !filterArea || d.nama_area === filterArea;
    return cocokNik && cocokArea;
  });

  if (riwayat.length === 0) {
    btnPrint.disabled = true;
    tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: var(--ink-secondary); padding: 28px;">Tidak ada data untuk filter area yang dipilih.</td></tr>';
    return;
  }

  btnPrint.disabled = false;
  const terbaru = riwayat[0];
  const rata = riwayat.reduce((acc, d) => acc + getSkorAkhir(d), 0) / riwayat.length;
  const totalPoin = riwayat.reduce((acc, d) => acc + Number(d.judgement_poin ?? hitungJudgementPoin(getSkorAkhir(d)) ?? 0), 0);
  const jumlahLulus = riwayat.filter((d) => d.status === 'LULUS').length;

  document.getElementById('r-nama').textContent = terbaru.nama || '-';
  document.getElementById('r-nik').textContent = nik;
  document.getElementById('r-rata').textContent = formatAngka(Math.round(rata * 10) / 10);
  document.getElementById('r-total-poin').textContent = `${totalPoin}`;
  document.getElementById('r-status-umum').textContent = `${jumlahLulus}/${riwayat.length} Lulus`;
  document.getElementById('r-total-tes').textContent = `${riwayat.length}`;

  tbody.innerHTML = riwayat.map((d) => {
    const teori = d.skor_teori !== null && d.skor_teori !== undefined ? d.skor_teori : d.skor;
    const akhir = getSkorAkhir(d);
    const poin = d.judgement_poin ?? hitungJudgementPoin(akhir) ?? '-';
    return `
      <tr>
        <td>${escapeHtml(d.nama_area || '-')} / ${escapeHtml(d.nama_jobdesk || '-')}</td>
        <td>${escapeHtml(d.nama_tes || 'Tes Training')}</td>
        <td class="mono">${escapeHtml(formatTanggal(d.created_at))}</td>
        <td class="is-num mono">${escapeHtml(formatAngka(teori))}</td>
        <td class="is-num mono">${escapeHtml(formatAngka(d.skor_praktik))}</td>
        <td class="is-num mono" style="font-weight: 700;">${escapeHtml(formatAngka(akhir))}</td>
        <td class="is-num mono">${escapeHtml(poin)}</td>
        <td class="is-num mono">${escapeHtml(d.jumlah_pindah_tab || 0)}x</td>
        <td><span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${badgeStatusClass(d.status)}">${escapeHtml(d.status)}</span></td>
      </tr>
    `;
  }).join('');

  const catatanListItems = riwayat.filter((d) => d.catatan_trainer && d.catatan_trainer.trim());
  if (catatanListItems.length > 0) {
    catatanBox.classList.remove('hidden');
    catatanList.innerHTML = catatanListItems
      .map((d) => `<li><strong>${escapeHtml(d.nama_tes || 'Tes')}:</strong> ${escapeHtml(d.catatan_trainer)}</li>`)
      .join('');
  } else {
    catatanBox.classList.add('hidden');
  }
>>>>>>> Stashed changes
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
  listTes.innerHTML = masterTests.length === 0
    ? '<li class="text-slate-400 italic">Belum ada test.</li>'
    : masterTests.map((t) => {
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