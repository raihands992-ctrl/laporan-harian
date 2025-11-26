// ngchild.js
// Module to handle NG Child form (updated: Part Name dropdown + Part No auto-fill, category list, child config)
(function () {
  // helpers
  const fld = (id) => document.getElementById(id);
  const pageNgChild = document.getElementById('page-ng-child');
  const tileNgChild = document.getElementById('tile-ng-child');

  // central elements
  const ng = {
    date: fld('ngChildDate'),
    pic: fld('ngChildPic'),
    globalPartNo: fld('ngChildPartNo'), // global part nomor (from INLINE_LINE_CONFIGS)
    model: fld('ngChildModel'),
    partName: fld('ngChildPartName'),   // new dropdown per model
    partCode: fld('ngChildPartCode'),   // readonly Part No auto-filled from partName (previously FII Id)
    qty: fld('ngChildQty'),
    category: fld('ngChildCategory'),
    imageFile: fld('ngChildImageFile'),
    imagePreview: fld('ngChildImagePreview'),
    note: fld('ngChildNote'),
    saveBtn: fld('ngChildSaveBtn'),
    resetBtn: fld('ngChildResetBtn'),
    notifSave: fld('ngChildNotifSave'),
    notifErr: fld('ngChildNotifErr'),
    tableBody: document.querySelector('#ngChildDataTable tbody'),
    emptyMsg: fld('ngChildEmptyMsg'),
    exportCsv: fld('ngChildExportCsv'),
    exportXlsx: fld('ngChildExportXlsx'),
    importFile: fld('ngChildImportFile'),
    prevBtn: fld('ngChildPrev'),
    nextBtn: fld('ngChildNext'),
    formArea: fld('ngChildFormArea')
  };

  // CHILD PART CONFIG: model -> [ { name, code }, ... ]
  const CHILD_PART_CONFIG = {
    "YHA": [
      { name: "BRACKET, MANF COVER", code: "67LA0-BKP09S" },
      { name: "O2 SENSOR BOSS", code: "534EP-S411" },
      { name: "CONE", code: "58M00-CN505S" },
      { name: "MANIFOLD UPR", code: "58M00-SH803S" },
      { name: "MANIFOLD LWR", code: "58M00-SH804S" },
      { name: "BRACKET", code: "77M10-BK010S" },
      { name: "FLANGE NO.2", code: "77M10-FL002S" },
      { name: "FLANGE NO.1", code: "58M00-FLP01S-001" },
      { name: "PIPE", code: "73K00-S408" },
      { name: "SENSOR BOSS", code: "73K00-S410" },
      { name: "CASE (BLANK SHEET)", code: "77M10-CA506S-001" },
      { name: "HONEYCOMB SUPPORTER", code: "14160-59R00" }
    ],
    "YR9": [
      { name: "BRACKET, MANF COVER", code: "67LA0-BKP90S" },
      { name: "O2 SENSOR BOSS", code: "534EP-S411" },
      { name: "SPACER", code: "67LA0-CLP10S" },
      { name: "PORT UPPER", code: "67LA0-SH503S" },
      { name: "PORT LOWER", code: "67LA0-SH504S" },
      { name: "BRACKET", code: "67LA0-BK008S" },
      { name: "FLANGE NO.2", code: "67LA0-FL002S" },
      { name: "FLANGE NO.1", code: "67LA0-FLP01S" },
      { name: "PIPE", code: "68K01-PP516S" },
      { name: "CASE(BLANK SHEET)", code: "67LA0-CA505S" },
      { name: "SUPPORTER HONEY COMB", code: "14160-67LA0" }
    ],
    "D73F": [
      { name: "BKT NO.3", code: "889FI-BK014S" },
      { name: "BOSS. SENSOR", code: "889FI-BS311S" },
      { name: "BRACKET NO.1", code: "D98E7-BKP09S" },
      { name: "BRACKET NO.2", code: "889FI-BK513S" },
      { name: "BRACKET NO.4", code: "889FI-BK015S" },
      { name: "BRACKET NO.5", code: "D73F0-BK016S" },
      { name: "CASE", code: "D73FI-CA006S-902-BL" },
      { name: "CONE NO.1", code: "889FI-CN505S-D" },
      { name: "MAT", code: "" },
      { name: "CONE NO.2", code: "D73F0-CN010S-D" },
      { name: "FLANGE NO.1", code: "D98E7-FLP01S" },
      { name: "FLANGE NO.2", code: "D73F0-FLP02S" },
      { name: "PIPE NO.1", code: "D73F0-PP009S" },
      { name: "SEAL MONOLITHIC CATALYST", code: "18456-B0030" },
      { name: "SHEEL LOWER", code: "889FI-SH804S-D" },
      { name: "SHEEL UPPER", code: "889FI-SH803S-D" }
    ],
    "D40": [
      { name: "SHELL、UPR", code: "889FI-SH803S" },
      { name: "SHELL、LWR", code: "889FI-SH804S" },
      { name: "BOSS. SENSOR", code: "889FI-BS311S" },
      { name: "BRACKET NO.2", code: "889FI-BK513S" },
      { name: "BRACKET NO.3", code: "889FI-BK014S" },
      { name: "BRACKET NO.4", code: "889FI-BK015S" },
      { name: "BRACKET NO.1", code: "D98E7-BKP09S" },
      { name: "BRACKET NO.5", code: "889FI-BK016S" },
      { name: "MAT", code: "18456-B0030" },
      { name: "CASEBLANK", code: "D41EI-CA006S-903" },
      { name: "CONE NO.1", code: "889FI-CN505S" },
      { name: "FLANGE NO.1", code: "889I-FLP01S" },
      { name: "FLANGE NO.2", code: "D41EI-FLP02S" },
      { name: "PIPE NO.01", code: "D41EI-PP009S" },
      { name: "PIN MIXING", code: "889FI-PN710S" }
    ],
    "889F": [
      { name: "SHELL、UPR", code: "889FI-SH803S" },
      { name: "SHELL、LWR", code: "889FI-SH804S" },
      { name: "BOSS. SENSOR", code: "889FI-BS311S" },
      { name: "BRACKET NO.2", code: "889FI-BK513S" },
      { name: "BRACKET NO.3", code: "889FI-BK014S" },
      { name: "BRACKET NO.4", code: "889FI-BK015S" },
      { name: "BRACKET NO.1", code: "D98E7-BKP09S" },
      { name: "BRACKET NO.5", code: "889FI-BK016S" },
      { name: "MAT", code: "90917-TC004" },
      { name: "CASEBLANK 0Y050", code: "889FI-CA006S-803-BL" },
      { name: "CASEBLANK 0Y060", code: "889FI-CA006S-903-BL" },
      { name: "CONE NO.1", code: "889FI-CN505S" },
      { name: "FLANGE NO.1", code: "889I-FLP01S" },
      { name: "FLANGE NO.2", code: "D98E7-FLP02S" },
      { name: "PIPE NO.01", code: "889FI-PP009S" },
      { name: "PIN MIXING", code: "889FI-PN710S" },
      { name: "BOSS", code: "889FI-BS710S" },
      { name: "PIPE", code: "889FZ-PP009S" }
    ],
    "D13": [
      { name: "SHELL、UPR", code: "889FI-SH803S" },
      { name: "SHELL、LWR", code: "889FI-SH804S" },
      { name: "BOSS. SENSOR", code: "889FI-BS311S" },
      { name: "BRACKET NO.2", code: "889FI-BK513S" },
      { name: "BRACKET NO.3", code: "889FI-BK014S" },
      { name: "BRACKET NO.4", code: "889FI-BK015S" },
      { name: "BRACKET NO.1", code: "D98E7-BKP09S" },
      { name: "BRACKET NO.5", code: "889FI-BK016S" },
      { name: "MAT", code: "18456-B0030" },
      { name: "CASEBLANK", code: "D41EI-CA006S-903" },
      { name: "CONE NO.1", code: "889FI-CN505S" },
      { name: "FLANGE NO.1", code: "889I-FLP01S" },
      { name: "FLANGE NO.2", code: "D41EI-FLP02S" },
      { name: "PIPE NO.01", code: "D41EI-PP009S" },
      { name: "PIN MIXING", code: "889FI-PN710S" }
    ],
    "D98E": [
      { name: "SHELL、LWR", code: "D98E7-SH504S" },
      { name: "BOSS. SENSOR", code: "D78EZ-BSM09S" },
      { name: "BRACKET NO.2", code: "D98E7-BK010S" },
      { name: "BRACKET NO.3", code: "D98E7-BK011S" },
      { name: "BRACKET NO.4", code: "D98E7-BK512S" },
      { name: "BRACKET NO.6", code: "D98E7-BK514S" },
      { name: "BRACKET NO.1", code: "D98E7-BKP09S" },
      { name: "BRACKET NO.5", code: "D98E7-BKP13S" },
      { name: "MAT", code: "18456-B0010" },
      { name: "CASEBLANK NR010", code: "D98E7-CA506S-803" },
      { name: "CASEBLANK NR110", code: "D98E7-CA506S-703" },
      { name: "CONE NO.1", code: "D98E7-CN505S" },
      { name: "FLANGE NO.1", code: "D98E7-FLP01S" },
      { name: "FLANGE NO.2", code: "D98E7-FLP02S" },
      { name: "PIPE NO.01", code: "D98E7-PP007S" }
    ]
  };

  let editId = null;
  let currentIndex = -1;

  function getStorageKey() {
    const line = window.currentLine || currentLine || 'E-03';
    return `ngchild_records_${line}`;
  }

  function showTempNotif(el, msg, ms = 2000) {
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try { el.focus && el.focus(); } catch (e) {}
    setTimeout(() => { el.style.display = 'none'; }, ms);
  }

  function loadRecords() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (!raw) return [];
      return JSON.parse(raw) || [];
    } catch (e) {
      return [];
    }
  }

  function saveRecords(arr) {
    localStorage.setItem(getStorageKey(), JSON.stringify(arr));
  }

  function renderTable() {
    if (!ng.tableBody) return;
    const records = loadRecords();
    ng.tableBody.innerHTML = '';
    if (!records.length) {
      if (ng.emptyMsg) ng.emptyMsg.style.display = 'block';
      return;
    }
    if (ng.emptyMsg) ng.emptyMsg.style.display = 'none';
    records.forEach((rec, idx) => {
      const tr = document.createElement('tr');
      const c = (t) => {
        const td = document.createElement('td');
        td.textContent = t;
        return td;
      };
      tr.appendChild(c(rec.dateFormatted || rec.date || ''));
      tr.appendChild(c(rec.pic || ''));
      tr.appendChild(c(rec.model || ''));
      tr.appendChild(c(rec.globalPartNo || ''));
      tr.appendChild(c(rec.partName || ''));
      tr.appendChild(c(rec.partCode || ''));
      tr.appendChild(c(rec.qty || ''));
      tr.appendChild(c(rec.category || ''));
      const tdImg = document.createElement('td');
      if (rec.imageData) {
        const img = document.createElement('img');
        img.src = rec.imageData;
        img.alt = 'Preview gambar NG Child';
        img.style.height = '36px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '4px';
        tdImg.appendChild(img);
      } else {
        tdImg.textContent = '-';
      }
      tr.appendChild(tdImg);

      const tdAct = document.createElement('td');
      tdAct.style.display = 'flex';
      tdAct.style.gap = '6px';
      const btnEdit = document.createElement('button');
      btnEdit.className = 'action-btn';
      btnEdit.textContent = 'Edit';
      btnEdit.addEventListener('click', () => {
        loadIntoForm(rec.id);
        currentIndex = idx;
      });
      const btnDel = document.createElement('button');
      btnDel.className = 'action-btn';
      btnDel.style.borderColor = '#ff3b3b';
      btnDel.style.color = '#ff3b3b';
      btnDel.textContent = 'Hapus';
      btnDel.addEventListener('click', () => {
        if (!confirm('Hapus data ini?')) return;
        const arr = loadRecords().filter((r) => r.id !== rec.id);
        saveRecords(arr);
        if (currentIndex >= arr.length) currentIndex = arr.length - 1;
        renderTable();
        showTempNotif(ng.notifSave, 'Data NG Child berhasil dihapus', 1600);
      });
      tdAct.appendChild(btnEdit);
      tdAct.appendChild(btnDel);
      tr.appendChild(tdAct);
      ng.tableBody.appendChild(tr);
    });
  }

  // populate global part numbers from INLINE_LINE_CONFIGS (same as other modules)
  function populateGlobalPartNumbers(line) {
    const sel = ng.globalPartNo;
    if (!sel) return false;
    sel.innerHTML = '<option value="">— Pilih Part Number —</option>';
    const cfgs = (window.nippoAPI && window.nippoAPI.lineConfigs) ? window.nippoAPI.lineConfigs : {};
    const parts = (line && cfgs[line]) ? cfgs[line] : [];
    if (!parts || !parts.length) {
      return false;
    }
    parts.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.partNumber;
      opt.textContent = p.partNumber;
      sel.appendChild(opt);
    });
    return true;
  }

  function findGlobalPartConfig(partNumber, line) {
    const cfgs = (window.nippoAPI && window.nippoAPI.lineConfigs) ? window.nippoAPI.lineConfigs : {};
    const parts = (line && cfgs[line]) ? cfgs[line] : [];
    return parts.find((p) => p.partNumber === partNumber) || null;
  }

  // populate Part Name dropdown based on model using CHILD_PART_CONFIG
  function populatePartNamesForModel(model) {
    const sel = ng.partName;
    if (!sel) return false;
    sel.innerHTML = '<option value="">— Pilih Part Name —</option>';
    if (!model) return false;
    const list = CHILD_PART_CONFIG[model] || [];
    list.forEach((it) => {
      const opt = document.createElement('option');
      opt.value = it.name;
      opt.textContent = it.name;
      opt.setAttribute('data-code', it.code || '');
      sel.appendChild(opt);
    });
    return list.length > 0;
  }

  function findPartCodeByName(model, name) {
    const list = CHILD_PART_CONFIG[model] || [];
    const item = list.find(it => it.name === name);
    return item ? (item.code || '') : '';
  }

  function setDefaults() {
    if (!ng.date) return;
    const now = new Date();
    function toLocalInput(dt) {
      const tzOffset = dt.getTimezoneOffset() * 60000;
      const localISO = new Date(dt - tzOffset).toISOString().slice(0, 16);
      return localISO;
    }
    ng.date.value = toLocalInput(now);
    ng.pic && (ng.pic.value = '');
    if (ng.globalPartNo) ng.globalPartNo.innerHTML = '<option value="">— Pilih Part Number —</option>';
    ng.model && (ng.model.value = '');
    if (ng.partName) ng.partName.innerHTML = '<option value="">— Pilih Part Name —</option>';
    ng.partCode && (ng.partCode.value = '');
    ng.qty && (ng.qty.value = '');
    ng.category && (ng.category.value = '');
    if (ng.imagePreview) ng.imagePreview.innerHTML = '<span class="small-muted" style="font-size:11px;">Preview</span>';
    ng._imageData = '';
    ng.note && (ng.note.value = '');
    editId = null;
    updateSaveState();
    if (ng.saveBtn) ng.saveBtn.textContent = '💾 Save';
  }

  function collectRecord() {
    return {
      id: editId || 'ngchild-' + Date.now(),
      date: ng.date.value || '',
      dateFormatted: ng.date.value ? new Date(ng.date.value).toLocaleString() : '',
      pic: ng.pic && ng.pic.value || '',
      globalPartNo: ng.globalPartNo && ng.globalPartNo.value || '',
      model: ng.model && ng.model.value || '',
      partName: ng.partName && ng.partName.value || '',
      partCode: ng.partCode && ng.partCode.value || '',
      qty: ng.qty && ng.qty.value || '',
      category: ng.category && ng.category.value || '',
      imageData: ng._imageData || '',
      note: ng.note && ng.note.value || ''
    };
  }

  function loadIntoForm(id) {
    const rec = loadRecords().find((r) => r.id === id);
    if (!rec) return;
    editId = rec.id;
    if (ng.date) ng.date.value = rec.date || '';
    if (ng.pic) ng.pic.value = rec.pic || '';
    const line = window.currentLine || 'E-03';
    populateGlobalPartNumbers(line);
    if (ng.globalPartNo) ng.globalPartNo.value = rec.globalPartNo || '';
    if (ng.model) ng.model.value = rec.model || '';
    populatePartNamesForModel(rec.model || '');
    if (ng.partName) ng.partName.value = rec.partName || '';
    if (ng.partCode) ng.partCode.value = rec.partCode || '';
    if (ng.qty) ng.qty.value = rec.qty || '';
    if (ng.category) ng.category.value = rec.category || '';
    if (rec.imageData) {
      ng._imageData = rec.imageData;
      if (ng.imagePreview) ng.imagePreview.innerHTML = `<img src="${rec.imageData}" alt="Preview gambar NG Child" style="height:100%;object-fit:cover;width:100%"/>`;
    } else {
      ng._imageData = '';
      if (ng.imagePreview) ng.imagePreview.innerHTML = '<span class="small-muted" style="font-size:11px;">Preview</span>';
    }
    if (ng.note) ng.note.value = rec.note || '';
    if (ng.saveBtn) ng.saveBtn.textContent = 'Update';
    updateSaveState();
    if (pageNgChild && pageNgChild.classList.contains('hidden')) openNgChildForm();
  }

  function validateBeforeSave() {
    if (!ng.date || !ng.pic) return false;
    if (!ng.date.value) return false;
    if (!ng.pic.value) return false;
    if (!ng.partName || !ng.partName.value) return false;
    if (!ng.partCode || !ng.partCode.value) return false;
    if (ng.qty && (ng.qty.value === '' || isNaN(Number(ng.qty.value)))) return false;
    const dt = ng.date.value ? new Date(ng.date.value) : null;
    if (!dt || isNaN(dt)) return false;
    return true;
  }

  function updateSaveState() {
    const ok = validateBeforeSave();
    if (ng.saveBtn) {
      ng.saveBtn.disabled = !ok;
      if (ok) ng.saveBtn.classList.remove('secondary');
      else ng.saveBtn.classList.add('secondary');
    }
  }

  // When global part number chosen -> auto fill model, and populate part names for that model
  if (ng.globalPartNo) {
    ng.globalPartNo.addEventListener('change', (ev) => {
      const partVal = ev.target.value;
      const cfg = findGlobalPartConfig(partVal, window.currentLine || currentLine);
      if (cfg && cfg.model) {
        if (ng.model) ng.model.value = cfg.model;
        populatePartNamesForModel(cfg.model);
      } else {
        if (ng.model) ng.model.value = '';
        if (ng.partName) ng.partName.innerHTML = '<option value="">— Pilih Part Name —</option>';
        if (ng.partCode) ng.partCode.value = '';
      }
      updateSaveState();
    });
  }

  // If model manually changed (rare) populate part names
  if (ng.model) {
    ng.model.addEventListener('input', (ev) => {
      populatePartNamesForModel(ev.target.value);
      updateSaveState();
    });
  }

  // When Part Name selected -> set partCode accordingly
  if (ng.partName) {
    ng.partName.addEventListener('change', (ev) => {
      const name = ev.target.value;
      const modelVal = ng.model ? ng.model.value : '';
      const code = findPartCodeByName(modelVal, name);
      if (ng.partCode) ng.partCode.value = code || '';
      updateSaveState();
    });
  }

  // image preview
  if (ng.imageFile) {
    ng.imageFile.addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        ng._imageData = e.target.result;
        if (ng.imagePreview) ng.imagePreview.innerHTML = `<img src="${ng._imageData}" alt="Preview gambar NG Child" style="height:100%;object-fit:cover;width:100%"/>`;
      };
      reader.readAsDataURL(f);
    });
  }

  // inputs for validation
  [
    'ngChildDate',
    'ngChildPic',
    'ngChildPartName',
    'ngChildQty',
    'ngChildCategory'
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', updateSaveState);
    el.addEventListener('change', updateSaveState);
  });

  // save
  if (ng.saveBtn) {
    ng.saveBtn.addEventListener('click', () => {
      if (!validateBeforeSave()) {
        showTempNotif(ng.notifErr, 'Periksa field wajib: Tanggal, Pic, Part Name, Part No, Qty, Kategori', 2600);
        return;
      }
      const rec = collectRecord();
      const arr = loadRecords();
      if (editId) {
        const idx = arr.findIndex((r) => r.id === editId);
        if (idx !== -1) arr[idx] = rec;
      } else {
        arr.push(rec);
      }
      saveRecords(arr);
      renderTable();
      setDefaults();
      showTempNotif(ng.notifSave, 'Data NG Child berhasil disimpan', 1800);
    });
  }

  if (ng.resetBtn) {
    ng.resetBtn.addEventListener('click', () => {
      if (!confirm('Reset semua field?')) return;
      setDefaults();
    });
  }

  // prev/next
  if (ng.prevBtn) {
    ng.prevBtn.addEventListener('click', () => {
      const arr = loadRecords();
      if (!arr.length) return;
      if (currentIndex <= 0) currentIndex = arr.length - 1;
      else currentIndex--;
      const rec = arr[currentIndex];
      if (rec) loadIntoForm(rec.id);
    });
  }
  if (ng.nextBtn) {
    ng.nextBtn.addEventListener('click', () => {
      const arr = loadRecords();
      if (!arr.length) return;
      if (currentIndex >= arr.length - 1) currentIndex = 0;
      else currentIndex++;
      const rec = arr[currentIndex];
      if (rec) loadIntoForm(rec.id);
    });
  }

  // export/import CSV/XLSX using same patterns
  if (ng.exportCsv) {
    ng.exportCsv.addEventListener('click', () => {
      const line = window.currentLine || currentLine || 'E-03';
      const key = getStorageKey();
      const raw = localStorage.getItem(key) || '[]';
      const recs = JSON.parse(raw);
      const headers = ['id','date','dateFormatted','pic','globalPartNo','model','partName','partCode','qty','category','imageData','note'];
      const esc = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        if (/[,"\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
      };
      const lines = [headers.join(',')];
      recs.forEach((r) => {
        const row = headers.map((h) => esc(r[h]));
        lines.push(row.join(','));
      });
      const csv = lines.join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ngchild_${line}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  if (ng.exportXlsx) {
    ng.exportXlsx.addEventListener('click', () => {
      const line = window.currentLine || currentLine || 'E-03';
      const key = getStorageKey();
      const raw = localStorage.getItem(key) || '[]';
      const recs = JSON.parse(raw);
      const sheetData = recs.map((r) => ({
        'Tanggal': r.date || '',
        'Pic': r.pic || '',
        'Model': r.model || '',
        'Part No (global)': r.globalPartNo || '',
        'Part Name': r.partName || '',
        'Part No': r.partCode || '',
        'Qty NG': r.qty || '',
        'NG Kategory': r.category || '',
        'Note': r.note || ''
      }));
      const ws = XLSX.utils.json_to_sheet(sheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, line || 'NGChild');
      XLSX.writeFile(wb, `ngchild_${line || 'data'}.xlsx`);
    });
  }

  if (ng.importFile) {
    ng.importFile.addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = e.target.result;
        let parsed = [];
        try {
          const wb = XLSX.read(data, { type: 'array' });
          const firstSheetName = wb.SheetNames[0];
          const ws = wb.Sheets[firstSheetName];
          parsed = XLSX.utils.sheet_to_json(ws, { defval: '' });
        } catch (err) {
          console.error('Import parse error', err);
          showTempNotif(ng.notifErr, 'Gagal membaca file. Pastikan format CSV/XLSX benar.', 3000);
          return;
        }
        if (!parsed || !parsed.length) {
          showTempNotif(ng.notifErr, 'File kosong atau format tidak dikenali.', 2600);
          return;
        }
        const rows = parsed.map((row) => {
          const get = (...keys) => {
            for (const k of keys) {
              if (k in row && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') return row[k];
            }
            return '';
          };
          const date = get('date','Tanggal') || '';
          const pic = get('pic','Pic') || '';
          const model = get('model','Model') || '';
          const globalPartNo = get('globalPartNo','Part No (global)','Part No Global','PartNomor') || '';
          const partName = get('partName','Part Name') || '';
          const partCode = get('partCode','Part No') || '';
          const qty = get('qty','Qty NG') || '';
          const category = get('category','NG Kategory') || '';
          const note = get('note','Note') || '';
          return {
            id: 'ngchild-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            date,
            dateFormatted: date,
            pic,
            globalPartNo,
            model,
            partName,
            partCode,
            qty,
            category,
            imageData: '',
            note
          };
        });
        const key = getStorageKey();
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const merged = existing.concat(rows);
        localStorage.setItem(key, JSON.stringify(merged));
        renderTable();
        showTempNotif(ng.notifSave, `Import ${rows.length} baris NG Child berhasil.`, 2500);
      };
      reader.readAsArrayBuffer(f);
      ng.importFile.value = '';
    });
  }

  function openNgChildForm() {
    let line = window.currentLine || null;
    if (!line) {
      try { line = localStorage.getItem('nippo_last_line') || null; } catch (e) {}
    }
    if (!line) {
      showTempNotif(ng.notifErr, 'Pilih Line terlebih dahulu di halaman utama.', 2600);
      return;
    }
    window.currentLine = line;
    document.getElementById('pageTitle').textContent = `FORM INPUT NG CHILD  ${line}`;
    const had = populateGlobalPartNumbers(line);
    if (!had) {
      showTempNotif(ng.notifErr, `Tidak ada daftar part global untuk ${line}. Periksa konfigurasi.`, 3000);
    }
    // swap view (mimic app.js swapViews)
    const fromEl = document.getElementById('page2');
    if (fromEl && pageNgChild) {
      fromEl.classList.add('fade-leave');
      requestAnimationFrame(() => {
        fromEl.classList.add('fade-leave-active');
        fromEl.classList.add('hidden');
        pageNgChild.classList.remove('hidden');
        pageNgChild.classList.add('fade-enter');
        requestAnimationFrame(() => {
          pageNgChild.classList.add('fade-enter-active');
          setTimeout(() => {
            fromEl.classList.remove('fade-leave', 'fade-leave-active');
            pageNgChild.classList.remove('fade-enter', 'fade-enter-active');
          }, 260);
        });
      });
    }
    // footer back
    const footerLeft = document.getElementById('footerLeft');
    if (footerLeft) {
      footerLeft.innerHTML = `
        <a class="btn-back" href="#" aria-label="Kembali">
          <span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <span style="font-weight:700;">Kembali</span>
        </a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', (e) => {
        e && e.preventDefault();
        // close back to list
        document.getElementById('pageTitle').textContent = 'LIST LAPORAN HARIAN';
        pageNgChild.classList.add('fade-leave');
        requestAnimationFrame(() => {
          pageNgChild.classList.add('fade-leave-active');
          pageNgChild.classList.add('hidden');
          const toEl = document.getElementById('page2');
          toEl.classList.remove('hidden');
          toEl.classList.add('fade-enter');
          requestAnimationFrame(() => {
            toEl.classList.add('fade-enter-active');
            setTimeout(() => {
              pageNgChild.classList.remove('fade-leave', 'fade-leave-active');
              toEl.classList.remove('fade-enter', 'fade-enter-active');
            }, 260);
          });
        });
        footerLeft.innerHTML = `<a class="btn-back" href="#" aria-label="Kembali"><span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span style="font-weight:700;">Kembali</span></a>`;
        const b2 = footerLeft.querySelector('.btn-back');
        if (b2) b2.addEventListener('click', () => {
          document.getElementById('pageTitle').textContent = 'LAPORAN HARIAN EXHAUST';
          document.getElementById('page2').classList.add('fade-leave');
          requestAnimationFrame(() => {
            document.getElementById('page2').classList.add('fade-leave-active');
            document.getElementById('page2').classList.add('hidden');
            document.getElementById('page1').classList.remove('hidden');
            document.getElementById('page1').classList.add('fade-enter');
            requestAnimationFrame(() => {
              document.getElementById('page1').classList.add('fade-enter-active');
              setTimeout(() => {
                document.getElementById('page2').classList.remove('fade-leave', 'fade-leave-active');
                document.getElementById('page1').classList.remove('fade-enter', 'fade-enter-active');
              }, 260);
            });
          });
          footerLeft.innerHTML = '';
        });
      });
    }
    renderTable();
    setTimeout(() => { try { ng.date && ng.date.focus(); } catch (e) {} }, 180);
  }

  // tile click to open
  if (tileNgChild) {
    tileNgChild.addEventListener('click', (e) => {
      e.preventDefault();
      if (!window.currentLine) {
        try {
          const last = localStorage.getItem('nippo_last_line');
          if (last) {
            window.currentLine = last;
            const subTitle = document.getElementById('subTitle');
            if (subTitle) subTitle.textContent = `LIST LAPORAN HARIAN — ${window.currentLine || '—'}`;
          }
        } catch (e) {}
      }
      if (!window.currentLine) {
        showTempNotif(ng.notifErr, 'Pilih Line terlebih dahulu (klik E-02..E-07).', 2200);
        return;
      }
      setDefaults();
      openNgChildForm();
    });
  }

  // initial
  setDefaults();
  renderTable();

  // expose for console if needed
  window.ngChildAPI = { loadRecords, saveRecords, renderTable, getStorageKey, CHILD_PART_CONFIG };
})();