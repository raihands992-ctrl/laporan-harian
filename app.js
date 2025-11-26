/* app.js
   Full application script combining:
   - Nippo (original logic)
   - NG Inline (original + image preview/export/import)
   - Downtime (revised per user request)
   Improvements included:
   - Downtime: dates empty by default, 4M/PIC single-select, PIC->Category filter,
     Category->Detail filter, "Lainnya" -> shows manual detail input, Area dropdown static,
     imports use readAsArrayBuffer, aria-pressed handling, change events on hidden inputs.
   - Exports/Imports use SheetJS (XLSX).
*/
(function () {
  const root = document.documentElement;
  const card = document.getElementById('card');
  const headerEl = document.getElementById('headerEl');
  const pageTitle = document.getElementById('pageTitle');
  const page1 = document.getElementById('page1');
  const page2 = document.getElementById('page2');
  const pageNippo = document.getElementById('page-nippo');
  const pageNgInline = document.getElementById('page-ng-inline');
  const pageDowntime = document.getElementById('page-downtime');
  const gridMain = document.getElementById('gridMain');
  const gridList = document.getElementById('gridList');
  const footerLeft = document.getElementById('footerLeft');
  const subTitle = document.getElementById('subTitle');

  const TITLE_MAIN = 'LAPORAN HARIAN EXHAUST';
  const TITLE_LIST = 'LIST LAPORAN HARIAN';

  let currentView = 'main';
  let currentLine = null;
  window.currentLine = currentLine;

  // ===== INLINE CONFIG: partNumber + model (unchanged original data) =====
  const INLINE_LINE_CONFIGS = {
    "E-02": [
      { "partNumber": "14110-52P00", "mp": 3, "ctSec": 144.0, "model": "YR9" },
      { "partNumber": "14110-73R10", "mp": 3, "ctSec": 144.0, "model": "YHA" },
      { "partNumber": "14110-73R20", "mp": 3, "ctSec": 144.0, "model": "YHA" },
      { "partNumber": "14110-74U00", "mp": 3, "ctSec": 144.0, "model": "YTB K15B" }
    ],
    "E-03": [
      { "partNumber": "25051-BZ060", "mp": 4, "ctSec": 112.5, "model": "D73F" },
      { "partNumber": "25051-BZ040", "mp": 4, "ctSec": 112.5, "model": "D73F" },
      { "partNumber": "25051-BZ140", "mp": 4, "ctSec": 109.09, "model": "D40" },
      { "partNumber": "25051-BZ140-T", "mp": 4, "ctSec": 109.09, "model": "D40" },
      { "partNumber": "25051-BZ150-T", "mp": 4, "ctSec": 109.09, "model": "D40" },
      { "partNumber": "25051-BZ260", "mp": 4, "ctSec": 109.09, "model": "D13" }
    ],
    "E-04": [
      { "partNumber": "25051-BZ140", "mp": 4, "ctSec": 112.5, "model": "D40" },
      { "partNumber": "25051-BZ140-T", "mp": 4, "ctSec": 112.5, "model": "D40" },
      { "partNumber": "25051-BZ150-T", "mp": 4, "ctSec": 112.5, "model": "D40" }
    ],
    "E-05": [
      { "partNumber": "25051-0Y050", "mp": 4, "ctSec": 112.5, "model": "889F" },
      { "partNumber": "25051-0Y060", "mp": 4, "ctSec": 112.5, "model": "889F" },
      { "partNumber": "25051-BZ140", "mp": 4, "ctSec": 112.5, "model": "D40" },
      { "partNumber": "25051-BZ140-T", "mp": 4, "ctSec": 112.5, "model": "D40" },
      { "partNumber": "25051-BZ150-T", "mp": 4, "ctSec": 112.5, "model": "D40" }
    ],
    "E-06": [
      { "partNumber": "25051-BZ110", "mp": 4, "ctSec": 128.57,"model":"D98E" },
      { "partNumber": "25051-BZ010", "mp": 4, "ctSec": 128.57,"model":"D98E" },
      { "partNumber": "25051-BZ140", "mp": 4, "ctSec": 112.5, "model": "D40" },
      { "partNumber": "25051-BZ140-T", "mp": 4, "ctSec": 112.5, "model": "D40" },
      { "partNumber": "25051-BZ150-T", "mp": 4, "ctSec": 112.5, "model": "D40" }
    ],
    "E-07": [
      { "partNumber": "14110-74U50", "mp": 5, "ctSec": 102.86, "model": "YTB K15C" }
    ]
  };

  // AREA_PROCESS_CONFIG (same as original — used by NG Inline area->process population)
  const AREA_PROCESS_CONFIG = {
    "E-02": {
      "YHA": [
        { area: "JIG 1 & 2 E02 YHA", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 3 E02 YHA", process: "REAR FLANGE PIPE / PIPE ASSY" },
        { area: "JIG 4 E02 YHA", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
        { area: "JIG 5 E02 YHA", process: "CONVERTER CONE PIPA ASSY" },
        { area: "JIG 6 E02 YHA", process: "EXHAUST MANIFOLD, BKT PIPA ASSY" },
        { area: "SPINNING B E02 YHA", process: "CONVERTER SPINNING B" },
        { area: "SPINNING A E02 YHA", process: "BLANK SHEET / CASE BLANK /SPINNING A" }
      ],
      "YR9": [
        { area: "JIG 1 & 2 E02 YR9", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 3 E02 YR9", process: "REAR FLANGE PIPE / PIPE ASSY" },
        { area: "JIG 4 E02 YR9", process: "CONVERTER CONE ASSY" },
        { area: "JIG 5 E02 YR9", process: "CONVERTER CONE PIPA ASSY" },
        { area: "JIG 6 E02 YR9", process: "EXHAUST MANIFOLD, BKT PIPA ASSY" },
        { area: "SPINNING B E02 YR9", process: "CONVERTER SPINNING B" },
        { area: "SPINNING A E02 YR9", process: "BLANK SHEET / CASE BLANK /SPINNING A" }
      ],
      "YTB K15B": [
        { area: "JIG 1 & 2 E02 YTB", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 3 E02 YTB", process: "REAR FLANGE PIPE / PIPE ASSY" },
        { area: "JIG 4 E02 YTB", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
        { area: "JIG 5 E02 YTB", process: "CONVERTER CONE PIPA ASSY" },
        { area: "JIG 6 E02 YTB", process: "EXHAUST MANIFOLD, BKT PIPA ASSY" },
        { area: "SPINNING B E02 YTB", process: "CONVERTER SPINNING B" },
        { area: "SPINNING A E02 YTB", process: "BLANK SHEET / CASE BLANK /SPINNING A" }
      ]
    },
    "E-03": {
      "D73F": [
        { area: "JIG 1 E03 D73", process: "REAR FLANGE / PIPE ASSY" },
        { area: "JIG 2 E03 D73", process: "SHELL UP-LOW ASSY" },
        { area: "JIG 3 & 4 E03 D73", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 5 E03 D73", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
        { area: "TIG WELD E03 D73", process: "BLANK SHEET / CASE BLANK" },
        { area: "JIG 6 E03 D73", process: "CONVERTER CONE ASSY" },
        { area: "JIG 7 E03 D73", process: "CONVERTER PIPA ASSY" },
        { area: "JIG 8 E03 D73", process: "EXHAUST MANIFOLD" },
        { area: "INSERT E03 D73", process: "CONVERTER" }
      ],
      "889F": [
        { area: "JIG 1 A E03 889F", process: "REAR FLANGE / PIPE ASSY ( OY050)" },
        { area: "JIG 1 B E03 889F", process: "REAR FLANGE / PIPE ASSY (0Y060)" },
        { area: "JIG 2 E03 889F", process: "SHELL UP-LOW ASSY" },
        { area: "JIG 3 & 4 E03 889F", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 5 E03 889F", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
        { area: "JIG 6 E03 889F", process: "CONVERTER CONE ASSY" },
        { area: "JIG 7 A E03 889F", process: "CONVERTER PIPE ASSY (0Y050)" },
        { area: "JIG 7 B E03 889F", process: "CONVERTER PIPE ASSY (0Y060)" },
        { area: "JIG 8 A E03 889F", process: "EXHAUST MANIFOLD, BRACKET PIPA ASSY ( 0Y050)" },
        { area: "JIG 8 B E03 889F", process: "EXHAUST MANIFOLD, BRACKET PIPA ASSY ( 0Y060)" },
        { area: "SPINNING E03 889F", process: "CONVERTER" },
        { area: "TIG WELD E03 889F", process: "CASE BLANK (0Y050)" }
      ],
      "D13": [
        { area: "JIG 1 E03 D13", process: "REAR FLANGE / PIPE ASSY" },
        { area: "JIG 2 E03 D13", process: "SHELL UP-LOW ASSY" },
        { area: "JIG 3 & 4 E03 D13", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 5 E03 D13", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
        { area: "JIG 6 E03 D13", process: "CONVERTER CONE ASSY" },
        { area: "JIG 7 E03 D13", process: "CONVERTER PIPE ASSY" },
        { area: "JIG 8 E03 D13", process: "EXHAUST MANIFOLD" },
        { area: "TIG WELD E03 D13", process: "CASE BLANK" },
        { area: "SPINNING E03 D13", process: "CONVERTER" }
      ],
      "D40": [
        { area: "JIG 1 E03 D40", process: "REAR FLANGE / PIPE ASSY" },
        { area: "JIG 2 E03 D40", process: "SHELL UP-LOW ASSY" },
        { area: "JIG 3 & 4 E03 D40", process: "MONAKA ASSY / MANIFOLD ASSY" },
        { area: "JIG 5 E03 D40", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
        { area: "JIG 6 E03 D40", process: "CONVERTER CONE ASSY" },
        { area: "JIG 7 E03 D40", process: "CONVERTER PIPE ASSY" },
        { area: "JIG 8 E03 D40", process: "EXHAUST MANIFOLD" },
        { area: "TIG WELD E03 D40", process: "CASE BLANK (0Y050)" },
        { area: "SPINNING E03 D40", process: "CONVERTER" }
      ]
    },
	"E-04": {
  "D40": [
    { area: "JIG 1 E04 D40", process: "REAR FLANGE / PIPE ASSY" },
    { area: "JIG 2 E04 D40", process: "SHELL UP-LOW ASSY" },
    { area: "JIG 3 & 4 E04 D40", process: "MONAKA ASSY / MANIFOLD ASSY" },
    { area: "JIG 5 E04 D40", process: "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
    { area: "JIG 6 E04 D40", process: "CONVERTER CONE ASSY" },
    { area: "JIG 7 E04 D40", process: "CONVERTER PIPE ASSY" },
    { area: "JIG 8 E04 D40", process: "EXHAUST MANIFOLD" },
    { area: "TIG WELD E04 D40", process: "CASE BLANK (0Y050)" },
    { area: "SPINNING E04 D40", process: "CONVERTER" }
  ]
},
"E-05": {
  "889F": [
    { "area": "JIG 1 A E05 889F", "process": "REAR FLANGE / PIPE ASSY ( OY050)" },
    { "area": "JIG 1 B E05 889F", "process": "REAR FLANGE / PIPE ASSY (0Y060)" },
    { "area": "JIG 2 E05 889F", "process": "SHELL UP-LOW ASSY" },
    { "area": "JIG 3 & 4 E05 889F", "process": "MONAKA ASSY / MANIFOLD ASSY" },
    { "area": "JIG 5 E05 889F", "process": "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
    { "area": "JIG 6 E05 889F", "process": "CONVERTER CONE ASSY" },
    { "area": "JIG 7 A E05 889F", "process": "CONVERTER PIPE ASSY (0Y050)" },
    { "area": "JIG 7 B E05 889F", "process": "CONVERTER PIPE ASSY (0Y060)" },
    { "area": "JIG 8 A E05 889F", "process": "EXHAUST MANIFOLD, BRACKET PIPA ASSY (0Y050)" },
    { "area": "JIG 8 B E05 889F", "process": "EXHAUST MANIFOLD, BRACKET PIPA ASSY (0Y060)" },
    { "area": "TIG WELD E05 889F", "process": "CASE BLANK (0Y050 & 0Y060)" },
    { "area": "SPINNING E05 889F", "process": "CONVERTER" }
  ],

  "D40": [
    { "area": "JIG 1 E05 D40", "process": "REAR FLANGE / PIPE ASSY" },
    { "area": "JIG 2 E05 D40", "process": "SHELL UP-LOW ASSY" },
    { "area": "JIG 3 & 4 E05 D40", "process": "MONAKA ASSY / MANIFOLD ASSY" },
    { "area": "JIG 5 E05 D40", "process": "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
    { "area": "JIG 6 E05 D40", "process": "CONVERTER CONE ASSY" },
    { "area": "JIG 7 E05 D40", "process": "CONVERTER PIPE ASSY" },
    { "area": "JIG 8 E05 D40", "process": "EXHAUST MANIFOLD" },
    { "area": "TIG WELD E05 D40", "process": "CASE BLANK (0Y050)" },
    { "area": "SPINNING E05 D40", "process": "CONVERTER" }
  ],

  "D13": [
    { "area": "JIG 1 E05 D13", "process": "REAR FLANGE / PIPE ASSY" },
    { "area": "JIG 2 E05 D13", "process": "SHELL UP-LOW ASSY" },
    { "area": "JIG 3 & 4 E05 D13", "process": "MONAKA ASSY / MANIFOLD ASSY" },
    { "area": "JIG 5 E05 D13", "process": "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
    { "area": "JIG 6 E05 D13", "process": "CONVERTER CONE ASSY" },
    { "area": "JIG 7 E05 D13", "process": "CONVERTER PIPE ASSY" },
    { "area": "JIG 8 E05 D13", "process": "EXHAUST MANIFOLD" },
    { "area": "TIG WELD E05 D13", "process": "CASE BLANK" },
    { "area": "SPINNING E05 D13", "process": "CONVERTER" }
  ]
},
"E-06": {
  "D98E": [
    { "area": "JIG 1 E06 D98", "process": "REAR FLANGE / PIPE ASSY" },
    { "area": "JIG 2 E06 D98", "process": "SHELL UP-LOW ASSY" },
    { "area": "JIG 3 & 4 E06 D98", "process": "MONAKA ASSY / MANIFOLD ASSY" },
    { "area": "JIG 5 E06 D98", "process": "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
    { "area": "JIG 6 E06 D98", "process": "CONVERTER CONE ASSY" },
    { "area": "JIG 7 E06 D98", "process": "CONVERTER PIPA ASSY" },
    { "area": "JIG 8 E06 D98", "process": "EXHAUST MANIFOLD" },
    { "area": "TIG WELD E06 D98", "process": "CASE BLANK (BZ110)" },
    { "area": "SPINNING E06 D98", "process": "CONVERTER" }
  ],

  "D40": [
    { "area": "JIG 1 E06 D40", "process": "REAR FLANGE / PIPE ASSY" },
    { "area": "JIG 2 E06 D40", "process": "SHELL UP-LOW ASSY" },
    { "area": "JIG 3 & 4 E06 D40", "process": "MONAKA ASSY / MANIFOLD ASSY" },
    { "area": "JIG 5 E06 D40", "process": "CONE MANIFOLD ASSY / CONE MONAKA ASSY" },
    { "area": "JIG 6 E06 D40", "process": "CONVERTER CONE ASSY" },
    { "area": "JIG 7 E06 D40", "process": "CONVERTER PIPE ASSY" },
    { "area": "JIG 8 E06 D40", "process": "EXHAUST MANIFOLD" },
    { "area": "TIG WELD E06 D40", "process": "CASE BLANK (0Y050)" },
    { "area": "SPINNING E06 D40", "process": "CONVERTER" }
  ]
},
"E-07": {
  "YTB K15C": [
    { "area": "JIG 1 E07 YTB", "process": "INLET PORT S/A 1" },
    { "area": "JIG 2 E07 YTB", "process": "INLET PORT S/A 2" },
    { "area": "JIG 3 E07 YTB", "process": "INLET PORT S/A 3" },
    { "area": "EGR E07 YTB", "process": "MOLDING PIPE EGR" },
    { "area": "JIG 4 E07 YTB", "process": "INLET CONE + BOSS S/A" },
    { "area": "JIG 4 E07 YTB", "process": "CONE + BOSS S/A" },
    { "area": "JIG 5 E07 YTB", "process": "OUTLET PORT S/A" },
    { "area": "JIG 6 E07 YTB", "process": "OUTLET + FLANGE NO.2 S/A" },
    { "area": "JIG 7 E07 YTB", "process": "OUTLET + PIPE EGR S/A" },
    { "area": "JIG 8 E07 YTB", "process": "INLET PORT + CONE S/A" },
    { "area": "JIG 9 E07 YTB", "process": "OUTLET + CASE ASSY" },
    { "area": "JIG 10 E07 YTB", "process": "OUTLET + FLANGE NO.2 S/A" }
  ]
},
    // other entries omitted here for brevity; keep full AREA_PROCESS_CONFIG from original file in your repo
  };

  // --- PROBLEM CATEGORY & DETAIL configs supplied by user (used by Downtime) ---
  const PROBLEM_CATEGORY_BY_PIC = {
    "DIES": ["O Bending Oval"],
    "PE": [
      "Hasil Tig Welding bolong","Hasil Spining pecah","Akurasi Case spining NG (Panjang Pendek Spining NG)",
      "Mat keluar dari Catalyst","Kamera Alarm","Bead Weld NG (Undercut, Blow Hole, Keriting, Bead Kecil, Keropos)",
      "Welding bolong","Part di Leak Test bocor","Pressure Leak Test tidak tercapai","Leak Test bocor",
      "Akurasi Bracket NG","Akurasi Pipa NG","Akurasi Flatness NG","Akurasi Boss/Hole FLange/EGR NG",
      "Stamp Marking Unclear","Spater di part","Bracket Abnormal","Datum Pin Abnormal",
      "Clamper Abnormal (Clamp kendor, Clamp aus, Clamp rusak)",
      "Cover Jig Abnormal (Cover rusak, Baut Cover patah/hilang)","Hammering Abnormal"
    ],
    "MESIN": [
      "Clamp Unclamp Cylinder Fault","Workset no Detect","Kabel short circuit","Keropos pada weldingan",
      "Servo motor axis Error","Encoder Batterai Fault","Short circuit pada robot","Push button rusak",
      "Pendant Robot rusak","Lack of Phase","Alarm Light curtain error","Pressure leak test error",
      "Wire Stick","Alarm motion Fault"
    ],
    "PROD": [
      "Training","Sosialisasi","Genba","Wire habis","Wire Macet","Baut kendor","Karet Leaktest",
      "Tirai error","Angin bocor","Part pending","Reset","Material"
    ],
    "PC-SUPP": ["Supplay Telat"],
    "QC": ["Akurasi part"],
    "PRESS": ["Part Dakon","Anti Rust Berlebih","Part Jumping Proses"]
  };

  const PROBLEM_DETAIL_BY_CATEGORY = {
    "Part Dakon": ["Part Dakon"],
    "Anti Rust Berlebih": ["Anti Rust Berlebih"],
    "Part Jumping Proses": ["Part Jumping Proses"],
    "Hasil Tig Welding bolong": ["tig welding bolong","Tourch Geser","Clamp Longgar","Welding Over","Parameter Tidak Std"],
    "Hasil Spining pecah": ["spinning crack","Tig Welding Geser","Parameter Kurang","Heater Kurang Panas"],
    "Akurasi Case spining NG (Panjang Pendek Spining NG)": ["converter pendek","akurasi case spinning ng","Chuck Aus","Stopper Pokayoke","Rumah Chuck Kotor"],
    "Mat keluar dari Catalyst": ["roll mat miring","mat keluar dari catalyst"],
    "Kamera Alarm": ["kamera photo alarm","photo sensor error"],
    "Bead Weld NG (Undercut, Blow Hole, Keriting, Bead Kecil, Keropos)": ["welding tembus","welding meler","welding geser","welding kecil","welding undercut","welding blow hole","welding keriting","welding keropos","welding meleset","welding jendol","welding pin hole"],
    "Welding bolong": ["welding bolong","wire tembus"],
    "Part di Leak Test bocor": ["sensor boss bocor","welding bocor"],
    "Pressure Leak Test tidak tercapai": ["jig pipe oblak/ baut slek"],
    "Leak Test bocor": ["pipe leaktest bocor","flange 1 leaktest bocor","pin flange 1 lekatest aus","pin flange 1 lekatest patah"],
    "Akurasi Bracket NG": ["akurasi ng bkt 1","akurasi ng bkt 2","akurasi ng bkt 3","akurasi ng bkt 4","akurasi ng bkt 5","akurasi ng bkt 6"],
    "Akurasi Pipa NG": ["akurasi pipa ng"],
    "Akurasi Flatness NG": ["akurasi flatnes ng"],
    "Akurasi Boss/Hole FLange/EGR NG": ["akurasi flange 1 ng","akurasi flange 2 ng","akurasi bosh mentok"],
    "Stamp Marking Unclear": ["stamp marking unclear"],
    "Spater di part": ["a"],
    "Bracket Abnormal": ["bracket gap","bracket miring"],
    "Datum Pin Abnormal": ["pin kendor","pin hilang","pin rusak"],
    "Clamper Abnormal (Clamp kendor, Clamp aus, Clamp rusak)": ["lock hand clamp rusak","clamper rusak"],
    "Cover Jig Abnormal (Cover rusak, Baut Cover patah/hilang)": ["cover rusak/ kendor","cover jig rusak","cover bracket rusak","cover pipa rusak","cover flange rusak"],
    "Hammering Abnormal": ["hammering rusak","clamper rusak","vibration ng"],

    // MESIN -> details
    "Clamp Unclamp Cylinder Fault": ["kabel red switch putus","sensor red switch abnormal","Selenoid Error","sensor red switch error","solenoid valve rusak"],
    "Workset no Detect": ["sensor pokayoke rusak","kabel sensor putus","Red Switch Rusak","Proximity Rusak","Red Switch Geser"],
    "Kabel short circuit": ["kabel metacon putus","metacon rusak","breaker trip"],
    "Keropos pada weldingan": ["selang gas bocor","solenoid valve rusak","Selang Angin Bocor","Cylinder Bocor","Nipple Bocor"],
    "Servo motor axis Error": ["encoder eror","servo motor oblak","servo amplifier axis error","ipm error"],
    "Encoder Batterai Fault": ["encoder baterai fault"],
    "Short circuit pada robot": ["alarm robot short circuit","torch welding rusak"],
    "Push button rusak": ["push button rusak","kabel push button putus"],
    "Pendant Robot rusak": ["pendant booting","pendant rusak"],
    "Lack of Phase": ["alarm robot"],
    "Alarm Light curtain error": ["ligt curtain kotor","light curtain rusak","L/C Tidak Center"],
    "Pressure leak test error": ["presure switch error","solenoid valve rusak"],
    "Wire Stick": ["Wire Stick"],
    "Alarm motion Fault": ["sensor rusak","solenoid valve rusak"],

    // PROD -> details (a subset shown)
    "Training": ["Training proses retap","Training proses spinning","Training proses robot","Training proses lekatest","Training proses inspeck"],
    "Sosialisasi": ["Accident","Problem","Audit","Rule","WIre tembus","OPL","Qualilty"],
    "Genba": ["Customers","Management","Tamu","HSE","QA"],
    "Wire habis": ["Robot 1","Robot 2","Robot 3","Robot 4","Robot 5"],
    "Wire Macet": ["Robot 1","Robot 2","Robot 3","Robot 4","Robot 5"],
    "Baut kendor": [
      "Datum Pin Rusak","Datum Pin Kendor","Datum Pin Aus","Hand Clamp Jig 1","Hand Clamp Jig 2","Hand Clamp Jig 3",
      "Hand Clamp Jig 4","Hand Clamp Jig 5","Hand Clamp Jig 6","Hand Clamp Jig 7","Hand Clamp Jig 8","Cover Jig 1",
      "Cover Jig 2","Cover Jig 3","Cover Jig 4","Cover Jig 5","Cover Jig 6","Cover Jig 7","Cover Jig 8",
      "Clamper Jig 1","Clamper Jig 2","Clamper Jig 3","Clamper Jig 4","Clamper Jig 5","Clamper Jig 6","Clamper Jig 7",
      "Clamper Jig 8","Insulator Rusak","Red Switch Kendor","Red Switch Rusak","Grounding Rusak","Grounding Aus",
      "Grounding Kendor","Chuck Rusak","Chuck Aus","Chuck Kendor","Baut Sensor Camera Rusak","Baut Sensor Camera Kendor",
      "Baut Cylinder Washing Kendor","Baut Cylinder Washing Rusak","Baut Clamper Washing Rusak","Baut Clamper Washing Kendor",
      "Spring cover bracket 1","Spring cover bracket 5"
    ],
    "Karet Leaktest": ["Karet Pipa Rusak","Karet Flange 1 Rusak","Karet Sensor Bos Rusak"],
    "Tirai error": ["Tirai Rusak","Tirai Macet","Tirai Ngelost"],
    "Angin bocor": ["Selang","Nipple","Cylinder","Conector","Regulator","Selenoid"],
    "Part pending": ["Mengerjakan Part Pending After Robot","Mengerjakan Part Pending After Leaktest","Mengerjakan Part Pending After Part Bocor","Mengerjakan Part Pending After Autocheck","Mengerjakan Part Pending After Pipa Mentok","Mengerjakan Part Pending After Bracket MEntok"],
    "Reset": ["Reset"],
    "Material": ["Materila Dakon","Material Scratch","Material Tidak Ada Ulir","Material Hole Miring","Material Burry","Material Undefill","Material Shiwa","Material Crack","Material GAP"],
    "Supplay Telat": ["Material habis","Material Telat","Material tertukar","Material Salah","Material NG","Material berminyak","Material karat"],
    "Akurasi part": ["Akurasi NG","Single Part Scratch","Single Part Dakon","Single Part Gap","Single Part Banyak Oli","Trial Part"]
  };

  // Static area list for Downtime
  const STATIC_DOWNTIME_AREAS = [
    "ROBOT 1","ROBOT 2","ROBOT 3","ROBOT 4","ROBOT 5",
    "JIG 1","JIG 2","JIG 3","JIG 4","JIG 5","JIG 6","JIG 7","JIG 8",
    "MC.SPINNING","MC. TIG WELDING","MC. TUB CUTTING","MC. U & O BENDING",
    "PHOTO CAMERA","MC. INSERT","MC. HAMMERING","MC. AUTOCHECK","MC. LEAKTEST"
  ];

  // helpers for layout
  function numVar(name, fallback = 0) {
    const v = getComputedStyle(root).getPropertyValue(name);
    return v ? parseFloat(v) : fallback;
  }
  function computeLayout() {
    const gridGap = numVar('--grid-gap', 16);
    const sideGap = numVar('--side-gap', 22);
    const outerPad = numVar('--outer-pad', 18);
    const minTile = numVar('--min-tile', 64);
    const maxTile = numVar('--max-tile', 220);
    const bottomBuffer = numVar('--bottom-buffer', 18);
    const outerGap = numVar('--outer-gap', 12);

    const viewportH = window.visualViewport && window.visualViewport.height ? window.visualViewport.height : window.innerHeight;
    const safeTop = parseFloat(getComputedStyle(root).getPropertyValue('env(safe-area-inset-top)')) || 0;
    const safeBottom = parseFloat(getComputedStyle(root).getPropertyValue('env(safe-area-inset-bottom)')) || 0;
    const targetCardH = Math.max(300, Math.floor(viewportH - outerGap * 2 - bottomBuffer - safeTop - safeBottom));
    card.style.height = targetCardH + 'px';

    const wrap = document.querySelector('.wrap');
    const wrapStyle = getComputedStyle(wrap);
    const wrapPadL = parseFloat(wrapStyle.paddingLeft || 0);
    const wrapPadR = parseFloat(wrapStyle.paddingRight || 0);
    const wrapAvailW = Math.min(window.innerWidth, wrap.clientWidth) - (wrapPadL + wrapPadR);

    const totalGapX = gridGap * (3 - 1);
    const availWidthForTiles = Math.max(0, wrapAvailW - 2 * sideGap - totalGapX);
    const widthBased = Math.floor(availWidthForTiles / 3);
    const headerH = headerEl.getBoundingClientRect().height;
    const footerEl = document.querySelector('.footer');
    const footerH = footerEl.getBoundingClientRect().height;
    const totalGapY = gridGap * (3 - 1);
    const availHeightForTiles = Math.max(0, card.clientHeight - headerH - footerH - outerPad - totalGapY);
    const heightBased = Math.floor(availHeightForTiles / 3);
    let tile = Math.min(widthBased, heightBased);
    tile = Math.max(minTile, Math.min(tile, maxTile));
    root.style.setProperty('--tile-size', tile + 'px');

    [gridMain, gridList].forEach((g) => {
      if (g) {
        g.style.gridTemplateColumns = `repeat(3, ${tile}px)`;
        g.style.gridAutoRows = `${tile}px`;
      }
    });
  }
  window.addEventListener('resize', computeLayout);
  window.addEventListener('orientationchange', () => setTimeout(computeLayout, 120));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => setTimeout(computeLayout, 40));
  window.addEventListener('load', () => setTimeout(computeLayout, 40));
  computeLayout();

  // UI navigation helpers
  function swapViews(fromEl, toEl) {
    if (!fromEl || !toEl || fromEl === toEl) return;
    fromEl.classList.add('fade-leave');
    requestAnimationFrame(() => {
      fromEl.classList.add('fade-leave-active');
      fromEl.classList.add('hidden');
      toEl.classList.remove('hidden');
      toEl.classList.add('fade-enter');
      requestAnimationFrame(() => {
        toEl.classList.add('fade-enter-active');
        setTimeout(() => {
          fromEl.classList.remove('fade-leave', 'fade-leave-active');
          toEl.classList.remove('fade-enter', 'fade-enter-active');
        }, 260);
      });
    });
  }

  function openListView(line) {
    currentLine = line || currentLine;
    window.currentLine = currentLine;
    try { localStorage.setItem('nippo_last_line', currentLine); } catch (e) {}
    pageTitle.textContent = TITLE_LIST;
    if (subTitle) subTitle.textContent = `${TITLE_LIST} — ${currentLine || '—'}`;
    swapViews(page1, page2);
    footerLeft.innerHTML = `
      <a class="btn-back" href="#" aria-label="Kembali">
        <span class="circle" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </span>
        <span style="font-weight:700;">Kembali</span>
      </a>
    `;
    const btn = footerLeft.querySelector('.btn-back');
    if (btn) btn.addEventListener('click', goBackToMain);
    currentView = 'list';
    computeLayout();
  }

  function goBackToMain(e) {
    if (e) e.preventDefault();
    pageTitle.textContent = TITLE_MAIN;
    if (subTitle) subTitle.textContent = 'LIST LAPORAN HARIAN';
    swapViews(page2, page1);
    footerLeft.innerHTML = '';
    currentView = 'main';
    computeLayout();
  }

  // main grid click -> open list
  if (gridMain) {
    gridMain.querySelectorAll('a[data-line]').forEach((a) => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const line = a.getAttribute('data-line');
        openListView(line);
      });
    });
  }

  /* -----------------------
     Nippo module (unchanged behavior)
     ----------------------- */
  (function initNippo() {
    const fld = (id) => document.getElementById(id);
    const nip = {
      waktuAwal: fld('nippoWaktuAwal'),
      waktuAkhir: fld('nippoWaktuAkhir'),
      partNumber: fld('nippoPartNumber'),
      mp: fld('nippoMp'),
      qty: fld('nippoQty'),
      breakMin: fld('nippoBreakMin'),
      dandori: fld('nippoDandori'),
      waktuProblem: fld('nippoWaktuProblem'),
      totalRepair: fld('nippoTotalRepair'),
      downtimeReguler: fld('nippoDowntimeReguler'),
      cycleTime: fld('nippoCycleTime'),
      earned: fld('nippoEarned'),
      operationMin: fld('nippoOperationMin'),
      workMin: fld('nippoWorkMin'),
      peff: fld('nippoPeff'),
      waktuDibutuhkan: fld('nippoWaktuDibutuhkan'),
      seharusnyaPeff: fld('nippoSeharusnyaPeff'),
      straightpass: fld('nippoStraightpass'),
      note: fld('nippoNote'),
      saveBtn: fld('nippoSaveBtn'),
      resetBtn: fld('nippoResetBtn'),
      notifSave: fld('nippoNotifSave'),
      notifErr: fld('nippoNotifErr'),
      editBanner: fld('nippoEditBanner'),
      dashboardWrap: fld('nippoDashboard'),
      tableBody: document.querySelector('#nippoDataTable tbody'),
      emptyMsg: fld('nippoEmptyMsg'),
      prevBtn: fld('nippoPrev'),
      nextBtn: fld('nippoNext'),
      formArea: fld('nippoFormArea')
    };

    function getStorageKey() {
      const line = window.currentLine || currentLine || 'E-03';
      return `nippo_records_${line}`;
    }

    let editId = null;
    let currentIndex = -1;

    function fmtNum(v, dec = 2) {
      if (v === null || v === undefined || isNaN(v)) return '0';
      return Number(v).toFixed(dec);
    }

    function computeAll() {
      const mp = Number(nip.mp.value) || 0;
      const ctSec = parseFloat(nip.cycleTime.value) || 0;
      const ctMin = ctSec ? ctSec / 60 : 0;

      const qty = parseFloat(nip.qty.value) || 0;
      const breakMin = parseFloat(nip.breakMin.value) || 0;
      const dandori = parseFloat(nip.dandori.value) || 0;
      const waktuProblem = parseFloat(nip.waktuProblem.value) || 0;
      const totalRepair = parseFloat(nip.totalRepair.value) || 0;
      const downtimeReguler = parseFloat(nip.downtimeReguler.value) || 0;

      const start = nip.waktuAwal.value ? new Date(nip.waktuAwal.value) : null;
      const end = nip.waktuAkhir.value ? new Date(nip.waktuAkhir.value) : null;
      let timeDiffMin = 0;
      if (start && end && !isNaN(start) && !isNaN(end)) timeDiffMin = (end.getTime() - start.getTime()) / 60000;
      if (!isFinite(timeDiffMin)) timeDiffMin = 0;

      const earned = qty * ctMin * mp;
      let operationMin = (timeDiffMin - breakMin) * mp;
      if (operationMin < 0) operationMin = 0;
      let workMin = operationMin - waktuProblem - dandori;
      if (workMin < 0) workMin = 0;
      let peff = 0;
      if (operationMin > 0) peff = ((downtimeReguler + earned) / operationMin) * 100;
      const waktuDibutuhkan = earned + waktuProblem + dandori;
      let seharusnyaPeff = waktuDibutuhkan > 0 ? (earned / waktuDibutuhkan) * 100 : 0;
      let straightpass = qty > 0 ? (totalRepair / qty) * 100 : 0;

      nip.earned.value = fmtNum(earned, 3);
      nip.operationMin.value = fmtNum(operationMin, 3);
      nip.workMin.value = fmtNum(workMin, 3);
      nip.peff.value = fmtNum(peff, 2);
      nip.waktuDibutuhkan.value = fmtNum(waktuDibutuhkan, 3);
      nip.seharusnyaPeff.value = fmtNum(seharusnyaPeff, 2);
      nip.straightpass.value = fmtNum(straightpass, 2);
    }

    function validateBeforeSave() {
      const must = [
        'waktuAwal',
        'waktuAkhir',
        'partNumber',
        'qty',
        'breakMin',
        'dandori',
        'waktuProblem',
        'totalRepair',
        'downtimeReguler'
      ];
      for (const key of must) {
        const el = nip[key];
        if (!el) continue;
        if (el.tagName === 'SELECT') {
          if (!el.value) return false;
        } else {
          if (String(el.value).trim() === '') return false;
        }
      }
      const start = nip.waktuAwal.value ? new Date(nip.waktuAwal.value) : null;
      const end = nip.waktuAkhir.value ? new Date(nip.waktuAkhir.value) : null;
      if (!start || !end || end < start) return false;
      return true;
    }

    function showTempNotif(el, msg, ms = 2200) {
      el.textContent = msg;
      el.style.display = 'block';
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      try { el.focus && el.focus(); } catch (e) {}
      setTimeout(() => (el.style.display = 'none'), ms);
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
      const records = loadRecords();
      nip.tableBody.innerHTML = '';
      if (!records.length) {
        nip.emptyMsg.style.display = 'block';
        return;
      }
      nip.emptyMsg.style.display = 'none';
      records.forEach((rec, idx) => {
        const tr = document.createElement('tr');
        const c = (t) => {
          const td = document.createElement('td');
          td.textContent = t;
          return td;
        };
        tr.appendChild(c(rec.waktuAwalFormatted || rec.waktuAwal));
        tr.appendChild(c(rec.waktuAkhirFormatted || rec.waktuAkhir));
        tr.appendChild(c(rec.partNumber));
        tr.appendChild(c(rec.qty));
        tr.appendChild(c(Number(rec.earned).toFixed(3)));
        tr.appendChild(c(Number(rec.operationMin).toFixed(3)));
        tr.appendChild(c(Number(rec.peff).toFixed(2) + ' %'));
        const tdAct = document.createElement('td');
        tdAct.style.display = 'flex';
        tdAct.style.gap = '6px';
        const btnEdit = document.createElement('button');
        btnEdit.className = 'action-btn';
        btnEdit.textContent = 'Edit';
        btnEdit.addEventListener('click', () => {
          loadIntoForm(rec.id);
          currentIndex = idx;
          nip.editBanner.style.display = 'block';
          nip.editBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
          showTempNotif(nip.notifSave, 'Data berhasil dihapus', 1600);
        });
        tdAct.appendChild(btnEdit);
        tdAct.appendChild(btnDel);
        tr.appendChild(tdAct);
        nip.tableBody.appendChild(tr);
      });
    }

    function populatePartNumbers(line) {
      const sel = nip.partNumber;
      if (!sel) return false;
      sel.innerHTML = '<option value="">— Pilih Part Number —</option>';
      const cfgs = INLINE_LINE_CONFIGS;
      const parts = (line && cfgs[line]) ? cfgs[line] : [];
      if (!parts || !parts.length) {
        console.debug('populatePartNumbers: no parts for', line);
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

    function findPartConfig(partNumber, line) {
      const cfgs = INLINE_LINE_CONFIGS;
      const parts = (line && cfgs[line]) ? cfgs[line] : [];
      return parts.find((p) => p.partNumber === partNumber) || null;
    }

    function loadIntoForm(id) {
      const rec = loadRecords().find((r) => r.id === id);
      if (!rec) return;
      editId = rec.id;
      nip.waktuAwal.value = rec.waktuAwal;
      nip.waktuAkhir.value = rec.waktuAkhir;
      populatePartNumbers(window.currentLine || currentLine);
      nip.partNumber.value = rec.partNumber;
      const cfg = findPartConfig(rec.partNumber, window.currentLine || currentLine);
      if (cfg) {
        nip.mp.value = cfg.mp;
        nip.cycleTime.value = cfg.ctSec ? fmtNum(cfg.ctSec, 6) : '';
      } else {
        nip.mp.value = rec.mp;
        nip.cycleTime.value = rec.cycleTime || '';
      }
      nip.qty.value = rec.qty;
      nip.breakMin.value = rec.breakMin;
      nip.dandori.value = rec.dandori;
      nip.waktuProblem.value = rec.waktuProblem;
      nip.totalRepair.value = rec.totalRepair;
      nip.downtimeReguler.value = rec.downtimeReguler;
      nip.earned.value = rec.earned;
      nip.operationMin.value = rec.operationMin;
      nip.workMin.value = rec.workMin;
      nip.peff.value = rec.peff;
      nip.waktuDibutuhkan.value = rec.waktuDibutuhkan;
      nip.seharusnyaPeff.value = rec.seharusnyaPeff;
      nip.straightpass.value = rec.straightpass;
      nip.note.value = rec.note || '';
      nip.saveBtn.textContent = 'Update';
      if (pageNippo.classList.contains('hidden')) openNippoForm();
    }

    function collectRecord() {
      computeAll();
      return {
        id: editId || 'nippo-' + Date.now(),
        waktuAwal: nip.waktuAwal.value,
        waktuAkhir: nip.waktuAkhir.value,
        waktuAwalFormatted: nip.waktuAwal.value ? new Date(nip.waktuAwal.value).toLocaleString() : '',
        waktuAkhirFormatted: nip.waktuAkhir.value ? new Date(nip.waktuAkhir.value).toLocaleString() : '',
        partNumber: nip.partNumber.value,
        mp: Number(nip.mp.value) || 0,
        qty: Number(nip.qty.value) || 0,
        breakMin: Number(nip.breakMin.value) || 0,
        dandori: Number(nip.dandori.value) || 0,
        waktuProblem: Number(nip.waktuProblem.value) || 0,
        totalRepair: Number(nip.totalRepair.value) || 0,
        downtimeReguler: Number(nip.downtimeReguler.value) || 0,
        cycleTime: nip.cycleTime.value || '',
        earned: Number(nip.earned.value) || 0,
        operationMin: Number(nip.operationMin.value) || 0,
        workMin: Number(nip.workMin.value) || 0,
        peff: Number(nip.peff.value) || 0,
        waktuDibutuhkan: Number(nip.waktuDibutuhkan.value) || 0,
        seharusnyaPeff: Number(nip.seharusnyaPeff.value) || 0,
        straightpass: Number(nip.straightpass.value) || 0,
        note: nip.note.value || ''
      };
    }

    nip.saveBtn.addEventListener('click', () => {
      if (!validateBeforeSave()) {
        showTempNotif(nip.notifErr, 'Kolom harus terisi semua / periksa waktu awal/akhir', 2600);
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
      nip.editBanner.style.display = 'none';
      nip.waktuAwal.value = '';
      nip.waktuAkhir.value = '';
      showTempNotif(nip.notifSave, 'Data berhasil disave', 2000);
      setTimeout(() => {
        const top = card.getBoundingClientRect().top + window.scrollY - 8;
        window.scrollTo({ top: top, behavior: 'smooth' });
        try { nip.notifSave.focus && nip.notifSave.focus(); } catch (e) {}
      }, 250);
      editId = null;
      nip.saveBtn.textContent = '💾 Save';
      computeAll();
    });

    nip.resetBtn.addEventListener('click', () => {
      if (!confirm('Reset semua field?')) return;
      setDefaults();
    });

    // EXPORT / IMPORT helpers (nippo-specific)
    function recordsToCsv(records) {
      if (!records || !records.length) return '';
      const headers = [
        'id','waktuAwal','waktuAkhir','waktuAwalFormatted','waktuAkhirFormatted','partNumber','mp',
        'qty','breakMin','dandori','waktuProblem','totalRepair','downtimeReguler','cycleTime',
        'earned','operationMin','workMin','peff','waktuDibutuhkan','seharusnyaPeff','straightpass','note'
      ];
      const esc = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        if (/[,"\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
      };
      const lines = [headers.join(',')];
      records.forEach((r) => {
        const row = headers.map((h) => esc(r[h]));
        lines.push(row.join(','));
      });
      return lines.join('\r\n');
    }

    function downloadCsv(filename, csvContent) {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    function exportLineToCsv(line) {
      const key = `nippo_records_${line}`;
      const raw = localStorage.getItem(key);
      const recs = raw ? (JSON.parse(raw) || []) : [];
      const csv = recordsToCsv(recs);
      const name = `nippo_${line}.csv`;
      downloadCsv(name, csv);
    }

    function exportLineToXlsx(line) {
      const key = `nippo_records_${line}`;
      const raw = localStorage.getItem(key);
      const recs = raw ? (JSON.parse(raw) || []) : [];
      const sheetData = recs.map((r) => ({
        'Waktu Awal': r.waktuAwal || '',
        'Waktu Akhir': r.waktuAkhir || '',
        'Waktu Awal (Formatted)': r.waktuAwalFormatted || '',
        'Waktu Akhir (Formatted)': r.waktuAkhirFormatted || '',
        'Part Number': r.partNumber || '',
        'MP': r.mp || '',
        'Qty': r.qty || '',
        'Break (min)': r.breakMin || '',
        'Dandori (min)': r.dandori || '',
        'Waktu Problem (min)': r.waktuProblem || '',
        'Total Repair': r.totalRepair || '',
        'Downtime Reguler (min)': r.downtimeReguler || '',
        'Cycle Time (sec)': r.cycleTime || '',
        'Earned (min)': r.earned || '',
        'Operation Min (min)': r.operationMin || '',
        'Work Min (min)': r.workMin || '',
        'Peff (%)': r.peff || '',
        'Waktu Dibutuhkan (min)': r.waktuDibutuhkan || '',
        'Seharusnya Peff (%)': r.seharusnyaPeff || '',
        'Straightpass (%)': r.straightpass || '',
        'Note': r.note || ''
      }));
      const ws = XLSX.utils.json_to_sheet(sheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, line);
      XLSX.writeFile(wb, `nippo_${line}.xlsx`);
    }

    function importFileToLine(file, line) {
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
          showTempNotif(nip.notifErr, 'Gagal membaca file. Pastikan format CSV/XLSX benar.', 3000);
          return;
        }
        if (!parsed || !parsed.length) {
          showTempNotif(nip.notifErr, 'File kosong atau format tidak dikenali.', 2600);
          return;
        }

        const rows = parsed.map((row) => {
          const get = (...keys) => {
            for (const k of keys) {
              if (k in row && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') return row[k];
            }
            return '';
          };
          const waktuAwal = get('waktuAwal', 'Waktu Awal', 'waktuAwalFormatted');
          const waktuAkhir = get('waktuAkhir', 'Waktu Akhir', 'waktuAkhirFormatted');
          const partNumber = get('partNumber', 'Part Number', 'part');
          const qty = Number(get('qty', 'Qty')) || 0;
          const mp = Number(get('mp', 'MP')) || 0;
          const breakMin = Number(get('breakMin', 'Break (min)')) || 0;
          const dandori = Number(get('dandori', 'Dandori (min)')) || 0;
          const waktuProblem = Number(get('waktuProblem', 'Waktu Problem (min)')) || 0;
          const totalRepair = Number(get('totalRepair', 'Total Repair')) || 0;
          const downtimeReguler = Number(get('downtimeReguler', 'Downtime Reguler (min)')) || 0;
          const cycleTime = get('cycleTime', 'Cycle Time (sec)') || '';
          const earned = Number(get('earned', 'Earned (min)')) || 0;
          const operationMin = Number(get('operationMin', 'Operation Min (min)')) || 0;
          const workMin = Number(get('workMin', 'Work Min (min)')) || 0;
          const peff = Number(get('peff', 'Peff (%)')) || 0;
          const waktuDibutuhkan = Number(get('waktuDibutuhkan', 'Waktu Dibutuhkan (min)')) || 0;
          const seharusnyaPeff = Number(get('seharusnyaPeff', 'Seharusnya Peff (%)')) || 0;
          const straightpass = Number(get('straightpass', 'Straightpass (%)')) || 0;
          const note = get('note', 'Note') || '';

          return {
            id: 'nippo-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            waktuAwal: waktuAwal || '',
            waktuAkhir: waktuAkhir || '',
            waktuAwalFormatted: waktuAwal || '',
            waktuAkhirFormatted: waktuAkhir || '',
            partNumber,
            mp,
            qty,
            breakMin,
            dandori,
            waktuProblem,
            totalRepair,
            downtimeReguler,
            cycleTime,
            earned,
            operationMin,
            workMin,
            peff,
            waktuDibutuhkan,
            seharusnyaPeff,
            straightpass,
            note
          };
        });

        const key = `nippo_records_${line}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        const merged = existing.concat(rows);
        localStorage.setItem(key, JSON.stringify(merged));
        if ((window.currentLine || currentLine) === line) renderTable();
        showTempNotif(nip.notifSave, `Import ${rows.length} baris ke ${line} berhasil.`, 2500);
      };

      reader.readAsArrayBuffer(file);
    }

    // attach handlers for inputs & events (nippo)
    [
      'nippoPartNumber',
      'nippoQty',
      'nippoBreakMin',
      'nippoDandori',
      'nippoWaktuProblem',
      'nippoTotalRepair',
      'nippoDowntimeReguler',
      'nippoWaktuAwal',
      'nippoWaktuAkhir'
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (ev) => {
        if (id === 'nippoPartNumber') {
          const partVal = ev.target.value;
          const cfg = findPartConfig(partVal, window.currentLine || currentLine);
          if (cfg) {
            nip.mp.value = cfg.mp;
            nip.cycleTime.value = cfg.ctSec ? fmtNum(cfg.ctSec, 6) : '';
          } else {
            nip.mp.value = '';
            nip.cycleTime.value = '';
          }
        }
        computeAll();
      });
      el.addEventListener('change', computeAll);
    });

    // prev/next handlers
    if (nip.prevBtn) {
      nip.prevBtn.addEventListener('click', () => {
        const arr = loadRecords();
        if (!arr.length) return;
        if (currentIndex <= 0) currentIndex = arr.length - 1;
        else currentIndex--;
        const rec = arr[currentIndex];
        if (rec) loadIntoForm(rec.id);
      });
    }
    if (nip.nextBtn) {
      nip.nextBtn.addEventListener('click', () => {
        const arr = loadRecords();
        if (!arr.length) return;
        if (currentIndex >= arr.length - 1) currentIndex = 0;
        else currentIndex++;
        const rec = arr[currentIndex];
        if (rec) loadIntoForm(rec.id);
      });
    }

    // hookup export/import buttons for nippo
    const btnCsv = document.getElementById('nippoExportCsv');
    const btnXlsx = document.getElementById('nippoExportXlsx');
    const inputFile = document.getElementById('nippoImportFile');

    if (btnCsv) {
      btnCsv.addEventListener('click', () => {
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(nip.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        exportLineToCsv(line);
      });
    }
    if (btnXlsx) {
      btnXlsx.addEventListener('click', () => {
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(nip.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        exportLineToXlsx(line);
      });
    }
    if (inputFile) {
      inputFile.addEventListener('change', (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(nip.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        importFileToLine(f, line);
        inputFile.value = '';
      });
    }

    setDefaults();
    renderTable();
    computeAll();

    window.nippoAPI = { loadRecords, saveRecords, renderTable, getStorageKey, lineConfigs: INLINE_LINE_CONFIGS };

    async function openNippoForm() {
      let line = window.currentLine || currentLine || null;
      if (!line) {
        try { line = localStorage.getItem('nippo_last_line') || null; } catch (e) {}
      }
      if (!line) {
        showTempNotif(nip.notifErr, 'Pilih Line terlebih dahulu di halaman utama.', 2600);
        return;
      }
      currentLine = line;
      window.currentLine = currentLine;
      try { localStorage.setItem('nippo_last_line', currentLine); } catch (e) {}
      pageTitle.textContent = `FORM INPUT NIPPO  ${line}`;
      const had = populatePartNumbers(line);
      if (!had) {
        showTempNotif(nip.notifErr, `Tidak ada daftar part untuk ${line}. Periksa konfigurasi.`, 3000);
      }
      swapViews(page2, pageNippo);
      footerLeft.innerHTML = `
        <a class="btn-back" href="#" aria-label="Kembali">
          <span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <span style="font-weight:700;">Kembali</span>
        </a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', closeNippoForm);
      currentView = 'nippo';
      renderTable();
      computeLayout();

      // focus management: focus first input
      setTimeout(() => { try { nip.waktuAwal && nip.waktuAwal.focus(); } catch (e) {} }, 180);
    }

    function closeNippoForm(e) {
      if (e) e.preventDefault();
      pageTitle.textContent = TITLE_LIST;
      swapViews(pageNippo, page2);
      footerLeft.innerHTML = `<a class="btn-back" href="#" aria-label="Kembali"><span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span style="font-weight:700;">Kembali</span></a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', goBackToMain);
      currentView = 'list';
      computeLayout();
    }

    // wire tile nippo
    const tileNippo = document.getElementById('tile-nippo');
    if (tileNippo) tileNippo.addEventListener('click', (e) => {
      e.preventDefault();
      if (!currentLine) {
        try {
          const last = localStorage.getItem('nippo_last_line');
          if (last) {
            currentLine = last;
            window.currentLine = currentLine;
            if (subTitle) subTitle.textContent = `${TITLE_LIST} — ${currentLine || '—'}`;
          }
        } catch (e) {}
      }
      if (!currentLine) {
        showTempNotif(nip.notifErr, 'Pilih Line terlebih dahulu (klik E-02..E-07).', 2200);
        return;
      }
      openNippoForm();
    });
  })();

  /* -----------------------
     NG Inline module (unchanged behavior + minor accessibility)
     ----------------------- */
  (function initNgInline() {
    const fld = (id) => document.getElementById(id);
    const ng = {
      date: fld('ngInlineDate'),
      typeValue: fld('ngTypeValue'),
      typeProduksi: fld('ngTypeProduksi'),
      typeTrial: fld('ngTypeTrial'),
      pic: fld('ngPic'),
      model: fld('ngModel'),
      partNo: fld('ngPartNo'),
      area: fld('ngArea'),
      proses: fld('ngProses'),
      qty: fld('ngQty'),
      category: fld('ngCategory'),
      reason: fld('ngReason'),
      imageFile: fld('ngImageFile'),
      imagePreview: fld('ngImagePreview'),
      note: fld('ngNote'),
      saveBtn: fld('ngInlineSaveBtn'),
      resetBtn: fld('ngInlineResetBtn'),
      notifSave: fld('ngInlineNotifSave'),
      notifErr: fld('ngInlineNotifErr'),
      tableBody: document.querySelector('#ngInlineDataTable tbody'),
      emptyMsg: fld('ngInlineEmptyMsg'),
      prevBtn: fld('ngInlinePrev'),
      nextBtn: fld('ngInlineNext'),
      exportCsv: fld('ngInlineExportCsv'),
      exportXlsx: fld('ngInlineExportXlsx'),
      importFile: fld('ngInlineImportFile'),
      formArea: fld('ngInlineFormArea')
    };

    let editId = null;
    let currentIndex = -1;

    function getStorageKey() {
      const line = window.currentLine || currentLine || 'E-03';
      return `nginline_records_${line}`;
    }

    function showTempNotif(el, msg, ms = 2200) {
      if (!el) return;
      el.textContent = msg;
      el.style.display = 'block';
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      try { el.focus && el.focus(); } catch (e) {}
      setTimeout(() => (el.style.display = 'none'), ms);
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
        tr.appendChild(c(rec.type || ''));
        tr.appendChild(c(rec.pic || ''));
        tr.appendChild(c(rec.model || ''));
        tr.appendChild(c(rec.partNo || ''));
        tr.appendChild(c(rec.area || ''));
        tr.appendChild(c(rec.proses || ''));
        tr.appendChild(c(rec.qty || ''));
        tr.appendChild(c(rec.category || ''));
        tr.appendChild(c(rec.reason || ''));
        const tdImg = document.createElement('td');
        if (rec.imageData) {
          const img = document.createElement('img');
          img.src = rec.imageData;
          img.alt = 'Preview gambar NG';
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
          showTempNotif(ng.notifSave, 'Data NG Inline berhasil dihapus', 1600);
        });
        tdAct.appendChild(btnEdit);
        tdAct.appendChild(btnDel);
        tr.appendChild(tdAct);
        ng.tableBody.appendChild(tr);
      });
    }

    // populate Part No select for current line using INLINE_LINE_CONFIGS
    function populateNgPartNumbers(line) {
      const sel = ng.partNo;
      if (!sel) return false;
      sel.innerHTML = '<option value="">— Pilih Part Number —</option>';
      const cfgs = INLINE_LINE_CONFIGS;
      const parts = (line && cfgs[line]) ? cfgs[line] : [];
      if (!parts || !parts.length) {
        console.debug('populateNgPartNumbers: no parts for', line);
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

    function findPartConfigLocal(partNumber, line) {
      const cfgs = INLINE_LINE_CONFIGS;
      const parts = (line && cfgs[line]) ? cfgs[line] : [];
      return parts.find((p) => p.partNumber === partNumber) || null;
    }

    // populate area dropdown based on line & model (NG Inline)
    function populateAreasForModel(line, model) {
      const sel = ng.area;
      if (!sel) return false;
      sel.innerHTML = '<option value="">— Pilih Area —</option>';
      if (!line || !model) return false;
      const modelList = (AREA_PROCESS_CONFIG[line] && AREA_PROCESS_CONFIG[line][model]) ? AREA_PROCESS_CONFIG[line][model] : [];
      const areaNames = [...new Set(modelList.map((r) => r.area))];
      areaNames.forEach((a) => {
        const opt = document.createElement('option');
        opt.value = a;
        opt.textContent = a;
        sel.appendChild(opt);
      });
      if (ng.proses) ng.proses.innerHTML = '<option value="">— Pilih NG Proses —</option>';
      return areaNames.length > 0;
    }

    function populateProcessesForArea(line, model, area) {
      const sel = ng.proses;
      if (!sel) return false;
      sel.innerHTML = '<option value="">— Pilih NG Proses —</option>';
      if (!line || !model || !area) return false;
      const modelList = (AREA_PROCESS_CONFIG[line] && AREA_PROCESS_CONFIG[line][model]) ? AREA_PROCESS_CONFIG[line][model] : [];
      const processes = modelList.filter((r) => r.area === area).map((r) => r.process);
      const unique = [...new Set(processes)];
      unique.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p;
        sel.appendChild(opt);
      });
      if (unique.length === 1) sel.value = unique[0];
      return unique.length > 0;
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
      if (ng.typeValue) ng.typeValue.value = '';
      if (ng.typeProduksi) {
        ng.typeProduksi.classList.remove('active');
        ng.typeProduksi.setAttribute('aria-pressed', 'false');
      }
      if (ng.typeTrial) {
        ng.typeTrial.classList.remove('active');
        ng.typeTrial.setAttribute('aria-pressed', 'false');
      }
      if (ng.pic) ng.pic.value = '';
      if (ng.partNo) ng.partNo.value = '';
      if (ng.model) ng.model.value = '';
      if (ng.area) ng.area.innerHTML = '<option value="">— Pilih Area —</option>';
      if (ng.proses) ng.proses.innerHTML = '<option value="">— Pilih NG Proses —</option>';
      if (ng.qty) ng.qty.value = '';
      if (ng.category) ng.category.value = '';
      if (ng.reason) ng.reason.value = '';
      if (ng.imagePreview) ng.imagePreview.innerHTML = '<span class="small-muted" style="font-size:11px;">Preview</span>';
      if (ng.note) ng.note.value = '';
      editId = null;
      updateSaveState();
    }

    function collectRecord() {
      return {
        id: editId || 'nginline-' + Date.now(),
        date: ng.date.value || '',
        dateFormatted: ng.date.value ? new Date(ng.date.value).toLocaleString() : '',
        type: ng.typeValue.value || '',
        pic: ng.pic.value || '',
        model: ng.model.value || '',
        partNo: ng.partNo.value || '',
        area: ng.area.value || '',
        proses: ng.proses.value || '',
        qty: ng.qty.value || '',
        category: ng.category.value || '',
        reason: ng.reason.value || '',
        imageData: ng._imageData || '',
        note: ng.note.value || ''
      };
    }

    function loadIntoForm(id) {
      const rec = loadRecords().find((r) => r.id === id);
      if (!rec) return;
      editId = rec.id;
      if (ng.date) ng.date.value = rec.date || '';
      if (ng.typeValue) {
        ng.typeValue.value = rec.type || '';
        if (ng.typeProduksi) ng.typeProduksi.classList.toggle('active', rec.type === 'produksi');
        if (ng.typeProduksi) ng.typeProduksi.setAttribute('aria-pressed', String(rec.type === 'produksi'));
        if (ng.typeTrial) ng.typeTrial.classList.toggle('active', rec.type === 'trial');
        if (ng.typeTrial) ng.typeTrial.setAttribute('aria-pressed', String(rec.type === 'trial'));
      }
      if (ng.pic) ng.pic.value = rec.pic || '';
      const line = window.currentLine || currentLine;
      populateNgPartNumbers(line);
      if (ng.partNo) ng.partNo.value = rec.partNo || '';
      if (ng.model) ng.model.value = rec.model || '';
      populateAreasForModel(line, rec.model);
      if (ng.area) ng.area.value = rec.area || '';
      populateProcessesForArea(line, rec.model, rec.area);
      if (ng.proses) ng.proses.value = rec.proses || '';
      if (ng.qty) ng.qty.value = rec.qty || '';
      if (ng.category) ng.category.value = rec.category || '';
      if (ng.reason) ng.reason.value = rec.reason || '';
      if (rec.imageData) {
        ng._imageData = rec.imageData;
        if (ng.imagePreview) ng.imagePreview.innerHTML = `<img src="${rec.imageData}" alt="Preview gambar NG" style="height:100%;object-fit:cover;width:100%"/>`;
      } else {
        ng._imageData = '';
        if (ng.imagePreview) ng.imagePreview.innerHTML = '<span class="small-muted" style="font-size:11px;">Preview</span>';
      }
      if (ng.note) ng.note.value = rec.note || '';
      if (ng.saveBtn) ng.saveBtn.textContent = 'Update';
      updateSaveState();
      if (pageNgInline.classList.contains('hidden')) openNgInlineForm();
    }

    function validateBeforeSave() {
      if (!ng.date || !ng.typeValue) return false;
      if (!ng.date.value) return false;
      if (!ng.typeValue.value) return false;
      if (ng.pic && !ng.pic.value) return false;
      if (ng.model && !ng.model.value) return false;
      if (ng.qty && (ng.qty.value === '' || isNaN(Number(ng.qty.value)))) return false;
      if (ng.area && !ng.area.value) return false;
      if (ng.proses && !ng.proses.value) return false;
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

    // wire type toggles
    if (ng.typeProduksi && ng.typeTrial && ng.typeValue) {
      ng.typeProduksi.addEventListener('click', () => {
        ng.typeValue.value = 'produksi';
        ng.typeProduksi.classList.add('active');
        ng.typeProduksi.setAttribute('aria-pressed', 'true');
        ng.typeTrial.classList.remove('active');
        ng.typeTrial.setAttribute('aria-pressed', 'false');
        updateSaveState();
      });
      ng.typeTrial.addEventListener('click', () => {
        ng.typeValue.value = 'trial';
        ng.typeTrial.classList.add('active');
        ng.typeTrial.setAttribute('aria-pressed', 'true');
        ng.typeProduksi.classList.remove('active');
        ng.typeProduksi.setAttribute('aria-pressed', 'false');
        updateSaveState();
      });
    }

    // partNo -> model -> areas
    if (ng.partNo) {
      ng.partNo.addEventListener('change', (ev) => {
        const partVal = ev.target.value;
        const cfg = findPartConfigLocal(partVal, window.currentLine || currentLine);
        if (cfg && cfg.model) {
          if (ng.model) ng.model.value = cfg.model;
          populateAreasForModel(window.currentLine || currentLine, cfg.model);
        } else {
          if (ng.model) ng.model.value = '';
          if (ng.area) ng.area.innerHTML = '<option value="">— Pilih Area —</option>';
          if (ng.proses) ng.proses.innerHTML = '<option value="">— Pilih NG Proses —</option>';
        }
        updateSaveState();
      });
    }

    if (ng.area) {
      ng.area.addEventListener('change', (ev) => {
        const areaVal = ev.target.value;
        const modelVal = ng.model ? ng.model.value : '';
        populateProcessesForArea(window.currentLine || currentLine, modelVal, areaVal);
        updateSaveState();
      });
    }

    // image input -> preview
    if (ng.imageFile) {
      ng.imageFile.addEventListener('change', (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = (e) => {
          ng._imageData = e.target.result;
          if (ng.imagePreview) ng.imagePreview.innerHTML = `<img src="${ng._imageData}" alt="Preview gambar NG" style="height:100%;object-fit:cover;width:100%"/>`;
        };
        reader.readAsDataURL(f);
      });
    }

    // inputs for validation
    [
      'ngInlineDate',
      'ngPic',
      'ngPartNo',
      'ngQty',
      'ngTypeValue',
      'ngProses',
      'ngArea',
      'ngCategory',
      'ngReason'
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
          showTempNotif(ng.notifErr, 'Periksa semua field wajib: Tanggal, Type, Pic, Model, Area, Proses, Qty', 2600);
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
        showTempNotif(ng.notifSave, 'Data NG Inline berhasil disimpan', 1800);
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

    // export/import
    if (ng.exportCsv) {
      ng.exportCsv.addEventListener('click', () => {
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(ng.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        const key = `nginline_records_${line}`;
        const raw = localStorage.getItem(key) || '[]';
        const recs = JSON.parse(raw);
        const headers = ['id','date','dateFormatted','type','pic','model','partNo','area','proses','qty','category','reason','imageData','note'];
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
        a.download = `nginline_${line}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });
    }

    if (ng.exportXlsx) {
      ng.exportXlsx.addEventListener('click', () => {
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(ng.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        const key = `nginline_records_${line}`;
        const raw = localStorage.getItem(key) || '[]';
        const recs = JSON.parse(raw);
        const sheetData = recs.map((r) => ({
          'Tanggal': r.date || '',
          'Type NG': r.type || '',
          'Pic': r.pic || '',
          'Model': r.model || '',
          'Part No': r.partNo || '',
          'Area': r.area || '',
          'NG Proses': r.proses || '',
          'Qty NG': r.qty || '',
          'NG Kategory': r.category || '',
          'Reason': r.reason || '',
          'Note': r.note || ''
        }));
        const ws = XLSX.utils.json_to_sheet(sheetData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, line || 'NGInline');
        XLSX.writeFile(wb, `nginline_${line || 'data'}.xlsx`);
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
            const date = get('date','Tanggal','tanggal') || '';
            const type = get('type','Type NG') || '';
            const pic = get('pic','Pic') || '';
            const model = get('model','Model') || '';
            const partNo = get('partNo','Part No') || '';
            const area = get('area','Area') || '';
            const proses = get('proses','NG Proses') || '';
            const qty = get('qty','Qty NG') || '';
            const category = get('category','NG Kategory') || '';
            const reason = get('reason','Reason') || '';
            const note = get('note','Note') || '';
            return {
              id: 'nginline-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
              date,
              dateFormatted: date,
              type,
              pic,
              model,
              partNo,
              area,
              proses,
              qty,
              category,
              reason,
              imageData: '',
              note
            };
          });
          const key = getStorageKey();
          const existing = JSON.parse(localStorage.getItem(key) || '[]');
          const merged = existing.concat(rows);
          localStorage.setItem(key, JSON.stringify(merged));
          renderTable();
          showTempNotif(ng.notifSave, `Import ${rows.length} baris NG Inline berhasil.`, 2500);
        };
        reader.readAsArrayBuffer(f);
        ng.importFile.value = '';
      });
    }

    function openNgInlineForm() {
      let line = window.currentLine || currentLine || null;
      if (!line) {
        try { line = localStorage.getItem('nippo_last_line') || null; } catch (e) {}
      }
      if (!line) {
        showTempNotif(ng.notifErr, 'Pilih Line terlebih dahulu di halaman utama.', 2600);
        return;
      }
      currentLine = line;
      window.currentLine = currentLine;
      try { localStorage.setItem('nippo_last_line', currentLine); } catch (e) {}
      pageTitle.textContent = `FORM INPUT NG INLINE  ${line}`;
      const had = populateNgPartNumbers(line);
      if (!had) {
        showTempNotif(ng.notifErr, `Tidak ada daftar part untuk ${line}. Periksa konfigurasi.`, 3000);
      }
      swapViews(page2, pageNgInline);
      footerLeft.innerHTML = `
        <a class="btn-back" href="#" aria-label="Kembali">
          <span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <span style="font-weight:700;">Kembali</span>
        </a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', closeNgInlineForm);
      currentView = 'nginline';
      renderTable();
      computeLayout();

      // focus management
      setTimeout(() => { try { ng.date && ng.date.focus(); } catch (e) {} }, 180);
    }

    function closeNgInlineForm(e) {
      if (e) e.preventDefault();
      pageTitle.textContent = TITLE_LIST;
      swapViews(pageNgInline, page2);
      footerLeft.innerHTML = `<a class="btn-back" href="#" aria-label="Kembali"><span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span style="font-weight:700;">Kembali</span></a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', goBackToMain);
      currentView = 'list';
      computeLayout();
    }

    // tile to open NG Inline
    const tileNgInline = document.getElementById('tile-ng-inline');
    if (tileNgInline) tileNgInline.addEventListener('click', (e) => {
      e.preventDefault();
      if (!currentLine) {
        try {
          const last = localStorage.getItem('nippo_last_line');
          if (last) {
            currentLine = last;
            window.currentLine = currentLine;
            if (subTitle) subTitle.textContent = `${TITLE_LIST} — ${currentLine || '—'}`;
          }
        } catch (e) {}
      }
      if (!currentLine) {
        showTempNotif(ng.notifErr, 'Pilih Line terlebih dahulu (klik E-02..E-07).', 2200);
        return;
      }
      openNgInlineForm();
    });

    // initial
    setDefaults();
    renderTable();
    updateSaveState();

    window.ngInlineAPI = { loadRecords, saveRecords, renderTable, getStorageKey };
  })();

  /* -----------------------
     Downtime integration (revised)
     ----------------------- */
  (function initDowntime() {
    const fld = (id) => document.getElementById(id);
    const dt = {
      start: fld('dtStart'),
      end: fld('dtEnd'),
      btn4m: document.getElementById('dt4m'),
      btnPic: document.getElementById('dtPic'),
      value4m: fld('dt4mValue'),
      valuePic: fld('dtPicValue'),
      waitSupport: fld('dtWaitSupport'),
      ket: fld('dtKet'),
      problemCategory: fld('dtProblemCategory'),
      problemDetail: fld('dtProblemDetail'),
      manualProblemDetailRow: document.getElementById('dtManualProblemDetailRow'),
      manualProblemDetail: fld('dtManualProblemDetail'),
      area: fld('dtArea'),
      countermeasure: fld('dtCountermeasure'),
      statusBtns: document.getElementById('dtStatus'),
      statusValue: fld('dtStatusValue'),
      count: fld('dtCount'),
      totalLoss: fld('dtTotalLoss'),
      note: fld('dtNote'),
      saveBtn: fld('dtSaveBtn'),
      resetBtn: fld('dtResetBtn'),
      notifSave: fld('downtimeNotifSave'),
      notifErr: fld('downtimeNotifErr'),
      tableBody: document.querySelector('#downtimeDataTable tbody'),
      emptyMsg: fld('downtimeEmptyMsg'),
      exportCsv: fld('dtExportCsv'),
      exportXlsx: fld('dtExportXlsx'),
      importFile: fld('dtImportFile'),
      prevBtn: fld('dtPrev'),
      nextBtn: fld('dtNext'),
      formArea: fld('downtimeFormArea')
    };

    let editId = null;
    let currentIndex = -1;

    function getStorageKey() {
      const line = window.currentLine || currentLine || 'E-03';
      return `downtime_records_${line}`;
    }

    function showTempNotif(el, msg, ms = 2200) {
      if (!el) return;
      el.textContent = msg;
      el.style.display = 'block';
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      try { el.focus && el.focus(); } catch (e) {}
      setTimeout(() => (el.style.display = 'none'), ms);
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

    function fmtMinutes(v) {
      if (v === null || v === undefined || isNaN(v)) return '';
      return String(Math.round(v));
    }

    function computeDurations() {
      const s = dt.start && dt.start.value ? new Date(dt.start.value) : null;
      const e = dt.end && dt.end.value ? new Date(dt.end.value) : null;
      if (s && e && !isNaN(s) && !isNaN(e) && e >= s) {
        const diffMin = (e.getTime() - s.getTime()) / 60000;
        if (dt.count) dt.count.value = fmtMinutes(diffMin);
        if (dt.totalLoss) dt.totalLoss.value = fmtMinutes(diffMin);
      } else {
        if (dt.count) dt.count.value = '';
        if (dt.totalLoss) dt.totalLoss.value = '';
      }
    }

    function collectRecord() {
      return {
        id: editId || 'downtime-' + Date.now(),
        start: dt.start && dt.start.value ? dt.start.value : '',
        startFormatted: dt.start && dt.start.value ? new Date(dt.start.value).toLocaleString() : '',
        end: dt.end && dt.end.value ? dt.end.value : '',
        endFormatted: dt.end && dt.end.value ? new Date(dt.end.value).toLocaleString() : '',
        fourM: dt.value4m ? dt.value4m.value : '',
        pic: dt.valuePic ? dt.valuePic.value : '',
        waitSupport: Number(dt.waitSupport && dt.waitSupport.value) || 0,
        ket: dt.ket ? dt.ket.value : '',
        problemCategory: dt.problemCategory ? dt.problemCategory.value : '',
        problemDetail: dt.problemDetail ? dt.problemDetail.value : '',
        manualProblemDetail: dt.manualProblemDetail ? dt.manualProblemDetail.value : '',
        area: dt.area ? dt.area.value : '',
        countermeasure: dt.countermeasure ? dt.countermeasure.value : '',
        status: dt.statusValue ? dt.statusValue.value : '',
        count: dt.count ? dt.count.value : '',
        totalLoss: dt.totalLoss ? dt.totalLoss.value : '',
        note: dt.note ? dt.note.value : ''
      };
    }

    function renderTable() {
      if (!dt.tableBody) return;
      const records = loadRecords();
      dt.tableBody.innerHTML = '';
      if (!records.length) {
        if (dt.emptyMsg) dt.emptyMsg.style.display = 'block';
        return;
      }
      if (dt.emptyMsg) dt.emptyMsg.style.display = 'none';
      records.forEach((rec, idx) => {
        const tr = document.createElement('tr');
        const c = (t) => {
          const td = document.createElement('td');
          td.textContent = t;
          return td;
        };
        tr.appendChild(c(rec.startFormatted || rec.start || ''));
        tr.appendChild(c(rec.endFormatted || rec.end || ''));
        tr.appendChild(c(rec.fourM || ''));
        tr.appendChild(c(rec.pic || ''));
        tr.appendChild(c(rec.area || ''));
        tr.appendChild(c(rec.problemCategory || ''));
        tr.appendChild(c(rec.problemDetail || rec.manualProblemDetail || ''));
        tr.appendChild(c(rec.count || ''));
        tr.appendChild(c(rec.totalLoss || ''));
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
          showTempNotif(dt.notifSave, 'Data Downtime berhasil dihapus', 1600);
        });
        tdAct.appendChild(btnEdit);
        tdAct.appendChild(btnDel);
        tr.appendChild(tdAct);
        dt.tableBody.appendChild(tr);
      });
    }

    // icon-stack handlers (single-select for 4M & PIC; status single)
    function wireIconStack(container, hiddenInput, options = {multi: true, singleDeactivate: false}) {
      if (!container) return;
      const buttons = Array.from(container.querySelectorAll('.icon-btn'));
      buttons.forEach(btn => {
        if (!btn.hasAttribute('aria-pressed')) btn.setAttribute('aria-pressed', 'false');
      });
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const wasActive = btn.classList.contains('active');
          if (options.multi) {
            btn.classList.toggle('active');
            btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
          } else {
            if (wasActive && options.singleDeactivate) {
              btn.classList.remove('active');
              btn.setAttribute('aria-pressed', 'false');
            } else {
              buttons.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
              btn.classList.add('active');
              btn.setAttribute('aria-pressed', 'true');
            }
          }
          const active = buttons.filter(b => b.classList.contains('active')).map(b => b.getAttribute('data-value') || b.textContent.trim());
          if (hiddenInput) {
            hiddenInput.value = active.join(',');
            hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      });
    }

    // set defaults for Downtime (dates empty, populate area, hide manual detail)
    function setDefaults() {
      if (!dt.start) return;
      dt.start.value = ''; // empty like Nippo
      dt.end.value = '';
      if (dt.value4m) dt.value4m.value = '';
      if (dt.valuePic) dt.valuePic.value = '';
      if (dt.waitSupport) dt.waitSupport.value = '';
      if (dt.ket) dt.ket.value = '';
      if (dt.problemCategory) dt.problemCategory.innerHTML = '<option value="">— Pilih Kategori —</option>';
      if (dt.problemDetail) dt.problemDetail.innerHTML = '<option value="">— Pilih Detail —</option>';
      if (dt.manualProblemDetail) dt.manualProblemDetail.value = '';
      if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = 'none';
      if (dt.area) {
        dt.area.innerHTML = '<option value="">— Pilih Area —</option>';
        STATIC_DOWNTIME_AREAS.forEach(a => {
          const opt = document.createElement('option'); opt.value = a; opt.textContent = a; dt.area.appendChild(opt);
        });
      }
      if (dt.countermeasure) dt.countermeasure.value = '';
      if (dt.statusValue) dt.statusValue.value = '';
      if (dt.count) dt.count.value = '';
      if (dt.totalLoss) dt.totalLoss.value = '';
      if (dt.note) dt.note.value = '';

      const allIconBtns = (selector) => Array.from((selector && selector.querySelectorAll) ? selector.querySelectorAll('.icon-btn') : []);
      allIconBtns(dt.btn4m).forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      allIconBtns(dt.btnPic).forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      allIconBtns(dt.statusBtns).forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      if (dt.value4m) dt.value4m.value = '';
      if (dt.valuePic) dt.valuePic.value = '';
      if (dt.statusValue) dt.statusValue.value = '';
      editId = null;
      updateSaveState();
    }

    // populate problem categories based on PIC hidden value
    function populateProblemCategoriesForPic() {
      if (!dt.problemCategory) return;
      const picVal = (dt.valuePic && dt.valuePic.value) ? dt.valuePic.value.trim() : '';
      dt.problemCategory.innerHTML = '<option value="">— Pilih Kategori —</option>';
      if (!picVal) return;
      const picKey = picVal.split(',')[0];
      const cats = PROBLEM_CATEGORY_BY_PIC[picKey] || [];
      cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        dt.problemCategory.appendChild(opt);
      });
    }

    // populate problem details for selected category and add "Lainnya"
    function populateProblemDetailsForCategory() {
      if (!dt.problemDetail || !dt.problemCategory) return;
      const cat = dt.problemCategory.value || '';
      dt.problemDetail.innerHTML = '<option value="">— Pilih Detail —</option>';
      if (!cat) {
        if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = 'none';
        return;
      }
      const details = PROBLEM_DETAIL_BY_CATEGORY[cat] || [];
      details.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d;
        opt.textContent = d;
        dt.problemDetail.appendChild(opt);
      });
      const otherOpt = document.createElement('option');
      otherOpt.value = 'Lainnya';
      otherOpt.textContent = 'Lainnya';
      dt.problemDetail.appendChild(otherOpt);
      if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = 'none';
    }

    // wire stacks: 4M single-select, PIC single-select, status single-select
    wireIconStack(dt.btn4m, dt.value4m, { multi: false, singleDeactivate: true });
    wireIconStack(dt.btnPic, dt.valuePic, { multi: false, singleDeactivate: true });
    wireIconStack(dt.statusBtns, dt.statusValue, { multi: false, singleDeactivate: true });

    // when PIC hidden input changes -> populate categories
    if (dt.valuePic) {
      dt.valuePic.addEventListener('change', () => {
        populateProblemCategoriesForPic();
        if (dt.problemDetail) dt.problemDetail.innerHTML = '<option value="">— Pilih Detail —</option>';
        if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = 'none';
        updateSaveState();
      });
    }

    // when category changes -> populate details
    if (dt.problemCategory) {
      dt.problemCategory.addEventListener('change', () => {
        populateProblemDetailsForCategory();
        updateSaveState();
      });
    }

    // when detail changes -> show manual if 'Lainnya'
    if (dt.problemDetail) {
      dt.problemDetail.addEventListener('change', () => {
        const val = dt.problemDetail.value || '';
        if (val === 'Lainnya') {
          if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = '';
          setTimeout(() => { try { dt.manualProblemDetail && dt.manualProblemDetail.focus(); } catch (e) {} }, 80);
        } else {
          if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = 'none';
          if (dt.manualProblemDetail) dt.manualProblemDetail.value = '';
        }
        updateSaveState();
      });
    }

    // start/end duration recompute
    if (dt.start) dt.start.addEventListener('change', () => { computeDurations(); updateSaveState(); });
    if (dt.end) dt.end.addEventListener('change', () => { computeDurations(); updateSaveState(); });

    function validateBeforeSave() {
      if (!dt.start || !dt.end || !dt.area) return false;
      const s = dt.start.value ? new Date(dt.start.value) : null;
      const e = dt.end.value ? new Date(dt.end.value) : null;
      if (!s || !e || isNaN(s) || isNaN(e) || e < s) return false;
      if (!dt.area.value) return false;
      if (dt.valuePic && !dt.valuePic.value) return false;
      if (dt.problemCategory && !dt.problemCategory.value) return false;
      if (dt.problemDetail && !dt.problemDetail.value) return false;
      if (dt.problemDetail && dt.problemDetail.value === 'Lainnya') {
        if (!dt.manualProblemDetail || !dt.manualProblemDetail.value.trim()) return false;
      }
      return true;
    }

    function updateSaveState() {
      const ok = validateBeforeSave();
      if (dt.saveBtn) {
        dt.saveBtn.disabled = !ok;
        if (ok) dt.saveBtn.classList.remove('secondary');
        else dt.saveBtn.classList.add('secondary');
      }
    }

    // save handler
    if (dt.saveBtn) {
      dt.saveBtn.addEventListener('click', () => {
        if (!validateBeforeSave()) {
          showTempNotif(dt.notifErr, 'Periksa field wajib: Waktu Awal / Waktu Akhir / Area / PIC / Kategori / Detail', 3000);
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
        showTempNotif(dt.notifSave, 'Data Downtime berhasil disimpan', 1800);
      });
    }

    if (dt.resetBtn) {
      dt.resetBtn.addEventListener('click', () => {
        if (!confirm('Reset semua field?')) return;
        setDefaults();
      });
    }

    // prev/next handlers
    if (dt.prevBtn) {
      dt.prevBtn.addEventListener('click', () => {
        const arr = loadRecords();
        if (!arr.length) return;
        if (currentIndex <= 0) currentIndex = arr.length - 1;
        else currentIndex--;
        const rec = arr[currentIndex];
        if (rec) loadIntoForm(rec.id);
      });
    }
    if (dt.nextBtn) {
      dt.nextBtn.addEventListener('click', () => {
        const arr = loadRecords();
        if (!arr.length) return;
        if (currentIndex >= arr.length - 1) currentIndex = 0;
        else currentIndex++;
        const rec = arr[currentIndex];
        if (rec) loadIntoForm(rec.id);
      });
    }

    // export/import handlers
    if (dt.exportCsv) {
      dt.exportCsv.addEventListener('click', () => {
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(dt.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        const key = getStorageKey();
        const raw = localStorage.getItem(key) || '[]';
        const recs = JSON.parse(raw);
        const headers = ['id','start','startFormatted','end','endFormatted','fourM','pic','waitSupport','ket','problemCategory','problemDetail','manualProblemDetail','area','countermeasure','status','count','totalLoss','note'];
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
        a.download = `downtime_${line}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });
    }

    if (dt.exportXlsx) {
      dt.exportXlsx.addEventListener('click', () => {
        const line = window.currentLine || currentLine;
        if (!line) { showTempNotif(dt.notifErr, 'Pilih Line terlebih dahulu.', 2000); return; }
        const key = getStorageKey();
        const raw = localStorage.getItem(key) || '[]';
        const recs = JSON.parse(raw);
        const sheetData = recs.map((r) => ({
          'Start': r.startFormatted || r.start || '',
          'End': r.endFormatted || r.end || '',
          '4M': r.fourM || '',
          'PIC': r.pic || '',
          'Area': r.area || '',
          'Problem Kategory': r.problemCategory || '',
          'Problem Detail': r.problemDetail || r.manualProblemDetail || '',
          'Count (min)': r.count || '',
          'TotalLoss (min)': r.totalLoss || '',
          'Note': r.note || ''
        }));
        const ws = XLSX.utils.json_to_sheet(sheetData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, line || 'Downtime');
        XLSX.writeFile(wb, `downtime_${line || 'data'}.xlsx`);
      });
    }

    if (dt.importFile) {
      dt.importFile.addEventListener('change', (ev) => {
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
            showTempNotif(dt.notifErr, 'Gagal membaca file. Pastikan format CSV/XLSX benar.', 3000);
            return;
          }
          if (!parsed || !parsed.length) {
            showTempNotif(dt.notifErr, 'File kosong atau format tidak dikenali.', 2600);
            return;
          }
          const rows = parsed.map((row) => {
            const get = (...keys) => {
              for (const k of keys) {
                if (k in row && row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') return row[k];
              }
              return '';
            };
            const start = get('start','Start','Tanggal','Waktu Awal') || '';
            const end = get('end','End','Waktu Akhir') || '';
            const fourM = get('fourM','4M') || '';
            const pic = get('pic','PIC') || '';
            const waitSupport = Number(get('waitSupport','Waktu Tunggu Pic Support')) || 0;
            const ket = get('ket','Ket','Keterangan') || '';
            const problemCategory = get('problemCategory','Problem Kategory','Problem Kategori') || '';
            const problemDetail = get('problemDetail','Problem Detail') || '';
            const manualProblemDetail = get('manualProblemDetail','Manual Problem Detail') || '';
            const area = get('area','Area') || '';
            const countermeasure = get('countermeasure','Countermeasure') || '';
            const status = get('status','Status') || '';
            const count = get('count','Count') || '';
            const totalLoss = get('totalLoss','TotalLoss','Total Losstime') || '';
            const note = get('note','Note') || '';
            return {
              id: 'downtime-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
              start,
              startFormatted: start,
              end,
              endFormatted: end,
              fourM,
              pic,
              waitSupport,
              ket,
              problemCategory,
              problemDetail,
              manualProblemDetail,
              area,
              countermeasure,
              status,
              count,
              totalLoss,
              note
            };
          });
          const key = getStorageKey();
          const existing = JSON.parse(localStorage.getItem(key) || '[]');
          const merged = existing.concat(rows);
          localStorage.setItem(key, JSON.stringify(merged));
          renderTable();
          showTempNotif(dt.notifSave, `Import ${rows.length} baris Downtime berhasil.`, 2500);
        };
        reader.readAsArrayBuffer(f);
        dt.importFile.value = '';
      });
    }

    function loadIntoForm(id) {
      const rec = loadRecords().find((r) => r.id === id);
      if (!rec) return;
      editId = rec.id;
      if (dt.start) dt.start.value = rec.start || '';
      if (dt.end) dt.end.value = rec.end || '';
      if (dt.value4m) dt.value4m.value = rec.fourM || '';
      if (dt.valuePic) dt.valuePic.value = rec.pic || '';
      const setActiveFromHidden = (container, hiddenVal) => {
        if (!container) return;
        const vals = (hiddenVal || '').split(',').map(s => s.trim()).filter(Boolean);
        const buttons = Array.from(container.querySelectorAll('.icon-btn'));
        buttons.forEach(b => {
          const v = b.getAttribute('data-value') || b.textContent.trim();
          b.classList.toggle('active', vals.includes(v));
          b.setAttribute('aria-pressed', String(vals.includes(v)));
        });
      };
      setActiveFromHidden(dt.btn4m, rec.fourM || '');
      setActiveFromHidden(dt.btnPic, rec.pic || '');
      if (dt.waitSupport) dt.waitSupport.value = rec.waitSupport || '';
      if (dt.ket) dt.ket.value = rec.ket || '';
      if (dt.problemCategory) dt.problemCategory.value = rec.problemCategory || '';
      populateProblemDetailsForCategory();
      if (dt.problemDetail) dt.problemDetail.value = rec.problemDetail || '';
      if (rec.problemDetail === 'Lainnya' || (rec.manualProblemDetail && rec.manualProblemDetail.trim())) {
        if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = '';
        if (dt.manualProblemDetail) dt.manualProblemDetail.value = rec.manualProblemDetail || '';
      } else {
        if (dt.manualProblemDetailRow) dt.manualProblemDetailRow.style.display = 'none';
      }
      if (dt.area) {
        dt.area.value = rec.area || '';
      }
      if (dt.countermeasure) dt.countermeasure.value = rec.countermeasure || '';
      if (dt.statusValue) {
        dt.statusValue.value = rec.status || '';
        const statusBtns = Array.from(dt.statusBtns.querySelectorAll('.icon-btn'));
        statusBtns.forEach(b => {
          const v = b.getAttribute('data-value') || b.textContent.trim();
          b.classList.toggle('active', v === rec.status);
          b.setAttribute('aria-pressed', String(v === rec.status));
        });
      }
      if (dt.count) dt.count.value = rec.count || '';
      if (dt.totalLoss) dt.totalLoss.value = rec.totalLoss || '';
      if (dt.note) dt.note.value = rec.note || '';
      if (dt.saveBtn) dt.saveBtn.textContent = 'Update';
      updateSaveState();
      if (pageDowntime.classList.contains('hidden')) openDowntimeForm();
    }

    function openDowntimeForm() {
      let line = window.currentLine || currentLine || null;
      if (!line) {
        try { line = localStorage.getItem('nippo_last_line') || null; } catch (e) {}
      }
      if (!line) {
        showTempNotif(dt.notifErr, 'Pilih Line terlebih dahulu di halaman utama.', 2600);
        return;
      }
      currentLine = line;
      window.currentLine = currentLine;
      try { localStorage.setItem('nippo_last_line', currentLine); } catch (e) {}
      pageTitle.textContent = `FORM INPUT DOWNTIME  ${line}`;
      if (dt.area) {
        dt.area.innerHTML = '<option value="">— Pilih Area —</option>';
        STATIC_DOWNTIME_AREAS.forEach(a => {
          const opt = document.createElement('option'); opt.value = a; opt.textContent = a; dt.area.appendChild(opt);
        });
      }
      swapViews(page2, pageDowntime);
      footerLeft.innerHTML = `
        <a class="btn-back" href="#" aria-label="Kembali">
          <span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <span style="font-weight:700;">Kembali</span>
        </a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', closeDowntimeForm);
      currentView = 'downtime';
      renderTable();
      computeLayout();

      setTimeout(() => { try { dt.start && dt.start.focus(); } catch (e) {} }, 180);
    }

    function closeDowntimeForm(e) {
      if (e) e.preventDefault();
      pageTitle.textContent = TITLE_LIST;
      swapViews(pageDowntime, page2);
      footerLeft.innerHTML = `<a class="btn-back" href="#" aria-label="Kembali"><span class="circle" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#020202" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span style="font-weight:700;">Kembali</span></a>`;
      const btn = footerLeft.querySelector('.btn-back');
      if (btn) btn.addEventListener('click', goBackToMain);
      currentView = 'list';
      computeLayout();
    }

    // wire tile-downtime
    const tileDowntime = document.getElementById('tile-downtime');
    if (tileDowntime) tileDowntime.addEventListener('click', (e) => {
      e.preventDefault();
      if (!currentLine) {
        try {
          const last = localStorage.getItem('nippo_last_line');
          if (last) {
            currentLine = last;
            window.currentLine = currentLine;
            if (subTitle) subTitle.textContent = `${TITLE_LIST} — ${currentLine || '—'}`;
          }
        } catch (e) {}
      }
      if (!currentLine) {
        showTempNotif(dt.notifErr, 'Pilih Line terlebih dahulu (klik E-02..E-07).', 2200);
        return;
      }
      setDefaults();
      openDowntimeForm();
    });

    // initial
    setDefaults();
    renderTable();
    updateSaveState();

    window.downtimeAPI = { loadRecords, saveRecords, renderTable, getStorageKey };
  })();

  // final shared setDefaults (nippo shared)
  function setDefaults() {
    const fld = (id) => document.getElementById(id);
    const n = {
      waktuAwal: fld('nippoWaktuAwal'),
      waktuAkhir: fld('nippoWaktuAkhir'),
      partNumber: fld('nippoPartNumber'),
      mp: fld('nippoMp'),
      cycleTime: fld('nippoCycleTime'),
      qty: fld('nippoQty'),
      breakMin: fld('nippoBreakMin'),
      dandori: fld('nippoDandori'),
      waktuProblem: fld('nippoWaktuProblem'),
      totalRepair: fld('nippoTotalRepair'),
      downtimeReguler: fld('nippoDowntimeReguler'),
      earned: fld('nippoEarned'),
      operationMin: fld('nippoOperationMin'),
      workMin: fld('nippoWorkMin'),
      peff: fld('nippoPeff'),
      waktuDibutuhkan: fld('nippoWaktuDibutuhkan'),
      seharusnyaPeff: fld('nippoSeharusnyaPeff'),
      straightpass: fld('nippoStraightpass'),
      note: fld('nippoNote'),
      saveBtn: fld('nippoSaveBtn'),
      editBanner: fld('nippoEditBanner')
    };
    if (!n.waktuAwal) return;
    n.waktuAwal.value = '';
    n.waktuAkhir.value = '';
    if (n.partNumber) n.partNumber.value = '';
    if (n.mp) n.mp.value = '';
    if (n.cycleTime) n.cycleTime.value = '';
    if (n.qty) n.qty.value = '';
    if (n.breakMin) n.breakMin.value = '';
    if (n.dandori) n.dandori.value = '';
    if (n.waktuProblem) n.waktuProblem.value = '';
    if (n.totalRepair) n.totalRepair.value = '';
    if (n.downtimeReguler) n.downtimeReguler.value = '';
    if (n.earned) n.earned.value = '';
    if (n.operationMin) n.operationMin.value = '';
    if (n.workMin) n.workMin.value = '';
    if (n.peff) n.peff.value = '';
    if (n.waktuDibutuhkan) n.waktuDibutuhkan.value = '';
    if (n.seharusnyaPeff) n.seharusnyaPeff.value = '';
    if (n.straightpass) n.straightpass.value = '';
    if (n.note) n.note.value = '';
    if (n.saveBtn) n.saveBtn.textContent = '💾 Save';
    if (n.editBanner) n.editBanner.style.display = 'none';

    const typeBtns = [document.getElementById('ngTypeProduksi'), document.getElementById('ngTypeTrial')].filter(Boolean);
    typeBtns.forEach(b => b.setAttribute('aria-pressed', b.classList.contains('active') ? 'true' : 'false'));
    const allIconBtns = Array.from(document.querySelectorAll('.icon-btn'));
    allIconBtns.forEach(b => {
      if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', b.classList.contains('active') ? 'true' : 'false');
    });
  }
})();