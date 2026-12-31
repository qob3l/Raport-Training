// Revisi rapor: panel C & D, TTD per tanggal, simpan ke Supabase, ZIP, CSV
(() => {
  const qs = new URLSearchParams(location.search);
  const tgl = qs.get('tanggal') || '';
  const hari = (v) => new Date(v).toLocaleDateString('en-CA');
  let hasil = [];
  const asli = window.db;
  if (asli) {
    window.db = { from: (t) => t !== 'hasil_training' ? asli.from(t) : { select: (s) => ({ order: async (c, o) => {
      const r = await asli.from(t).select(s).order(c, o);
      // tanggal hanya menentukan PESERTA yang tampil; nilainya diambil dari semua tanggal
      const semua = r.data || [];
      const ikut = new Set(semua.filter((d) => !tgl || hari(d.created_at) === tgl).map((d) => norm(d.nik)));
      hasil = semua.filter((d) => ikut.has(norm(d.nik)));
      return { ...r, data: hasil };
    } }) } };
  }
  const $ = (id) => document.getElementById(id);
  const all = (s) => [...document.querySelectorAll(s)];
  const norm = (n) => String(n || '').trim().toUpperCase();
  const tglDari = (nik) => tgl || (hasil.find((d) => norm(d.nik) === nik) ? hari(hasil.find((d) => norm(d.nik) === nik).created_at) : '');
  const simpanan = {};
  // isian B, C, D: satu catatan per NIK, pakai tanggal tersimpan yang paling baru
  const tglNilai = (nik) => Object.keys(simpanan).filter((k) => k.startsWith(nik + '|')).map((k) => k.split('|')[1]).sort().pop() || tglDari(nik);
  let nikAktif = '', posisi = 0;
  const timers = {};

  async function ambil() {
    const { data, error } = await asli.from('rapor_penilaian').select('*');
    if (error) return alert('Tabel rapor_penilaian belum bisa dibaca. Jalankan file SQL di Supabase.\n' + error.message);
    data.forEach((r) => { simpanan[r.nik + '|' + r.tanggal] = r.data; });
  }
  async function simpan(nik, tanggal, data) {
    simpanan[nik + '|' + tanggal] = data;
    const { error } = await asli.from('rapor_penilaian').upsert({ nik, tanggal, data });
    $('rv-status').textContent = error ? 'Gagal menyimpan: ' + error.message : 'Tersimpan';
  }
  const jumlah = (v) => Math.round(Math.abs(Number(v) || 0) / 5);
  const centang = (tipe) => all(`#rv-d [data-${tipe}]`).filter((x) => x.checked).map((x) => +x.dataset[tipe]);
  function ubah() {
    if (!nikAktif) return;
    const data = { c: all('#rv-c input').map((i) => jumlah(i.value) || ''), d: centang('p'), k: centang('k') };
    const nik = nikAktif, t = tglNilai(nik);
    simpanan[nik + '|' + t] = data;
    $('rv-status').textContent = 'Menyimpan...';
    clearTimeout(timers[nik]);
    timers[nik] = setTimeout(() => simpan(nik, t, data), 500);
  }
  function isiDefect(i, v) {
    const el = document.querySelector(`[data-defect-qty="${i}"]`);
    el.value = v; el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function toggle(cls, i, on) {
    const cell = document.querySelector(`.${cls}[data-idx="${i}"]`);
    if (!!cell.textContent.trim() !== on) cell.click();
  }
  function ttd(t) {
    const d = simpanan['_TTD|' + t] || {};
    ['approved', 'checked'].forEach((k) => {
      const img = $('sig-img-' + k);
      if (d[k]) img.src = d[k]; else img.removeAttribute('src');
      img.style.display = d[k] ? 'block' : 'none';
      $('sig-ph-' + k).style.display = d[k] ? 'none' : 'inline';
      const nama = d['nama_' + k] ?? (k === 'approved' ? 'WWI' : 'NUR');
      $('sig-name-' + k).value = nama;
    });
  }
  function tampil(nik) {
    nikAktif = nik;
    const sel = $('select-karyawan');
    sel.value = nik; sel.dispatchEvent(new Event('change'));
    const t = tglDari(nik), d = simpanan[nik + '|' + tglNilai(nik)] || {};
    all('#rv-c input').forEach((inp, i) => {
      // data lama sempat menyimpan nilai fatal (negatif)
      const v = Number(d.c?.[i]) || 0, n = v < 0 ? jumlah(v) : v;
      inp.value = n ? -5 * n : ''; isiDefect(i, n || '');
    });
    [['p', 'proc-toggle', d.d], ['k', 'key-toggle', d.k]].forEach(([tipe, cls, arr]) => all(`#rv-d [data-${tipe}]`).forEach((x) => {
      x.checked = !!arr?.includes(+x.dataset[tipe]); toggle(cls, x.dataset[tipe], x.checked);
    }));
    ttd(t);
  }
  const peserta = () => [...new Set(hasil.map((d) => norm(d.nik)).filter(Boolean))].sort();
  function geser(i) {
    const list = peserta();
    if (!list.length) return;
    posisi = Math.max(0, Math.min(i, list.length - 1));
    tampil(list[posisi]);
    const nama = $('meta-nama').value;
    $('rv-posisi').textContent = `Rapor ${posisi + 1} dari ${list.length}`;
    $('rv-prev').disabled = posisi === 0;
    $('rv-next').disabled = posisi === list.length - 1;
    document.title = `(${posisi + 1}/${list.length}) Rapor ${nama}`;
  }
  function unduh(blob, nama) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove();
  }
  async function csv() {
    if (!tgl) return alert('Pilih tanggal dulu.');
    const rapi = (v) => String(v ?? '').replace(/\s+/g, ' ').replace(/[\u2013\u2014]/g, '-').trim();
    const teks = (id) => rapi($(id).value || $(id).textContent);
    const angka = (id) => teks(id).replace('.', ',');
    const nilai = [['General', 'tes-1'], ['Wire', 'tes-2'], ['Material', 'tes-3'], ['Sub Assy', 'tes-4'], ['Defect Sub Assy', 'tes-7'], ['Defect Taping', 'tes-8'],
      ['Rata-rata', 'avg-tes-display'], ['Potongan A', 'sum-a'], ['Potongan B', 'sum-b'], ['Potongan C', 'sum-c'], ['Potongan D', 'sum-d'], ['Total Nilai', 'final-total-nilai']];
    const namaLabel = (el) => rapi(el.closest('label').textContent);
    const baris = [['No', 'Tanggal', 'NIK', 'Nama', ...nilai.map((k) => k[0]), 'Kategori', 'Kesalahan Fatal', 'Tidak Dipahami']];
    peserta().forEach((nik, n) => {
      tampil(nik);
      const fatal = all('#rv-c input').filter((i) => i.value).map((i) => `${namaLabel(i)} (${i.value})`).join(', ');
      const paham = all('#rv-d input').filter((i) => i.checked).map(namaLabel).join(', ');
      baris.push([n + 1, tgl.split('-').reverse().join('/'), nik, teks('meta-nama'), ...nilai.map((k) => angka(k[1])),
        $('grade-a').classList.contains('circled') ? 'A' : $('grade-b').classList.contains('circled') ? 'B' : '', fatal || '-', paham || '-']);
    });
    const sel = (v, i) => {
      let s = String(v);
      if (i === 2 && /^\d+$/.test(s)) return `="${s}"`;
      if (/^[=+@]/.test(s)) s = "'" + s;
      return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    // baris "sep=;" membuat Excel memisah kolom dengan benar di pengaturan bahasa apa pun
    unduh(new Blob(['sep=;\r\n' + baris.map((b) => b.map(sel).join(';')).join('\r\n')], { type: 'text/csv' }), `rapor-${tgl}.csv`);
  }
  async function pdf(el, format, ukuran) {
    const png = await htmlToImage.toPng(el, { pixelRatio: 3, backgroundColor: '#fff', style: { transform: 'none', zoom: 1, margin: 0, boxShadow: 'none' },
      skipFonts: true, filter: (e) => (e.tagName === 'IMG' && !e.getAttribute('src')) ? false : !e.classList || !(e.classList.contains('no-print') || e.classList.contains('sig-placeholder')) });
    const doc = new jspdf.jsPDF({ unit: 'mm', format });
    doc.addImage(png, 'PNG', 0, 0, ukuran[0], ukuran[1], undefined, 'FAST');
    return doc.output('blob');
  }
  // dua file per peserta: rapor (A5) dan check sheet (A4)
  async function duaPdf(nik) {
    tampil(nik);
    document.body.classList.add('cs-render');
    try {
      await new Promise((r) => setTimeout(r, 150));
      const nama = `${nik}-${$('meta-nama').value}`.replace(/[\\/:*?"<>|]/g, '_');
      return [[`${nama}-rapor.pdf`, await pdf($('rapor-sheet'), 'a5', [148, 210])], [`${nama}-checksheet.pdf`, await pdf($('cs-sheet'), 'a4', [210, 297])]];
    } finally { document.body.classList.remove('cs-render'); }
  }
  const siap = () => (window.htmlToImage && window.jspdf && window.JSZip && window.csSiap) || (alert('Data atau library belum termuat. Coba lagi sebentar.'), false);
  async function cetak() {
    if (!nikAktif) return alert('Pilih peserta dulu.');
    if (!siap()) return;
    $('rv-status').textContent = 'Membuat PDF...';
    for (const [nama, blob] of await duaPdf(nikAktif)) unduh(blob, nama);
    $('rv-status').textContent = '2 PDF diunduh';
  }
  async function zip() {
    if (!tgl) return alert('Pilih tanggal dulu.');
    for (let i = 0; i < 50 && !window.csSiap; i++) await new Promise((r) => setTimeout(r, 100));
    if (!siap()) return;
    const z = new JSZip(), list = peserta();
    for (const [n, nik] of list.entries()) {
      $('rv-status').textContent = `Membuat PDF peserta ${n + 1} dari ${list.length}`;
      for (const [nama, blob] of await duaPdf(nik)) z.file(nama, blob);
    }
    unduh(await z.generateAsync({ type: 'blob' }), `rapor-${tgl}.zip`);
    $('rv-status').textContent = `${list.length * 2} PDF diunduh`;
  }
  window.rv = { tglDari };
  window.addEventListener('load', async () => {
    // ganti tombol cetak bawaan supaya langsung mengunduh PDF
    $('btn-print').replaceWith($('btn-print').cloneNode(true));
    $('btn-print').onclick = cetak;
    all('[id^="tes-"], [id^="ct-test"], #target-ct, [data-defect-qty], [data-defect-fatal], [id^="sig-name"]').forEach((i) => { i.readOnly = true; i.tabIndex = -1; });
    const css = document.createElement('style');
    css.textContent = '.toggle-cell,#sig-slot-approved,#sig-slot-checked,.mini-step-btn{pointer-events:none}.mini-step-btn,#select-karyawan,label[for="select-karyawan"],#btn-demo{display:none!important}.rv label{display:flex;justify-content:space-between;gap:8px;font-weight:400;margin:4px 0}.rv input[type=number]{width:56px}.rv h2{font-size:14px;margin:14px 0 4px;font-weight:700}@media screen{.panel>label,.panel>#input-cari-nik,.panel>#btn-refresh-db,.panel>.p-tools,.panel>.p-note:has(#db-status-badge),.panel>.p-note:has(#tb-ct-helper),.panel>#tb-ct-helper,.panel>.p-note:has(#tb-live-date){display:none!important}#toast,.toast{display:none!important}.panel>.tb-btn.primary{width:100%;margin-top:12px;padding:12px;font:700 14px sans-serif;background:#16233b;border:1px solid #16233b;color:#fff;border-radius:4px;cursor:pointer}.workspace{flex-direction:column;align-items:safe center;justify-content:flex-start}@media screen{.rv-geser{align-self:center;margin:-14px 0 12px;font:600 13px sans-serif;color:#645f52}.rv-geser button{position:fixed;top:50%;transform:translateY(-50%);z-index:5;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:1px solid #cfc8b6;border-radius:50%;background:#fbfaf6;color:#16233b;cursor:pointer}#rv-prev{left:20px}#rv-next{right:320px}.rv-geser button:hover:not(:disabled){background:#16233b;color:#fff}.rv-geser button:disabled{opacity:.3;cursor:default}}@media screen and (max-width:820px){.rv-geser button{top:auto;bottom:16px;transform:none}#rv-next{right:20px}}.rv-back{align-self:flex-start;padding:8px 14px;border:1px solid #16233b;border-radius:4px;color:#16233b;text-decoration:none;font-weight:600}}';
    document.head.appendChild(css);
    const label = (cls) => all('.' + cls).map((c) => [c.dataset.idx, c.previousElementSibling.textContent.trim()]).filter((x) => x[1]);
    const cek = (tipe, cls, poin) => label(cls).map(([i, t]) => `<label>${t} (${poin})<input type="checkbox" data-${tipe}="${i}"></label>`).join('');
    const nama = all('[data-defect-qty]').map((i) => i.closest('tr').querySelector('td.l').textContent.trim());
    const box = document.createElement('div');
    box.className = 'rv';
    box.innerHTML = `<h2>C. Nilai fatal (-5 per kesalahan)</h2><div id="rv-c">${nama.map((n) => `<label>${n}<input type="number" max="0" step="5"></label>`).join('')}</div>
      <h2>D. Yang tidak dipahami</h2><div id="rv-d">${cek('p', 'proc-toggle', -1)}${cek('k', 'key-toggle', -3)}</div>
      <p class="p-note" id="rv-status"></p>
`;
    $('btn-print').before(box);
    $('btn-print').textContent = 'Cetak PDF';
    $('btn-print').insertAdjacentHTML('afterend', `<p class="p-note">Rapor + check sheet peserta yang dibuka</p>
      <button type="button" id="rv-zip" class="tb-btn primary">Unduh ZIP</button><button type="button" id="rv-csv" class="tb-btn primary">Unduh CSV</button>
      <p class="p-note">Semua peserta di tanggal ini</p>`);
    const back = document.querySelector('.p-back');
    back.textContent = 'Kembali ke dashboard';
    back.className = 'rv-back';
    back.href = 'trainer.html#raport';
    back.addEventListener('click', () => {
      const p = new URLSearchParams({ tanggal: tglDari(nikAktif) });
      if (qs.get('nik')) p.set('nik', nikAktif);
      back.href = `trainer.html?${p}#raport`;
    });
    $('rv-c').onchange = (e) => { const n = jumlah(e.target.value); e.target.value = n ? -5 * n : ''; };
    $('rv-c').oninput = (e) => { isiDefect(all('#rv-c input').indexOf(e.target), jumlah(e.target.value) || ''); ubah(); };
    $('rv-d').onchange = (e) => { const p = e.target.dataset.p; toggle(p !== undefined ? 'proc-toggle' : 'key-toggle', p ?? e.target.dataset.k, e.target.checked); ubah(); };
    // ZIP dan CSV memakai tanggal tes peserta yang sedang dibuka
    const massal = (aksi, fn) => () => (tgl ? fn() : (location.search = `?tanggal=${tglDari(nikAktif)}&aksi=${aksi}`));
    $('rv-zip').onclick = massal('zip', () => zip().then(() => geser(posisi))); $('rv-csv').onclick = massal('csv', () => csv().then(() => geser(posisi)));
    $('tb-live-date').parentElement.style.display = 'none';
    // buang keterangan bawaan yang tidak perlu
    all('.panel > .p-note').forEach((p) => { if (p.textContent.startsWith('Ukuran kertas')) p.remove(); });
    // TGL TRAINING mengikuti tanggal tes, bukan hari ini
    const el = $('meta-tgl-training');
    const setTgl = () => { const t = tglDari(nikAktif); const v = t ? t.split('-').reverse().join('/') : ''; if (el.textContent !== v) el.textContent = v; };
    new MutationObserver(setTgl).observe(el, { childList: true, characterData: true, subtree: true });
    if (!asli) return;
    await ambil();
    for (let i = 0; i < 50 && $('select-karyawan').options.length < 2; i++) await new Promise((r) => setTimeout(r, 100));
    const cari = $('input-cari-nik'); cari.removeAttribute('list');
    cari.addEventListener('input', () => { if (peserta().includes(norm(cari.value))) tampil(norm(cari.value)); });
    const bar = document.createElement('nav');
    bar.className = 'no-print rv-geser';
    bar.innerHTML = '<button type="button" id="rv-prev" aria-label="Rapor sebelumnya"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span id="rv-posisi">Tidak ada rapor</span><button type="button" id="rv-next" aria-label="Rapor berikutnya"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>';
    const area = $('rapor-sheet').closest('.workspace');
    area.prepend(bar);
    $('rv-prev').onclick = () => geser(posisi - 1);
    $('rv-next').onclick = () => geser(posisi + 1);
    document.addEventListener('keydown', (e) => {
      if (e.target.closest('input, select, textarea')) return;
      if (e.key === 'ArrowLeft') geser(posisi - 1);
      if (e.key === 'ArrowRight') geser(posisi + 1);
    });
    let x = null;
    area.addEventListener('touchstart', (e) => { x = e.touches[0].clientX; }, { passive: true });
    area.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - x;
      if (Math.abs(dx) > 70) geser(posisi + (dx < 0 ? 1 : -1));
    }, { passive: true });
    geser(Math.max(0, peserta().indexOf(norm(qs.get('nik')))));
    setTgl();
    if (qs.get('aksi') === 'zip') { await zip(); geser(posisi); }
    if (qs.get('aksi') === 'csv') { await csv(); geser(posisi); }
    if (qs.get('print') === '1') window.print();
  });
})();