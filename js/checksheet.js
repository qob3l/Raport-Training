// Lembar CHECK SHEET NEOP (A4). Disimpan di tabel rapor_penilaian: nik 'NEOP|<nik>', tanggal tetap.
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id), db = window.db, TGL = '1970-01-01';
  const semua = {}, timer = {};
  let nik = '';
  const data = () => (semua[nik] ||= {});
  const H = [1, 2, 3];
  const urut = (n) => [...Array(n).keys()];
  const inp = (k, x = '') => `<input data-k="${k}" ${x} readonly tabindex="-1">`;
  const A = ['Kuku operator tidak panjang', 'Sub assy yang dikerjakan sesuai Instruction kanban', 'Standard jarak pegang circuit', 'Cara insert circuit tanpa seal rubber', 'Cara insert circuit dengan seal rubber', 'Insert circuit masuk VO', 'Cara insert circuit twist', 'Insert lurus lalu cek gata (Tarik-Tekan-Tarik-Tekan)', 'Sesuai swct, tidak wrong insert', 'Cara insert circuit sesuai standart (kiri bawah ke kanan bawah -- kiri atas ke kanan atas)'];
  const B = ['TPO', 'CROSS CIRCUIT', 'WRONG CAVITY', 'MISSING CIRCUIT', 'MISSING SPACER', 'CIRCUIT OVER', 'WRONG CIRCUIT', 'TERMINAL BENT UP/DOWN', 'SPACER NOT CLICK', ''];
  const D = ['Duct tidak tajam', 'Lampu led tidak mati dan switch berfungsi', 'Gutter depan belakang tidak sobek', 'Matting part tidak goyang dan switch berfungsi', 'Drawing sakhihame terlihat dan tidak sobek', 'Cover trolly sub assy tidak sobek / rusak'];
  const E = ['ABNORMAL CONDITION<br>STOP ( Hentikan proses kerja ) CALL ( Hubungi leader )<br>WAIT ( Tunggu instruksi leader/atasan )', 'ANDON SYSTEM<br>Andon YELLOW ( Memanggil atasan )<br>Andon RED ( Abnormalitas condition )', 'YOIDON (Bekerja bersama sama)<br>Home position ( Awal kerja,Setelah break dan Aklhir kerja )', 'TAG PROSES SAMPAI DISINI ( PSD )<br>Operator menggunakan tag proses sampai disini sesuai OS'];
  const kepala = (judul) => `<tr class="h"><th colspan="4" class="l">${judul}</th>${H.map(() => '<th colspan="2">RESULT</th>').join('')}</tr>`;
  const okng = (s, list, cls) => list.map((t, i) => `<tr class="${cls}"><td class="c">${i + 1}</td><td colspan="3">${t}</td>${H.map((h) => ['OK', 'NG'].map((v) => `<td class="pilih c" data-k="${s}${i}-${h}" data-v="${v}"><span>${v}</span></td>`).join('')).join('')}</tr>`).join('');
  const trial = (judul, rs) => `<tr class="h"><th colspan="4" rowspan="${rs}" class="l">${judul}</th><th colspan="4">TRIAL HARI KE-</th><th colspan="2" class="p">TES PRAKTEK</th></tr><tr>${H.map((h) => `<th colspan="2">${h}</th>`).join('')}</tr>`;
  const orang = (judul, p) => ['nama', 'nik', 'batch'].map((f) => `<div><b>${f.toUpperCase()}</b>: ${inp(p + f, `id="cs-${p}${f}"`)}</div>`).join('');

  const sheet = document.createElement('div');
  sheet.id = 'cs-sheet';
  sheet.innerHTML = `<div class="kop"><div><b>PT. JATIM AUTOCOMP INDONESIA</b><br><i>TRAINING SECTION</i></div><h1>CHECK SHEET NEOP INCLASS &nbsp;SUB ASSY</h1><em>CONFIDENTIAL</em></div>
  <table><colgroup><col style="width:7mm"><col style="width:61mm"><col style="width:9mm"><col style="width:11mm">${'<col style="width:17.66mm">'.repeat(6)}</colgroup>
  <tr class="h"><th colspan="4">TRAINEE</th><th colspan="5">TRAINER</th><th>LINE SPEED<br>(Detik)</th></tr>
  <tr class="org"><td colspan="4">${orang('TRAINEE', 't')}</td><td colspan="5">${orang('TRAINER', 'p')}</td><th>144</th></tr>
  <tr class="h"><th colspan="4" class="l">RUMUS TARGET CYCLE TIME (Detik)</th><th colspan="6">TRIAL HARI KE-</th></tr>
  <tr class="rumus"><td colspan="4"><b>x %</b> = <i>LS</i> + [(100 − <i>x</i>)% × <i>LS</i>]</td>${H.map((h) => `<th colspan="2">${h}</th>`).join('')}</tr>
  ${kepala('A. STANDARD REQUIREMENT')}${okng('a', A, 'ra')}
  ${trial('B. QUALITY PRODUCT', 3)}<tr>${H.map(() => '<th>Deffect</th><th>QTY</th>').join('')}</tr>
  ${B.map((t, i) => `<tr class="rb"><td colspan="2">${t && `A.${i + 1} &nbsp;${t}`}</td>${i ? '' : '<th rowspan="10" class="v"><span>ACTUAL QUALITY</span></th>'}<th>${i + 1}</th>${H.map((h) => ['d', 'q'].map((f) => `<td>${inp(`b${i}-${h}${f}`, 'type="number" min="0"')}</td>`).join('')).join('')}</tr>`).join('')}
  ${trial('C. MONITORING CYCLE TIME', 2)}
  ${urut(10).map((i) => `<tr class="rb">${i ? '' : '<td colspan="2" rowspan="10">* Tuliskan cycle time pengerjaan harness ( jika tidak bisa diambil cycle timenya tuliskan jumlah element yang dikerjakan per element totalnya)</td><th rowspan="10" class="v"><span>ACTUAL CYCLE TIME (Detik)</span></th>'}<th>${i + 1}</th>${H.map((h) => `<td colspan="2" class="c" data-ct="c${h}-${i}"></td>`).join('')}</tr>`).join('')}
  ${kepala('D. ABNORMALITAS')}${okng('d', D, 'rd')}
  ${kepala('E. CONVEYOR SYSTEM')}${okng('e', E, 're')}
  </table>`;
  $('sheet-zoom-wrap').after(sheet);

  const modal = document.createElement('div');
  modal.id = 'cs-modal'; modal.className = 'no-print'; modal.hidden = true;
  modal.innerHTML = `<div><header><h3>Input Cycle Time</h3><p id="cs-siapa"></p></header><section><label class="hari">Hari ke- <select id="cs-hari">${H.map((h) => `<option>${h}</option>`).join('')}</select></label><small>Satuan detik</small>
    <div class="grid">${urut(10).map((i) => `<label>Tes ${i + 1}<input type="number" inputmode="decimal" min="1" step="any" placeholder="detik" data-i="${i}"></label>`).join('')}</div><p id="cs-pesan" role="alert"></p><button type="button" id="cs-tutup">Selesai</button></section></div>`;
  document.body.appendChild(modal);

  const tab = document.createElement('div');
  tab.className = 'cs-tab no-print';
  tab.innerHTML = '<button type="button" class="on">RAPOR</button><button type="button">CHECK SHEET NEOP</button><button type="button" id="cs-ct" hidden>Input Cycle Time (Karyawan)</button><small id="cs-status"></small>';
  const panel = $('btn-print').parentElement;
  panel.prepend(tab);

  const css = document.createElement('style');
  css.textContent = `.cs-tab{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px}.cs-tab button{padding:10px;font:700 12px sans-serif;border:1px solid #16233b;border-radius:4px;background:#fff;color:#16233b;cursor:pointer}.cs-tab .on{background:#16233b;color:#fff}.cs-tab #cs-ct,.cs-tab small{grid-column:1/-1}.cs-tab [hidden]{display:none}
  body.cs-mode #sheet-zoom-wrap,body.cs-mode .rv,body.cs-mode #rv-zip,body.cs-mode #rv-csv,body.cs-mode #rv-zip~.p-note,body:not(.cs-mode):not(.cs-render) #cs-sheet{display:none!important}
  #cs-sheet{width:210mm;min-height:297mm;flex:none;box-sizing:border-box;padding:8mm;background:#fff;color:#000;font:8pt/1.2 Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #cs-sheet .kop{display:grid;grid-template-columns:52mm 1fr 30mm;align-items:center;height:8mm}#cs-sheet h1{margin:0;border:1px solid #000;font-size:11.5pt;text-align:center;padding:1mm}#cs-sheet em{justify-self:center;border:1px solid #000;font:700 7pt Arial;padding:1mm 2mm}
  #cs-sheet table{width:194mm;table-layout:fixed;border-collapse:collapse}#cs-sheet th,#cs-sheet td{border:1px solid #000;padding:0 1mm;height:3.4mm;overflow:hidden}#cs-sheet .c{text-align:center}#cs-sheet .l{text-align:left}
  #cs-sheet .h th{background:#d9d9d9;height:4mm}#cs-sheet .h th.l{background:#bfbfbf}#cs-sheet .h th[colspan="2"]{background:#fff}#cs-sheet .h th.p{background:#fde9d9}#cs-sheet .org td{height:18mm}#cs-sheet .org div{display:flex;gap:2mm;line-height:5.5mm}#cs-sheet .org b{width:13mm}#cs-sheet .org input{text-align:left;flex:1}
  #cs-sheet .rumus>*{height:7mm}#cs-sheet .ra td{height:5.1mm}#cs-sheet .rd td{height:4.7mm}#cs-sheet .re td{height:12mm}#cs-sheet input{width:100%;border:0;padding:0;background:none;font:inherit;text-align:center;color:#000}
  #cs-sheet .pilih{cursor:pointer}#cs-sheet .pilih.on span{display:inline-block;border:1.5px solid #000;border-radius:50%;padding:0 1.5mm;font-weight:700}#cs-sheet .v span{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;font-size:6.5pt}
  body.cs-mode .panel>:not(.cs-tab,#cs-form,.rv-back){display:none!important}body:not(.cs-mode) #cs-form{display:none}
  #cs-form{font:12px sans-serif;margin-bottom:12px}#cs-form>label{display:grid;gap:4px;margin-bottom:8px;font-weight:700}#cs-form>label>*{padding:8px}#cs-form summary{font-weight:700;padding:10px 0;cursor:pointer;border-top:1px solid #cfc8b6}#cs-form .brs{display:grid;grid-template-columns:1fr 46px 46px;gap:4px;align-items:center;margin-bottom:5px}#cs-form .brs input{width:100%;box-sizing:border-box;padding:6px 2px;text-align:center}#cs-form .brs button{padding:6px 0;border:1px solid #16233b;border-radius:4px;background:#fff;color:#16233b;cursor:pointer}#cs-form .brs button.on{background:#16233b;color:#fff;font-weight:700}
  #cs-modal{position:fixed;inset:0;z-index:50;background:#0f172acc;display:flex;align-items:center;justify-content:center;font:16px sans-serif}#cs-modal[hidden]{display:none}#cs-modal>div{background:#fff;color:#16233b;border-radius:14px;width:min(640px,94vw);max-height:94vh;overflow:auto}#cs-modal header{background:#16233b;color:#fff;padding:18px 24px}#cs-modal h3{margin:0;font-size:22px}#cs-modal header p{margin:4px 0 0;opacity:.8}#cs-modal section{padding:20px 24px}#cs-modal .hari{font-weight:700;margin-right:12px}#cs-modal select{padding:8px 16px;font-size:16px}#cs-modal small{color:#645f52}
  #cs-modal .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0 8px}#cs-modal .grid label{font-weight:700;font-size:14px}#cs-modal input{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:14px;font-size:24px;text-align:center;border:2px solid #cfc8b6;border-radius:10px}#cs-modal input:focus{outline:none;border-color:#16233b;background:#f4f6fb}#cs-pesan{min-height:20px;color:#b91c1c;font-size:14px}#cs-tutup{width:100%;padding:14px;font-size:17px;font-weight:700;border:0;border-radius:10px;background:#16233b;color:#fff;cursor:pointer}`;
  document.head.appendChild(css);
  const cetak = document.createElement('style');
  cetak.textContent = '@media print{@page{size:A4;margin:0}html,body{width:210mm!important;height:auto!important;margin:0!important}#cs-sheet{display:block!important;zoom:1!important;margin:0!important;box-shadow:none!important}}';

  function isiModal() {
    modal.querySelectorAll('[data-i]').forEach((i) => { i.value = data()[`c${$('cs-hari').value}-${i.dataset.i}`] || ''; });
  }
  // isi lembar, lalu Test 1-3 di rapor = waktu tercepat hari 1-3
  function tampil() {
    const d = data();
    sheet.querySelectorAll('input[data-k]').forEach((i) => { i.value = d[i.dataset.k] || ''; });
    $('cs-tnama').value = $('meta-nama').value; $('cs-tnik').value = nik;
    const batch = window.rv?.batchDari(nik) || String(d.tbatch || '').trim();
    const t = (batch && semua['_T|' + batch]) || {};
    $('meta-batch').value = $('cs-tbatch').value = batch;
    ['nama', 'nik', 'batch'].forEach((f) => { $('cs-p' + f).value = t[f] || ''; });
    isiPanel();
    sheet.querySelectorAll('.pilih').forEach((c) => c.classList.toggle('on', d[c.dataset.k] === c.dataset.v));
    sheet.querySelectorAll('[data-ct]').forEach((c) => { c.textContent = d[c.dataset.ct] || ''; });
    H.forEach((h) => {
      const w = urut(10).map((i) => Number(d[`c${h}-${i}`])).filter((v) => v > 0);
      const el = $('ct-test-' + h);
      el.value = w.length ? Math.min(...w) : '';
      el.dispatchEvent(new Event('input'));
    });
  }
  function ubah(k, v) {
    if (!nik) return;
    const n = nik;
    data()[k] = v;
    tampil();
    $('cs-status').textContent = 'Menyimpan...';
    clearTimeout(timer[n]);
    timer[n] = setTimeout(async () => {
      const { error } = await db.from('rapor_penilaian').upsert({ nik: 'NEOP|' + n, tanggal: TGL, data: semua[n] });
      $('cs-status').textContent = error ? 'Gagal menyimpan: ' + error.message : 'Tersimpan';
    }, 500);
  }

  const form = document.createElement('div');
  form.id = 'cs-form';
  const pendek = (t) => t.split('<br>')[0];
  const cek = (judul, s, list) => `<details><summary>${judul}</summary>${list.map((t, i) => `<div class="brs"><span>${i + 1}. ${pendek(t)}</span>${['OK', 'NG'].map((v) => `<button type="button" data-p="${s}${i}" data-v="${v}">${v}</button>`).join('')}</div>`).join('')}</details>`;
  form.innerHTML = `<label>Batch trainee<input data-f="tbatch"></label><label>Hari ke-<select id="cs-hp">${H.map((h) => `<option>${h}</option>`).join('')}</select></label>
    ${cek('A. Standard Requirement', 'a', A)}
    <details><summary>B. Quality Product</summary><div class="brs"><span></span><b>Deffect</b><b>QTY</b></div>${B.map((t, i) => `<div class="brs"><span>${i + 1}. ${t}</span>${['d', 'q'].map((f) => `<input type="number" min="0" data-b="${i}" data-s="${f}">`).join('')}</div>`).join('')}</details>
    ${cek('D. Abnormalitas', 'd', D)}${cek('E. Conveyor System', 'e', E)}`;
  tab.after(form);
  const hp = () => form.querySelector('#cs-hp').value;
  function isiPanel() {
    const d = data();
    form.querySelector('[data-f]').value = d.tbatch || '';
    form.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', d[`${b.dataset.p}-${hp()}`] === b.dataset.v));
    form.querySelectorAll('[data-b]').forEach((i) => { i.value = d[`b${i.dataset.b}-${hp()}${i.dataset.s}`] || ''; });
  }
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    const k = `${b.dataset.p}-${hp()}`;
    ubah(k, data()[k] === b.dataset.v ? '' : b.dataset.v);
  });
  form.addEventListener('change', (e) => {
    const x = e.target;
    if (x.id === 'cs-hp') return isiPanel();
    ubah(x.dataset.f || `b${x.dataset.b}-${hp()}${x.dataset.s}`, x.value);
  });
  modal.addEventListener('change', (e) => {
    const x = e.target;
    if (!x.dataset.i) return;
    const salah = x.value !== '' && !(Number(x.value) > 0);
    $('cs-pesan').textContent = salah ? `Tes ${Number(x.dataset.i) + 1}: ${x.value} ditolak. Isi lebih dari 0 detik.` : '';
    if (salah) x.value = '';
    ubah(`c${$('cs-hari').value}-${x.dataset.i}`, x.value);
  });
  $('cs-hari').onchange = isiModal;
  $('cs-tutup').onclick = () => { modal.hidden = true; };
  $('cs-ct').onclick = () => {
    if (!nik) return alert('Pilih peserta dulu.');
    $('cs-siapa').textContent = `${$('meta-nama').value} (${nik})`;
    isiModal(); modal.hidden = false;
  };
  const [bRapor, bCs] = tab.querySelectorAll('button');
  const mode = (cs) => {
    document.body.classList.toggle('cs-mode', cs);
    bRapor.classList.toggle('on', !cs); bCs.classList.toggle('on', cs); $('cs-ct').hidden = !cs;
    if (cs) document.head.appendChild(cetak); else cetak.remove();
  };
  bRapor.onclick = () => mode(false);
  bCs.onclick = () => mode(true);

  $('select-karyawan').addEventListener('change', (e) => { nik = e.target.value; modal.hidden = true; tampil(); });
  if (db) db.from('rapor_penilaian').select('*').then(({ data: rows }) => {
    (rows || []).forEach((r) => {
      if (r.nik.startsWith('NEOP|')) semua[r.nik.slice(5)] = r.data;
      if (r.nik.startsWith('_TRAINER|')) semua['_T|' + r.nik.slice(9)] = r.data;
    });
    window.csSiap = true;
    if (nik) tampil();
  });
});