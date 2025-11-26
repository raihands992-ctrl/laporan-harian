// repair.js
// Repair module: adds PartNo dropdown, Model auto-fill, Area auto-fill by Qty using REPAIR_POINT_CONFIG,
// and converts category inputs into selects with standard options.
// This file only extends Repair logic; it does not modify other modules.
(function () {
  const fld = (id) => document.getElementById(id);
  const pageRepair = document.getElementById('page-repair');
  const tileRepair = document.getElementById('tile-repair');

  const repair = {
    date: fld('repairDate'),
    pic: fld('repairPic'),
    partNo: fld('repairPartNo'),
    model: fld('repairModel'),
    qtyTotal: fld('repairQtyTotal'),
    imageFile: fld('repairImageFile'),
    imagePreview: fld('repairImagePreview'),
    note: fld('repairNote'),
    saveBtn: fld('repairSaveBtn'),
    resetBtn: fld('repairResetBtn'),
    notifSave: fld('repairNotifSave'),
    notifErr: fld('repairNotifErr'),
    tableBody: document.querySelector('#repairDataTable tbody'),
    emptyMsg: fld('repairEmptyMsg'),
    prevBtn: fld('repairPrev'),
    nextBtn: fld('repairNext'),
    exportCsv: fld('repairExportCsv'),
    exportXlsx: fld('repairExportXlsx'),
    importFile: fld('repairImportFile'),
    formArea: fld('repairFormArea')
  };

  // Points A..X
  const POINTS = [];
  for (let i = 0; i < 24; i++) POINTS.push(String.fromCharCode(65 + i)); // A..X
  function pointId(letter, suffix) { return `repair_${letter}_${suffix}`; }

  // REPAIR_POINT_CONFIG mapping (from your list)
  const REPAIR_POINT_CONFIG = {
    "E-02": {
      A: "JIG 1", B: "JIG 1", C: "JIG 1", D: "JIG 2", E: "JIG 2", F: "JIG 3",
      G: "JIG 3", H: "JIG 4", I: "JIG 4", J: "JIG 4", K: "JIG 5", L: "JIG 5",
      M: "JIG 6", N: "JIG 6", O: "JIG 6", P: "ASSY", Q: "Tig & Spinning", R: "Tig & Spinning",
      S: "", T: "", U: "", V: "", W: "", X: ""
    },
    "E-03": {
      A: "JIG 1", B: "JIG 1", C: "JIG 2", D: "JIG 2", E: "JIG 3", F: "JIG 4",
      G: "JIG 5", H: "JIG 5", I: "JIG 5", J: "JIG 6", K: "JIG 7", L: "JIG 7",
      M: "JIG 8", N: "JIG 8", O: "JIG 8", P: "JIG 8", Q: "Assy", R: "Tig & Spinning", S: "Tig & Spinning",
      T: "", U: "", V: "", W: "", X: ""
    },
    "E-04": {
      A: "JIG 1", B: "JIG 1", C: "JIG 2", D: "JIG 2", E: "JIG 3", F: "JIG 4",
      G: "JIG 5", H: "JIG 5", I: "JIG 5", J: "JIG 6", K: "JIG 7", L: "JIG 7",
      M: "JIG 8", N: "JIG 8", O: "JIG 8", P: "JIG 8", Q: "Assy", R: "Tig & Spinning", S: "Tig & Spinning",
      T: "", U: "", V: "", W: "", X: ""
    },
    "E-05": {
      A: "JIG 1", B: "JIG 1", C: "JIG 2", D: "JIG 2", E: "JIG 3", F: "JIG 4",
      G: "JIG 5", H: "JIG 5", I: "JIG 5", J: "JIG 6", K: "JIG 7", L: "JIG 7",
      M: "JIG 8", N: "JIG 8", O: "JIG 8", P: "JIG 8", Q: "Assy", R: "Tig & Spinning", S: "Tig & Spinning",
      T: "", U: "", V: "", W: "", X: ""
    },
    "E-06": {
      A: "JIG 1", B: "JIG 2", C: "JIG 2", D: "JIG 2", E: "JIG 2", F: "JIG 3",
      G: "JIG 4", H: "JIG 4", I: "JIG 5", J: "JIG 5", K: "JIG 6", L: "JIG 7",
      M: "JIG 7", N: "JIG 7", O: "JIG 7", P: "JIG 8", Q: "JIG 8", R: "JIG 8",
      S: "JIG 8", T: "JIG 8", U: "JIG 8", V: "Assy", W: "Tig & Spinning", X: "Tig & Spinning"
    },
    "E-07": {
      A: "JIG 1", B: "JIG 1", C: "JIG 1", D: "JIG 2", E: "JIG 2", F: "JIG 2",
      G: "JIG 3", H: "JIG 3", I: "JIG 3", J: "JIG 4", K: "JIG 4", L: "JIG 5",
      M: "JIG 5", N: "JIG 6", O: "JIG 6", P: "JIG 7", Q: "JIG 8", R: "JIG 8",
      S: "JIG 8", T: "JIG 9", U: "Assy", V: "Egr", W: "", X: ""
    }
  };

  // category options (per your request)
  const CATEGORY_OPTIONS = [
    "Beadlas",
    "Bolong <2.0mm",
    "Bocor",
    "Undercut",
    "Keropos",
    "Scratch/ Dakon",
    "Akurasi (Mentok)",
    "Ulir Nut Macet",
    "Dll"
  ];

  let editId = null;
  let currentIndex = -1;
  let qtyAutoFillWired = false;
  let categoryReplaced = false;

  function getStorageKey() {
    const line = window.currentLine || currentLine || 'E-03';
    return `repair_records_${line}`;
  }

  function showTempNotif(el, msg, ms = 2000) {
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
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

  function collectPoints() {
    const pts = {};
    POINTS.forEach(letter => {
      const qtyEl = document.getElementById(pointId(letter, 'qty'));
      const areaEl = document.getElementById(pointId(letter, 'area'));
      const catEl = document.getElementById(pointId(letter, 'cat'));
      pts[letter] = {
        qty: qtyEl ? (qtyEl.value ? Number(qtyEl.value) : 0) : 0,
        area: areaEl ? (areaEl.value || '') : '',
        category: catEl ? (catEl.value || '') : ''
      };
    });
    return pts;
  }

  function totalPointQty(points) {
    return POINTS.reduce((sum, l) => sum + (points[l] ? Number(points[l].qty || 0) : 0), 0);
  }

  function collectRecord() {
    const pts = collectPoints();
    return {
      id: editId || 'repair-' + Date.now(),
      date: repair.date ? repair.date.value : '',
      dateFormatted: repair.date && repair.date.value ? new Date(repair.date.value).toLocaleString() : '',
      pic: repair.pic ? repair.pic.value : '',
      partNo: repair.partNo ? repair.partNo.value : '',
      model: repair.model ? repair.model.value : '',
      qtyTotal: repair.qtyTotal ? Number(repair.qtyTotal.value || 0) : 0,
      points: pts,
      totalPointsQty: totalPointQty(pts),
      imageData: repair._imageData || '',
      note: repair.note ? repair.note.value : ''
    };
  }

  function renderTable() {
    if (!repair.tableBody) return;
    const recs = loadRecords();
    repair.tableBody.innerHTML = '';
    if (!recs.length) {
      if (repair.emptyMsg) repair.emptyMsg.style.display = 'block';
      return;
    }
    if (repair.emptyMsg) repair.emptyMsg.style.display = 'none';
    recs.forEach((rec, idx) => {
      const tr = document.createElement('tr');
      const c = (t) => {
        const td = document.createElement('td');
        td.textContent = t;
        return td;
      };
      tr.appendChild(c(rec.dateFormatted || rec.date || ''));
      tr.appendChild(c(rec.pic || ''));
      tr.appendChild(c(rec.model || ''));
      tr.appendChild(c(rec.partNo || ''));
      tr.appendChild(c(String(rec.totalPointsQty || rec.qtyTotal || 0)));
      const tdImg = document.createElement('td');
      if (rec.imageData) {
        const img = document.createElement('img');
        img.src = rec.imageData;
        img.alt = 'Preview gambar Repair';
        img.style.height = '36px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '4px';
        tdImg.appendChild(img);
      } else tdImg.textContent = '-';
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
        const arr = loadRecords().filter(r => r.id !== rec.id);
        saveRecords(arr);
        if (currentIndex >= arr.length) currentIndex = arr.length - 1;
        renderTable();
        showTempNotif(repair.notifSave, 'Data Repair berhasil dihapus', 1600);
      });
      tdAct.appendChild(btnEdit);
      tdAct.appendChild(btnDel);
      tr.appendChild(tdAct);
      repair.tableBody.appendChild(tr);
    });
  }

  // NEW: populate Part Number dropdown for Repair (from global INLINE config)
  function populateRepairPartNumbers(line) {
    const sel = repair.partNo;
    if (!sel) return false;
    // Always reset the options to only the placeholder before populating for the current line
    sel.innerHTML = '<option value="">— Pilih Part Number —</option>';
    const cfgs = (window.nippoAPI && window.nippoAPI.lineConfigs) ? window.nippoAPI.lineConfigs : (window.INLINE_LINE_CONFIGS || {});
    const parts = (line && cfgs[line]) ? cfgs[line] : [];
    if (!parts || !parts.length) {
      // leave only placeholder when no parts for this line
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

  // Replace category inputs (text) with select and ensure options (safe to run multiple times)
  function ensureCategorySelects() {
    if (categoryReplaced) return;
    categoryReplaced = true;
    POINTS.forEach(letter => {
      const catId = pointId(letter, 'cat');
      const el = document.getElementById(catId);
      if (!el) return;
      // if already a select, skip
      if (el.tagName === 'SELECT') return;
      const select = document.createElement('select');
      select.id = catId;
      select.className = 'repair-point-cat';
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = '— Pilih Kategory —';
      select.appendChild(placeholder);
      CATEGORY_OPTIONS.forEach(optText => {
        const o = document.createElement('option');
        o.value = optText;
        o.textContent = optText;
        select.appendChild(o);
      });
      // replace in DOM preserving position
      el.parentNode && el.parentNode.replaceChild(select, el);
    });
  }

  // Wire qty -> auto-fill area (guarded to run once)
  function wireQtyAutoFill() {
    if (qtyAutoFillWired) return;
    qtyAutoFillWired = true;
    POINTS.forEach(letter => {
      const qtyEl = document.getElementById(pointId(letter, 'qty'));
      const areaEl = document.getElementById(pointId(letter, 'area'));
      if (!qtyEl) return;
      qtyEl.addEventListener('input', (ev) => {
        const v = ev.target.value;
        const qtyNum = v ? Number(v) : 0;
        const line = window.currentLine || currentLine || null;
        const cfg = (line && REPAIR_POINT_CONFIG[line]) ? REPAIR_POINT_CONFIG[line] : null;
        const areaVal = cfg && cfg[letter] ? cfg[letter] : '';
        // Only set area if qty > 0 and area is empty
        if (qtyNum > 0 && areaEl && !areaEl.value && areaVal) {
          areaEl.value = areaVal;
        }
        // optionally update qtyTotal or save button state
        updateSaveState();
      });
    });
  }

  function setDefaults() {
    if (!repair.date) return;
    const now = new Date();
    function toLocalInput(dt) {
      const tzOffset = dt.getTimezoneOffset() * 60000;
      return new Date(dt - tzOffset).toISOString().slice(0,16);
    }
    repair.date.value = toLocalInput(now);
    if (repair.pic) repair.pic.value = '';
    // Do NOT wipe the select options for partNo here.
    // Just clear the selected value so the select keeps populated options.
    if (repair.partNo) repair.partNo.value = '';
    if (repair.model) repair.model.value = '';
    if (repair.qtyTotal) repair.qtyTotal.value = '';
    POINTS.forEach(letter => {
      const qtyEl = document.getElementById(pointId(letter,'qty'));
      const areaEl = document.getElementById(pointId(letter,'area'));
      const catEl = document.getElementById(pointId(letter,'cat'));
      if (qtyEl) qtyEl.value = '';
      if (areaEl) areaEl.value = '';
      if (catEl) catEl.value = '';
    });
    repair._imageData = '';
    if (repair.imagePreview) repair.imagePreview.innerHTML = '<span class="small-muted" style="font-size:11px;">Preview</span>';
    if (repair.note) repair.note.value = '';
    editId = null;
    updateSaveState();
    if (repair.saveBtn) repair.saveBtn.textContent = '💾 Save';
  }

  function validateBeforeSave() {
    if (!repair.date || !repair.pic) return false;
    if (!repair.date.value) return false;
    if (!repair.pic.value) return false;
    const dt = repair.date.value ? new Date(repair.date.value) : null;
    if (!dt || isNaN(dt)) return false;
    return true;
  }

  function updateSaveState() {
    const ok = validateBeforeSave();
    if (repair.saveBtn) {
      repair.saveBtn.disabled = !ok;
      if (ok) repair.saveBtn.classList.remove('secondary');
      else repair.saveBtn.classList.add('secondary');
    }
  }

  // image preview
  if (repair.imageFile) {
    repair.imageFile.addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        repair._imageData = e.target.result;
        if (repair.imagePreview) repair.imagePreview.innerHTML = `<img src="${repair._imageData}" alt="Preview gambar Repair" style="height:100%;object-fit:cover;width:100%"/>`;
      };
      reader.readAsDataURL(f);
    });
  }

  // inputs -> update state
  ['repairDate','repairPic','repairPartNo','repairQtyTotal'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', updateSaveState);
    el.addEventListener('change', updateSaveState);
  });

  // save handler
  if (repair.saveBtn) {
    repair.saveBtn.addEventListener('click', () => {
      if (!validateBeforeSave()) {
        showTempNotif(repair.notifErr, 'Periksa field wajib: Tanggal & Pic', 2400);
        return;
      }
      const rec = collectRecord();
      const arr = loadRecords();
      if (editId) {
        const idx = arr.findIndex(r => r.id === editId);
        if (idx !== -1) arr[idx] = rec;
      } else {
        arr.push(rec);
      }
      saveRecords(arr);
      renderTable();
      setDefaults();
      showTempNotif(repair.notifSave, 'Data Repair berhasil disimpan', 1800);
    });
  }

  if (repair.resetBtn) {
    repair.resetBtn.addEventListener('click', () => {
      if (!confirm('Reset semua field?')) return;
      setDefaults();
    });
  }

  // prev/next
  if (repair.prevBtn) {
    repair.prevBtn.addEventListener('click', () => {
      const arr = loadRecords();
      if (!arr.length) return;
      if (currentIndex <= 0) currentIndex = arr.length - 1;
      else currentIndex--;
      const rec = arr[currentIndex];
      if (rec) loadIntoForm(rec.id);
    });
  }
  if (repair.nextBtn) {
    repair.nextBtn.addEventListener('click', () => {
      const arr = loadRecords();
      if (!arr.length) return;
      if (currentIndex >= arr.length - 1) currentIndex = 0;
      else currentIndex++;
      const rec = arr[currentIndex];
      if (rec) loadIntoForm(rec.id);
    });
  }

  // export/import (basic CSV/XLSX)
  if (repair.exportCsv) {
    repair.exportCsv.addEventListener('click', () => {
      const line = window.currentLine || currentLine;
      if (!line) { showTempNotif(repair.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
      const key = getStorageKey();
      const raw = localStorage.getItem(key) || '[]';
      const recs = JSON.parse(raw);
      const headers = ['id','date','dateFormatted','pic','partNo','model','qtyTotal','totalPointsQty','note'];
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
      a.download = `repair_${line}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  if (repair.exportXlsx) {
    repair.exportXlsx.addEventListener('click', () => {
      const line = window.currentLine || currentLine || 'E-03';
      const key = getStorageKey();
      const raw = localStorage.getItem(key) || '[]';
      const recs = JSON.parse(raw);
      const sheetData = recs.map((r) => ({
        'Tanggal': r.date || '',
        'Pic': r.pic || '',
        'Part No': r.partNo || '',
        'Model': r.model || '',
        'Qty Repair': r.qtyTotal || '',
        'Total Points Qty': r.totalPointsQty || '',
        'Note': r.note || ''
      }));
      const ws = XLSX.utils.json_to_sheet(sheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, line || 'Repair');
      XLSX.writeFile(wb, `repair_${line || 'data'}.xlsx`);
    });
  }

  if (repair.importFile) {
    repair.importFile.addEventListener('change', (ev) => {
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
          showTempNotif(repair.notifErr, 'Gagal membaca file. Pastikan format CSV/XLSX benar.', 3000);
          return;
        }
        if (!parsed || !parsed.length) {
          showTempNotif(repair.notifErr, 'File kosong atau format tidak dikenali.', 2600);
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
          const partNo = get('partNo','Part No') || '';
          const model = get('model','Model') || '';
          const qtyTotal = Number(get('qtyTotal','Qty Repair')) || 0;
          const note = get('note','Note') || '';
          return {
            id: 'repair-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            date,
            dateFormatted: date,
            pic,
            partNo,
            model,
            qtyTotal,
            points: {},
            totalPointsQty: 0,
            imageData: '',
            note
          };
        });
        const key = getStorageKey();
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const merged = existing.concat(rows);
        localStorage.setItem(key, JSON.stringify(merged));
        renderTable();
        showTempNotif(repair.notifSave, `Import ${rows.length} baris Repair berhasil.`, 2500);
      };
      reader.readAsArrayBuffer(f);
      repair.importFile.value = '';
    });
  }

  function loadIntoForm(id) {
    const rec = loadRecords().find(r => r.id === id);
    if (!rec) return;
    editId = rec.id;
    if (repair.date) repair.date.value = rec.date || '';
    if (repair.pic) repair.pic.value = rec.pic || '';
    if (repair.partNo) {
      // populate partNo from global config if available
      const sel = repair.partNo;
      sel.innerHTML = '<option value="">— Pilih Part Number —</option>';
      const cfgs = (window.nippoAPI && window.nippoAPI.lineConfigs) ? window.nippoAPI.lineConfigs : (window.INLINE_LINE_CONFIGS || {});
      const line = window.currentLine || currentLine || null;
      const parts = (line && cfgs[line]) ? cfgs[line] : [];
      parts.forEach(p => {
        const opt = document.createElement('option'); opt.value = p.partNumber; opt.textContent = p.partNumber; sel.appendChild(opt);
      });
      repair.partNo.value = rec.partNo || '';
      // set model if available in config
      const cfg = parts.find(p => p.partNumber === rec.partNo);
      if (cfg && cfg.model) {
        repair.model && (repair.model.value = cfg.model);
      } else {
        repair.model && (repair.model.value = rec.model || '');
      }
    }
    if (repair.qtyTotal) repair.qtyTotal.value = rec.qtyTotal || rec.totalPointsQty || '';
    // points
    const pts = rec.points || {};
    POINTS.forEach(letter => {
      const qtyEl = document.getElementById(pointId(letter,'qty'));
      const areaEl = document.getElementById(pointId(letter,'area'));
      const catEl = document.getElementById(pointId(letter,'cat'));
      if (qtyEl) qtyEl.value = pts[letter] ? String(pts[letter].qty || '') : '';
      if (areaEl) areaEl.value = pts[letter] ? (pts[letter].area || '') : '';
      if (catEl) catEl.value = pts[letter] ? (pts[letter].category || '') : '';
    });
    if (rec.imageData) {
      repair._imageData = rec.imageData;
      if (repair.imagePreview) repair.imagePreview.innerHTML = `<img src="${rec.imageData}" alt="Preview gambar Repair" style="height:100%;object-fit:cover;width:100%"/>`;
    } else {
      repair._imageData = '';
      if (repair.imagePreview) repair.imagePreview.innerHTML = '<span class="small-muted" style="font-size:11px;">Preview</span>';
    }
    if (repair.note) repair.note.value = rec.note || '';
    if (repair.saveBtn) repair.saveBtn.textContent = 'Update';
    updateSaveState();
    if (pageRepair && pageRepair.classList.contains('hidden')) openRepairForm();
  }

  function openRepairForm() {
    let line = window.currentLine || currentLine || null;
    if (!line) {
      try { line = localStorage.getItem('nippo_last_line') || null; } catch (e) {}
    }
    if (!line) {
      showTempNotif(repair.notifErr, 'Pilih Line terlebih dahulu di halaman utama.', 2600);
      return;
    }
    window.currentLine = line;
    document.getElementById('pageTitle').textContent = `FORM INPUT REPAIR  ${line}`;

    // set defaults first (but do NOT clear partNo options)
    setDefaults();

    // populate partNo if available (use existing nippo config)
    if (repair.partNo) {
      const had = populateRepairPartNumbers(line);
      if (!had) {
        showTempNotif(repair.notifErr, `Tidak ada daftar part untuk ${line}. Periksa konfigurasi.`, 3000);
      }
    }

    // ensure categories are selects
    ensureCategorySelects();

    // wire qty auto-fill
    wireQtyAutoFill();

    const fromEl = document.getElementById('page2');
    if (fromEl && pageRepair) {
      fromEl.classList.add('fade-leave');
      requestAnimationFrame(() => {
        fromEl.classList.add('fade-leave-active');
        fromEl.classList.add('hidden');
        pageRepair.classList.remove('hidden');
        pageRepair.classList.add('fade-enter');
        requestAnimationFrame(() => {
          pageRepair.classList.add('fade-enter-active');
          setTimeout(() => {
            fromEl.classList.remove('fade-leave','fade-leave-active');
            pageRepair.classList.remove('fade-enter','fade-enter-active');
          },260);
        });
      });
    }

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
        document.getElementById('pageTitle').textContent = 'LIST LAPORAN HARIAN';
        pageRepair.classList.add('fade-leave');
        requestAnimationFrame(() => {
          pageRepair.classList.add('fade-leave-active');
          pageRepair.classList.add('hidden');
          const toEl = document.getElementById('page2');
          toEl.classList.remove('hidden');
          toEl.classList.add('fade-enter');
          requestAnimationFrame(() => {
            toEl.classList.add('fade-enter-active');
            setTimeout(() => {
              pageRepair.classList.remove('fade-leave','fade-leave-active');
              toEl.classList.remove('fade-enter','fade-enter-active');
            },260);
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
                document.getElementById('page2').classList.remove('fade-leave','fade-leave-active');
                document.getElementById('page1').classList.remove('fade-enter','fade-enter-active');
              },260);
            });
          });
          footerLeft.innerHTML = '';
        });
      });
    }

    renderTable();
    // don't call setDefaults() again here — we already called it above
    setTimeout(()=>{ try { repair.date && repair.date.focus(); } catch(e){} }, 160);
  }

  // tile click to open
  if (tileRepair) {
    tileRepair.addEventListener('click', (e) => {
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
        showTempNotif(repair.notifErr, 'Pilih Line terlebih dahulu (klik E-02..E-07).', 2200);
        return;
      }
      setDefaults();
      openRepairForm();
    });
  }

  // when partNo changes -> try fill model if found in global config
  if (repair.partNo) {
    repair.partNo.addEventListener('change', (ev) => {
      const partVal = ev.target.value;
      const cfgs = (window.nippoAPI && window.nippoAPI.lineConfigs) ? window.nippoAPI.lineConfigs : (window.INLINE_LINE_CONFIGS || {});
      const line = window.currentLine || currentLine || null;
      const parts = (line && cfgs[line]) ? cfgs[line] : [];
      const cfg = parts.find(p => p.partNumber === partVal);
      if (cfg && cfg.model) {
        if (repair.model) repair.model.value = cfg.model;
      } else {
        if (repair.model) repair.model.value = '';
      }
      updateSaveState();
    });
  }

  // expose API for debugging if needed
  window.repairAPI = { loadRecords, saveRecords, renderTable, getStorageKey, REPAIR_POINT_CONFIG, populateRepairPartNumbers };
})();