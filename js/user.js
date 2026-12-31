// ============================================================
// LOGIKA HALAMAN UJIAN KARYAWAN (USER)
// ============================================================

const NIK_PREFIX = '000';
const NIK_REGEX = /^000\d{3}$/;

let masterAreas = [];
let masterJobdesks = [];
let masterTests = [];
let masterLoaded = false;
let sedangMemuatMaster = false;

let dataPeserta = {};
let tesAktif = null;
let daftarSoal = [];
let sedangUjian = false;
let jumlahPindahTab = 0;
let logPindahTabList = [];
let timerInterval = null;
let sisaDetik = 0;
let sudahSubmit = false;

// ============================================================
// INISIALISASI
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btn-retry-area').addEventListener('click', () => {
    muatMasterPilihan();
  });

  document.getElementById('btn-ganti-identitas').addEventListener('click', () => {
    document.getElementById('page-select').classList.add('hidden');
    document.getElementById('page-start').classList.remove('hidden');
    document.getElementById('input-nik').focus();
  });

  setupNikInput();
  muatMasterPilihan();
});

// Nama dan batch diambil dari data karyawan berdasarkan NIK
let karyawan = null;
async function cariKaryawan(nik) {
  const isi = (nama, batch) => {
    document.getElementById('input-nama').value = nama;
    document.getElementById('input-batch').value = batch;
  };
  karyawan = null;
  isi('', '');
  if (!NIK_REGEX.test(nik)) return;
  const preview = document.getElementById('nik-preview');
  preview.textContent = 'Mencari...';
  const { data, error } = await window.db.rpc('cari_karyawan', { p_nik: nik });
  if (document.getElementById('input-nik').value !== nik) return;
  const baris = data && data[0];
  if (error || !baris) {
    preview.textContent = error ? 'Gagal mencari, ketik ulang NIK' : 'NIK belum terdaftar';
    preview.className = 'font-mono font-semibold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700';
    return;
  }
  karyawan = { nik, nama: baris.nama, batch: baris.batch || '' };
  isi(karyawan.nama, karyawan.batch);
  preview.textContent = 'Terdaftar';
}

function setupNikInput() {
  const inputNik = document.getElementById('input-nik');
  const preview = document.getElementById('nik-preview');

  const updatePreview = () => {
    const val = inputNik.value.replace(/\D/g, '').slice(0, 6);
    inputNik.value = val;

    if (NIK_REGEX.test(val)) {
      preview.textContent = 'Format valid';
      preview.className = 'font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700';
    } else if (val.length >= 3 && !val.startsWith(NIK_PREFIX)) {
      preview.textContent = 'Harus diawali 000';
      preview.className = 'font-mono font-semibold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700';
    } else {
      preview.textContent = `${val.length}/6 digit`;
      preview.className = 'font-mono font-semibold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600';
    }
  };

  inputNik.addEventListener('input', () => {
    updatePreview();
    cariKaryawan(inputNik.value);
  });
  updatePreview();
}

// ============================================================
// 1. LANGKAH 1: INPUT NAMA & NIK (WAJIB 6 DIGIT, AWALAN 000)
// ============================================================
document.getElementById('form-start').addEventListener('submit', async (e) => {
  e.preventDefault();

  const nik = document.getElementById('input-nik').value.replace(/\D/g, '').trim();

  if (!nik) {
    showToast('NIK wajib diisi.', 'warning');
    document.getElementById('input-nik').focus();
    return;
  }

  if (!nik.startsWith(NIK_PREFIX)) {
    showToast('NIK wajib diawali 000 (contoh: 000369).', 'warning');
    document.getElementById('input-nik').focus();
    return;
  }

  if (!NIK_REGEX.test(nik)) {
    showToast('NIK harus tepat 6 digit angka diawali 000 (contoh: 000369).', 'warning');
    document.getElementById('input-nik').focus();
    return;
  }

  if (!karyawan || karyawan.nik !== nik) {
    showToast('NIK belum terdaftar. Hubungi trainer.', 'warning');
    cariKaryawan(nik);
    return;
  }
  const { nama, batch } = karyawan;

  dataPeserta = { nama, nik };
  document.getElementById('select-peserta-info').textContent = `${nama} • NIK: ${nik}${batch ? ` • Batch ${batch}` : ''}`;
  document.getElementById('page-start').classList.add('hidden');
  document.getElementById('page-select').classList.remove('hidden');

  if (!masterLoaded && !sedangMemuatMaster) {
    await muatMasterPilihan();
  }
});

// ============================================================
// 2. MUAT PILIHAN BERTINGKAT: AREA → JOBDESK → TES
// ============================================================
async function muatMasterPilihan() {
  if (sedangMemuatMaster) return;
  sedangMemuatMaster = true;

  const selectArea = document.getElementById('select-area');
  const btnRetry = document.getElementById('btn-retry-area');
  btnRetry.classList.add('hidden');
  selectArea.innerHTML = '<option value="">Memuat area kerja...</option>';

  if (!window.db) {
    selectArea.innerHTML = '<option value="">Koneksi database belum siap</option>';
    btnRetry.classList.remove('hidden');
    showToast('Koneksi Supabase (config.js) belum termuat.', 'error');
    sedangMemuatMaster = false;
    return;
  }

  try {
    const [resArea, resJob, resTes] = await Promise.all([
      window.db.from('area_kerja').select('id, nama_area').order('nama_area'),
      window.db.from('jobdesk').select('id, area_id, nama_jobdesk').order('nama_jobdesk'),
      window.db.from('daftar_tes').select('id, jobdesk_id, judul_tes, durasi_menit, kkm').order('judul_tes')
    ]);

    if (resArea.error || resJob.error || resTes.error) {
      const err = resArea.error || resJob.error || resTes.error;
      selectArea.innerHTML = '<option value="">Gagal memuat area kerja</option>';
      btnRetry.classList.remove('hidden');
      showToast(`Gagal memuat master data: ${pesanErrorSupabase(err)}`, 'error');
      return;
    }

    masterAreas = resArea.data || [];
    masterJobdesks = resJob.data || [];
    masterTests = resTes.data || [];
    masterLoaded = true;

    if (masterAreas.length === 0) {
      selectArea.innerHTML = '<option value="">Belum ada Area Kerja (tambahkan lewat Mode Trainer)</option>';
      btnRetry.classList.remove('hidden');
      return;
    }

    selectArea.innerHTML = '<option value="">-- Pilih Area Kerja --</option>' +
      masterAreas.map((a) => `<option value="${escapeHtml(a.id)}">${escapeHtml(a.nama_area)}</option>`).join('');
  } catch (err) {
    selectArea.innerHTML = '<option value="">Koneksi gagal, coba muat ulang</option>';
    btnRetry.classList.remove('hidden');
    showToast(`Koneksi ke Supabase gagal: ${err.message || err}`, 'error');
  } finally {
    sedangMemuatMaster = false;
  }
}

document.getElementById('select-area').addEventListener('change', (e) => {
  const areaId = e.target.value;
  const selectJob = document.getElementById('select-jobdesk');
  const selectTes = document.getElementById('select-tes');
  document.getElementById('info-tes-preview').classList.add('hidden');

  selectTes.disabled = true;
  selectTes.innerHTML = '<option value="">-- Pilih Jobdesk dahulu --</option>';

  if (!areaId) {
    selectJob.disabled = true;
    selectJob.innerHTML = '<option value="">-- Pilih Area Kerja dahulu --</option>';
    return;
  }

  const jobFiltered = masterJobdesks.filter((j) => j.area_id === areaId);
  if (jobFiltered.length === 0) {
    selectJob.disabled = true;
    selectJob.innerHTML = '<option value="">Belum ada jobdesk di area ini</option>';
    return;
  }

  selectJob.disabled = false;
  selectJob.innerHTML = '<option value="">-- Pilih Jobdesk --</option>' +
    jobFiltered.map((j) => `<option value="${escapeHtml(j.id)}">${escapeHtml(j.nama_jobdesk)}</option>`).join('');
});

document.getElementById('select-jobdesk').addEventListener('change', (e) => {
  const jobId = e.target.value;
  const selectTes = document.getElementById('select-tes');
  document.getElementById('info-tes-preview').classList.add('hidden');

  if (!jobId) {
    selectTes.disabled = true;
    selectTes.innerHTML = '<option value="">-- Pilih Jobdesk dahulu --</option>';
    return;
  }

  const tesFiltered = masterTests.filter((t) => t.jobdesk_id === jobId);
  if (tesFiltered.length === 0) {
    selectTes.disabled = true;
    selectTes.innerHTML = '<option value="">Belum ada test untuk jobdesk ini</option>';
    return;
  }

  selectTes.disabled = false;
  selectTes.innerHTML = '<option value="">-- Pilih Test --</option>' +
    tesFiltered.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.judul_tes)}</option>`).join('');
});

document.getElementById('select-tes').addEventListener('change', (e) => {
  const tesId = e.target.value;
  const preview = document.getElementById('info-tes-preview');
  const tes = masterTests.find((t) => t.id === tesId);
  if (!tes) {
    preview.classList.add('hidden');
    return;
  }
  preview.innerHTML = `
    <span><strong>Durasi:</strong> ${escapeHtml(tes.durasi_menit)} menit</span>
    <span><strong>KKM Lulus:</strong> ${escapeHtml(formatAngka(tes.kkm))}</span>
    <span><strong>Pengawasan:</strong> Deteksi pindah tab aktif</span>
  `;
  preview.classList.remove('hidden');
});

// ============================================================
// 3. LANGKAH 2: MULAI UJIAN & AMBIL SOAL TANPA KUNCI (VIA RPC)
// ============================================================
document.getElementById('form-select-tes').addEventListener('submit', async (e) => {
  e.preventDefault();

  const areaId = document.getElementById('select-area').value;
  const jobId = document.getElementById('select-jobdesk').value;
  const tesId = document.getElementById('select-tes').value;

  const area = masterAreas.find((a) => a.id === areaId);
  const job = masterJobdesks.find((j) => j.id === jobId);
  const tes = masterTests.find((t) => t.id === tesId);

  if (!area || !job || !tes) {
    showToast('Pilih Area Kerja, Jobdesk, dan Test terlebih dahulu.', 'warning');
    return;
  }

  const btn = document.getElementById('btn-mulai');
  btn.disabled = true;
  btn.textContent = 'Menyiapkan soal...';

  try {
    const { data, error } = await window.db.rpc('ambil_soal_tes', { p_tes_id: tes.id });

    if (error) {
      showToast(`Gagal mengambil soal: ${pesanErrorSupabase(error)}`, 'error');
      return;
    }

    if (!data || data.length === 0) {
      showToast('Tes ini belum memiliki soal. Hubungi Trainer.', 'warning');
      return;
    }

    tesAktif = {
      ...tes,
      nama_area: area.nama_area,
      nama_jobdesk: job.nama_jobdesk
    };
    daftarSoal = data;
    sudahSubmit = false;

    tampilkanHalamanUjian();
  } catch (err) {
    showToast(`Koneksi ke Supabase gagal: ${err.message || err}`, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Mulai Kerjakan Soal';
  }
});

function getDraftKey() {
  const prefix = window.APP_CONFIG?.DRAFT_PREFIX || 'jai_draft_';
  return `${prefix}${dataPeserta.nik}_${tesAktif.id}`;
}

function simpanDraftJawaban() {
  if (!sedangUjian || !tesAktif) return;
  const jawaban = {};
  daftarSoal.forEach((s) => {
    const chosen = document.querySelector(`input[name="soal_${s.id}"]:checked`);
    if (chosen) jawaban[s.id] = chosen.value;
  });
  try {
    localStorage.setItem(getDraftKey(), JSON.stringify(jawaban));
  } catch (_) {
    // Abaikan jika storage penuh / diblokir browser
  }
}

function muatDraftJawaban() {
  try {
    const raw = localStorage.getItem(getDraftKey());
    if (!raw) return false;
    const saved = JSON.parse(raw);
    let restored = 0;
    Object.entries(saved).forEach(([soalId, huruf]) => {
      const radio = document.querySelector(`input[name="soal_${soalId}"][value="${huruf}"]`);
      if (radio) {
        radio.checked = true;
        restored++;
      }
    });
    return restored > 0;
  } catch (_) {
    return false;
  }
}

function hapusDraftJawaban() {
  try {
    if (tesAktif && dataPeserta.nik) {
      localStorage.removeItem(getDraftKey());
    }
  } catch (_) {
    // Abaikan
  }
}

function updateProgress() {
  let terjawab = 0;
  daftarSoal.forEach((s) => {
    if (document.querySelector(`input[name="soal_${s.id}"]:checked`)) terjawab++;
  });
  const persen = daftarSoal.length ? Math.round((terjawab / daftarSoal.length) * 100) : 0;
  document.getElementById('progress-bar').style.width = `${persen}%`;
  document.getElementById('progress-text').textContent = `${terjawab} / ${daftarSoal.length} dijawab`;
}

function getBobotSoal(soal) {
  const b = Number(soal?.bobot ?? soal?.poin ?? 1);
  return Number.isFinite(b) && b > 0 ? b : 1;
}

function renderLiveScoreSummary() {
  const badge = document.getElementById('live-score-badge');
  if (!badge) return;

  let poinDiperoleh = 0;
  let totalPoin = 0;

  daftarSoal.forEach((s) => {
    const bobot = getBobotSoal(s);
    totalPoin += bobot;
    const chosen = document.querySelector(`input[name="soal_${s.id}"]:checked`);
    if (!chosen || !s.kunci_jawaban) return;
    if (String(chosen.value).toUpperCase() === String(s.kunci_jawaban).toUpperCase()) {
      poinDiperoleh += bobot;
    }
  });

  badge.textContent = `Poin: ${formatAngka(poinDiperoleh)} / ${formatAngka(totalPoin)}`;
}

function updatePerQuestionFeedback(soal, chosenLetter) {
  const card = document.getElementById(`card-soal-${soal.id}`);
  if (!card) return;

  const fb = card.querySelector('.jai-q-feedback');

  const benar = String(chosenLetter).toUpperCase() === String(soal.kunci_jawaban).toUpperCase();
  if (benar) {
    fb.className = 'jai-q-feedback mt-3 text-xs font-semibold px-3 py-2 rounded-lg border bg-emerald-50 border-emerald-300 text-emerald-700';
    fb.textContent = '✓ Benar';
  } else {
    fb.className = 'jai-q-feedback mt-3 text-xs font-semibold px-3 py-2 rounded-lg border bg-red-50 border-red-300 text-red-700';
    fb.textContent = `✗ Salah. Kunci jawaban: ${soal.kunci_jawaban}`;
  }

  // Pilihan yang benar diberi warna hijau (warna pilihan bawaan tema adalah merah)
  const radioKunci = card.querySelector(`input[value="${soal.kunci_jawaban}"]`);
  if (radioKunci) {
    const label = radioKunci.closest('label');
    label.style.setProperty('background-color', '#ecfdf5', 'important');
    label.style.setProperty('border-color', '#047857', 'important');
    radioKunci.style.setProperty('accent-color', '#047857', 'important');
  }
}

// Kunci pilihan, ambil kunci jawaban dari server, lalu tampilkan benar/salah.
// Pilihan dikunci supaya jawaban tidak bisa diganti setelah kuncinya terlihat.
async function periksaJawaban(soal, chosenLetter) {
  const card = document.getElementById(`card-soal-${soal.id}`);
  if (!card) return;
  const radios = card.querySelectorAll('input[type="radio"]');
  radios.forEach((r) => { r.disabled = true; });

  let fb = card.querySelector('.jai-q-feedback');
  if (!fb) {
    fb = document.createElement('div');
    fb.setAttribute('role', 'status');
    card.appendChild(fb);
  }
  fb.className = 'jai-q-feedback mt-3 text-xs font-medium px-3 py-2 rounded-lg border bg-slate-50 border-slate-200 text-slate-600';
  fb.textContent = 'Memeriksa jawaban...';

  try {
    const { data, error } = await window.db.rpc('kunci_soal', { p_soal_id: String(soal.id) });
    if (error) throw error;
    if (!data) throw new Error('Kunci jawaban soal ini belum diisi');
    soal.kunci_jawaban = String(data).trim().toUpperCase();
    updatePerQuestionFeedback(soal, chosenLetter);
    renderLiveScoreSummary();
  } catch (err) {
    // Jawaban tetap tercatat, jadi ujian masih bisa dilanjutkan dan dikirim
    console.error('Gagal memeriksa jawaban:', err);
    radios.forEach((r) => { r.disabled = false; });
    fb.textContent = `Jawaban ${chosenLetter} tercatat, tetapi benar/salahnya belum bisa dicek. `;
    const btnCek = document.createElement('button');
    btnCek.type = 'button';
    btnCek.className = 'underline font-semibold';
    btnCek.textContent = 'Cek lagi';
    btnCek.addEventListener('click', () => periksaJawaban(soal, chosenLetter));
    fb.appendChild(btnCek);
  }
}

function tampilkanHalamanUjian() {
  sedangUjian = true;
  jumlahPindahTab = 0;
  logPindahTabList = [];

  const badge = document.getElementById('violation-badge');
  badge.textContent = 'Pindah Tab: 0x';
  badge.className = 'bg-emerald-100 text-emerald-700 px-3.5 py-1.5 rounded-full text-xs font-bold';
  document.getElementById('tab-log').innerHTML = '';
  document.getElementById('box-log').classList.add('hidden');
  document.getElementById('tab-warning').classList.add('hidden');

  document.getElementById('page-start').classList.add('hidden');
  document.getElementById('page-select').classList.add('hidden');
  document.getElementById('page-result').classList.add('hidden');
  document.getElementById('page-quiz').classList.remove('hidden');

  document.getElementById('info-peserta').textContent = `${dataPeserta.nama} (${dataPeserta.nik})`;
  document.getElementById('info-tes').textContent = `${tesAktif.nama_area} • ${tesAktif.nama_jobdesk} • ${tesAktif.judul_tes}`;

  const container = document.getElementById('container-soal');
  container.innerHTML = daftarSoal.map((s, idx) => `
    <div id="card-soal-${escapeHtml(s.id)}" class="border border-slate-200 rounded-2xl p-5 bg-slate-50 transition">
      <p class="font-semibold text-sm md:text-base text-slate-800 mb-3">${idx + 1}. ${escapeHtml(s.pertanyaan)}</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-sm">
        ${['A', 'B', 'C', 'D'].map((huruf) => `
          <label class="flex items-start gap-2.5 p-3 bg-white border border-slate-200 rounded-xl cursor-pointer hover:border-indigo-400 transition">
            <input type="radio" name="soal_${escapeHtml(s.id)}" value="${huruf}" class="mt-0.5 accent-indigo-600" />
            <span><strong class="mr-1">${huruf}.</strong>${escapeHtml(s['opsi_' + huruf.toLowerCase()])}</span>
          </label>
        `).join('')}
      </div>
    </div>
  `).join('');

  container.querySelectorAll('input[type="radio"]').forEach((radio) => {
    radio.addEventListener('change', (ev) => {
      const card = ev.target.closest('[id^="card-soal-"]');
      if (card) card.classList.remove('border-red-400', 'bg-red-50/40');
      const soalId = ev.target.name.replace(/^soal_/, '');
      const soalObj = daftarSoal.find((item) => String(item.id) === String(soalId));
      if (soalObj) periksaJawaban(soalObj, ev.target.value);
      updateProgress();
      renderLiveScoreSummary();
      simpanDraftJawaban();
    });
  });

  if (muatDraftJawaban()) {
    daftarSoal.forEach((s) => {
      const chosen = document.querySelector(`input[name="soal_${s.id}"]:checked`);
      if (chosen) periksaJawaban(s, chosen.value);
    });
    showToast('Draf jawaban sebelumnya dipulihkan.', 'info');
  }
  updateProgress();
  renderLiveScoreSummary();
  mulaiTimer(Number(tesAktif.durasi_menit) * 60);
}

// ============================================================
// 4. TIMER HITUNG MUNDUR & ANTI PINDAH TAB
// ============================================================
function mulaiTimer(totalDetik) {
  hentikanTimer();
  sisaDetik = totalDetik;
  const timerEl = document.getElementById('quiz-timer');

  const render = () => {
    timerEl.textContent = formatDurasi(sisaDetik);
    if (sisaDetik <= 60) {
      timerEl.className = 'bg-red-600 text-white px-3.5 py-1.5 rounded-full text-xs font-mono font-bold animate-pulse';
    } else {
      timerEl.className = 'bg-slate-800 text-white px-3.5 py-1.5 rounded-full text-xs font-mono font-bold';
    }
  };

  render();
  timerInterval = setInterval(() => {
    sisaDetik--;
    render();
    if (sisaDetik <= 0) {
      hentikanTimer();
      showToast('Waktu habis! Jawaban dikumpulkan otomatis.', 'warning');
      kumpulkanJawaban(true);
    }
  }, 1000);
}

function hentikanTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function catatPindahTab() {
  jumlahPindahTab++;
  const jam = new Date().toLocaleTimeString('id-ID', { hour12: false });
  const pesanLog = `[${jam}] Meninggalkan tab ujian (${jumlahPindahTab}x)`;
  logPindahTabList.unshift(pesanLog);

  const badge = document.getElementById('violation-badge');
  badge.textContent = `Pindah Tab: ${jumlahPindahTab}x`;
  badge.className = 'bg-red-100 text-red-700 px-3.5 py-1.5 rounded-full text-xs font-bold';

  document.getElementById('box-log').classList.remove('hidden');
  const li = document.createElement('li');
  li.textContent = pesanLog;
  document.getElementById('tab-log').prepend(li);

  const warning = document.getElementById('tab-warning');
  warning.classList.remove('hidden');
  setTimeout(() => warning.classList.add('hidden'), 4000);
}

document.addEventListener('visibilitychange', () => {
  if (sedangUjian && document.hidden) {
    catatPindahTab();
  }
});

window.addEventListener('beforeunload', (e) => {
  if (sedangUjian && !sudahSubmit) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// ============================================================
// 5. KIRIM JAWABAN KE SERVER SUPABASE (RPC submit_ujian)
// ============================================================
document.getElementById('form-quiz').addEventListener('submit', (e) => {
  e.preventDefault();
  kumpulkanJawaban(false);
});

async function kumpulkanJawaban(otomatis = false) {
  if (sudahSubmit) return;

  const jawabanObj = {};
  let pertamaKosongIdx = -1;
  let pertamaKosongEl = null;

  daftarSoal.forEach((s, idx) => {
    const terpilih = document.querySelector(`input[name="soal_${s.id}"]:checked`);
    if (terpilih) {
      jawabanObj[s.id] = terpilih.value;
    } else if (pertamaKosongIdx === -1) {
      pertamaKosongIdx = idx;
      pertamaKosongEl = document.getElementById(`card-soal-${s.id}`);
    }
  });

  if (!otomatis && pertamaKosongIdx !== -1) {
    showToast(`Soal nomor ${pertamaKosongIdx + 1} belum dijawab.`, 'warning');
    if (pertamaKosongEl) {
      pertamaKosongEl.classList.add('border-red-400', 'bg-red-50/40');
      pertamaKosongEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return;
  }


  const btn = document.getElementById('btn-kumpul');
  btn.disabled = true;
  btn.textContent = 'Memeriksa & menyimpan...';
  sudahSubmit = true;
  hentikanTimer();


  try {
    const { data: hasil, error } = await window.db.rpc('submit_ujian', {
      p_nama: dataPeserta.nama,
      p_nik: dataPeserta.nik,
      p_tes_id: tesAktif.id,
      p_jawaban: jawabanObj,
      p_jumlah_pindah_tab: jumlahPindahTab,
      p_log_pindah_tab: logPindahTabList.join('\n'),
      p_ttd_peserta: null
    });

    if (error) {
      sudahSubmit = false;
      showToast(`Gagal menyimpan: ${pesanErrorSupabase(error)}`, 'error');
      if (!otomatis && sisaDetik > 0) mulaiTimer(sisaDetik);
      return;
    }

    sedangUjian = false;
    hapusDraftJawaban();
    document.getElementById('tab-warning').classList.add('hidden');

    document.getElementById('page-quiz').classList.add('hidden');
    document.getElementById('page-result').classList.remove('hidden');

    document.getElementById('res-info').textContent = `${hasil.nama} • NIK: ${hasil.nik}`;
    document.getElementById('res-tes').textContent = `${hasil.nama_area} • ${hasil.nama_jobdesk} • ${hasil.nama_tes}`;
    document.getElementById('res-tanggal').textContent = `Selesai: ${formatTanggal(hasil.created_at)}`;
    document.getElementById('res-skor').textContent = formatAngka(hasil.skor_teori);
    document.getElementById('res-detail').textContent = `Benar ${hasil.benar} dari ${hasil.total_soal} soal (KKM ${formatAngka(hasil.kkm)})`;
    document.getElementById('res-judgement').textContent = `Poin Judgement Standard: ${hasil.judgement_poin}`;
    document.getElementById('res-log-info').textContent = `Hasil & tanda tangan sudah tersimpan ke Supabase • Pindah tab tercatat: ${hasil.jumlah_pindah_tab}x`;

    const statusBadge = document.getElementById('res-status');
    statusBadge.textContent = hasil.status;
    statusBadge.className = `px-5 py-1.5 rounded-full text-sm font-bold ${badgeStatusClass(hasil.status)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    sudahSubmit = false;
    showToast(`Koneksi ke Supabase gagal: ${err.message || err}`, 'error');
    if (!otomatis && sisaDetik > 0) mulaiTimer(sisaDetik);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Kumpulkan Jawaban';
  }
}

// Kerjakan tes lain langsung ke halaman pilih tes tanpa ketik ulang nama/NIK
document.getElementById('btn-tes-lagi').addEventListener('click', () => {
  document.getElementById('page-result').classList.add('hidden');
  document.getElementById('page-select').classList.remove('hidden');
  document.getElementById('select-tes').value = '';
  document.getElementById('info-tes-preview').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});