/*
JAVASCRIPT FILE - kaam. Hisson ki list:
  1. DEFAULT 7 COLORS
  2. SAVE KIYA DATA LOAD KARNA
  3. CHHOTA MESSAGE (toast)
  4. SIDE MENU AUR FILTER
  5. FORM KA LOGIN / LOGOUT SWITCH
  6. EXPORT CSV
  7. RESET COLORS (random)
  8. THEME 1-4 AUR +
  9. IMPORT CSV
  10. AVATAR COLOR BAR
  11. CUSTOM COLUMNS
  12. COLOR WHEEL
  13. NAYA USER ADD KARNA
  14. DELETE POPUP
  15. LOGIN/LOGOUT BADALNA, SAVE, SEARCH
  16. TABLE DIKHANA
  17. UPLOAD PICS
*/

/* ==================== 1. DEFAULT 7 COLORS ==================== */
const DEFAULT_SWATCHES = ["#EDE9FE", "#D1FAE5", "#DBEAFE", "#FFEDD5", "#E0E7FF", "#FCE7F3", "#FEF9C3"];


/* ==================== 2. SAVE KIYA DATA LOAD KARNA ==================== */
function normalizeStatus(st) {
  const val = String(st || "")
    .trim()
    .toLowerCase();
  if (val === "live" || val === "online" || val === "login") return "login";
  return "logout";
}

let users = JSON.parse(localStorage.getItem("directory_users") || "[]").map((u) => ({
  ...u,
  status: normalizeStatus(u.status),
  customFields: Array.isArray(u.customFields) ? u.customFields : [],
}));

let barSwatches = JSON.parse(localStorage.getItem("bar_soft_swatches") || "null");
if (!Array.isArray(barSwatches) || barSwatches.length === 0) {
  barSwatches = [...DEFAULT_SWATCHES];
}

let selectedColor = barSwatches[0];
let currentFilter = "all";

const mainSwatchesContainer = document.getElementById("mainSwatches");
const openCustomPickerBtn = document.getElementById("openCustomPickerBtn");
const toastEl = document.getElementById("toastMsg");
let toastTimer = null;

let lastTappedHex = null;
let lastTapTimestamp = 0;
let blockPickerOpenUntil = 0;


/* ==================== 3. CHHOTA MESSAGE (toast) ==================== */
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
}


/* ==================== 4. SIDE MENU AUR FILTER ==================== */
const verticalNavbar = document.getElementById("verticalNavbar");
const collapseNavBtn = document.getElementById("collapseNavBtn");
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");

collapseNavBtn.addEventListener("click", () => {
  verticalNavbar.classList.toggle("collapsed");
});

mobileMenuBtn.addEventListener("click", () => {
  verticalNavbar.classList.toggle("mobile-open");
  sidebarBackdrop.classList.toggle("open");
});

sidebarBackdrop.addEventListener("click", () => {
  verticalNavbar.classList.remove("mobile-open");
  sidebarBackdrop.classList.remove("open");
});

function setActiveFilter(filterVal) {
  currentFilter = filterVal;
  document.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.filter === filterVal);
  });
  document.querySelectorAll(".nav-item[data-filter]").forEach((n) => {
    n.classList.toggle("active", n.dataset.filter === filterVal);
  });
  verticalNavbar.classList.remove("mobile-open");
  sidebarBackdrop.classList.remove("open");
  renderUsers();
}

document.querySelectorAll(".tab, .nav-item[data-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveFilter(btn.dataset.filter);
  });
});


/* ==================== 5. FORM KA LOGIN / LOGOUT SWITCH ==================== */
const userStatusInput = document.getElementById("userStatus");
const statusOptionBtns = document.querySelectorAll(".status-option");

function setFormStatus(statusVal) {
  userStatusInput.value = statusVal;
  statusOptionBtns.forEach((btn) => {
    btn.classList.remove("active-login", "active-logout");
    if (btn.dataset.status === statusVal) {
      btn.classList.add(statusVal === "login" ? "active-login" : "active-logout");
    }
  });
}

statusOptionBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    setFormStatus(btn.dataset.status);
  });
});


/* ==================== 6. EXPORT CSV ==================== */
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  if (users.length === 0) {
    showToast("No users to export");
    return;
  }
  const extraKeys = [];
  const seen = new Set();
  users.forEach((u) => {
    (u.customFields || []).forEach((cf) => {
      const k = cf.label.trim();
      if (k && !seen.has(k.toLowerCase())) {
        seen.add(k.toLowerCase());
        extraKeys.push(k);
      }
    });
  });

  const hasPhoto = users.some((u) => u.photo);
  const headers = ["Name", "Email", ...extraKeys, "Status", ...(hasPhoto ? ["Photo"] : [])];
  const rows = users.map((u) => {
    const map = {};
    (u.customFields || []).forEach((cf) => {
      map[cf.label.trim().toLowerCase()] = cf.value;
    });
    return [
      u.name,
      u.email,
      ...extraKeys.map((k) => map[k.toLowerCase()] || ""),
      u.status === "login" ? "Login" : "Logout",
      ...(hasPhoto ? [u.photo || ""] : []),
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(",");
  });

  const headerRow = headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(",");
  const csvContent = "\uFEFF" + [headerRow, ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "directoryx.csv";
  link.click();
  showToast("CSV exported");
});


/* ==================== 7. RESET COLORS (random) ==================== */
function hexHue(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b),
    d = max - Math.min(r, g, b);
  if (!d) return 0;
  const h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function randomSwatches(oldColors) {
  const oldHues = oldColors.map(hexHue);
  const gap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  let best = 0,
    bestScore = -1;
  for (let t = 0; t < 40; t++) {
    const base = Math.random() * (360 / 7);
    const score = Math.min(
      ...[0, 1, 2, 3, 4, 5, 6].map((i) => Math.min(...oldHues.map((h) => gap(base + i * (360 / 7), h)))),
    );
    if (score > bestScore) {
      best = base;
      bestScore = score;
    }
  }
  return [0, 1, 2, 3, 4, 5, 6].map((i) =>
    getSoftColorHex((best + i * (360 / 7)) % 360, 0.6 + Math.random() * 0.4, Math.random() * 0.4),
  );
}

document.getElementById("resetColorsBtn").addEventListener("click", () => {
  barSwatches = randomSwatches(barSwatches);
  selectedColor = barSwatches[0];
  saveSwatches();
  renderSwatchBar();
  showToast("New random colors");
});


/* ==================== 8. THEME 1-4 AUR + ==================== */
const THEMES = [
  ["Green", "#0f7653", "#0b5d41", "#ecfdf5", "#d1fae5", "#f6f8f7"],
  ["Blue", "#1d4ed8", "#1e3a8a", "#eff6ff", "#dbeafe", "#f5f7fb"],
  ["Purple", "#6d28d9", "#4c1d95", "#f5f3ff", "#ede9fe", "#f8f7fc"],
  ["Pink", "#be185d", "#831843", "#fdf2f8", "#fce7f3", "#fcf6f9"],
];
const themeRow = document.getElementById("themeRow");

let pickerTarget = "avatar";

function applyTheme(value) {
  const custom = /^#[0-9A-F]{6}$/i.test(value) ? value : null;
  document.documentElement.style.setProperty("--plus", custom || "#ffffff");
  if (custom) {
    document.documentElement.style.setProperty("--accent", custom);
    document.documentElement.style.setProperty("--accent-shadow", "none");
  } else {
    document.documentElement.style.removeProperty("--accent");
    document.documentElement.style.removeProperty("--accent-shadow");
  }
  const theme = THEMES[Number(value)] ? Number(value) : 0;
  let colors = THEMES[theme].slice(1);
  if (custom) {
    const h = Math.round(hexHue(custom));
    colors = [
      `hsl(${h}, 65%, 30%)`,
      `hsl(${h}, 65%, 22%)`,
      custom,
      `hsl(${h}, 70%, 90%)`,
      `hsl(${h}, 30%, 97%)`,
    ];
  }
  ["--primary", "--primary-hover", "--tint", "--tint-2", "--bg"].forEach((name, i) => {
    document.documentElement.style.setProperty(name, colors[i]);
  });
  const buttonColors = custom ? [custom, custom, "#1e293b"] : [colors[0], colors[1], "#ffffff"];
  ["--btn", "--btn-hover", "--on-btn"].forEach((name, i) => {
    document.documentElement.style.setProperty(name, buttonColors[i]);
  });
  [...themeRow.children].forEach((btn, i) =>
    btn.classList.toggle("active", custom ? btn.id === "customThemeBtn" : i === theme),
  );
  localStorage.setItem("directory_theme", custom || theme);
}

THEMES.forEach(([name, color], i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-btn";
  btn.textContent = i + 1;
  btn.title = name;
  btn.style.background = color;
  btn.addEventListener("click", () => {
    applyTheme(i);
    showToast(`${name} theme`);
  });
  themeRow.appendChild(btn);
});
const customThemeBtn = document.createElement("button");
customThemeBtn.type = "button";
customThemeBtn.id = "customThemeBtn";
customThemeBtn.className = "theme-btn";
customThemeBtn.textContent = "+";
customThemeBtn.title = "Choose theme color";
themeRow.addEventListener("click", (e) => {
  const btn = e.target.closest(".theme-btn");
  if (!btn || btn === customThemeBtn) return;
  btn.classList.remove("pop");
  void btn.offsetWidth;
  btn.classList.add("pop");
  setTimeout(() => btn.classList.remove("pop"), 450);
});

customThemeBtn.addEventListener("click", () => {
  if (customThemeBtn.classList.contains("pop")) return;
  customThemeBtn.classList.add("pop");
  setTimeout(() => {
    customThemeBtn.classList.remove("pop");
    verticalNavbar.classList.remove("mobile-open");
    sidebarBackdrop.classList.remove("open");
    openPicker("theme");
  }, 450);
});
themeRow.appendChild(customThemeBtn);
applyTheme(localStorage.getItem("directory_theme"));


/* ==================== 9. IMPORT CSV ==================== */
const importCsvBtn = document.getElementById("importCsvBtn");
const csvFileInput = document.getElementById("csvFileInput");

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

importCsvBtn.addEventListener("click", () => {
  csvFileInput.value = "";
  csvFileInput.click();
});

csvFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    const text = String(evt.target.result || "");
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      showToast("CSV file is empty or invalid");
      return;
    }

    const headers = parseCsvLine(lines[0]);
    const nameIdx = headers.findIndex((h) => h.toLowerCase() === "name" || h.toLowerCase() === "full name");
    const emailIdx = headers.findIndex(
      (h) => h.toLowerCase() === "email" || h.toLowerCase() === "email address",
    );
    const statusIdx = headers.findIndex(
      (h) => h.toLowerCase() === "status" || h.toLowerCase() === "presence",
    );

    const photoIdx = headers.findIndex((h) => h.toLowerCase() === "photo");

    if (nameIdx === -1 || emailIdx === -1) {
      showToast("CSV must have Name and Email columns");
      return;
    }

    let importedCount = 0;
    let skippedCount = 0;
    let photoAdded = 0;
    const imported = [];
    const knownEmails = new Set(users.map((u) => u.email.toLowerCase()));
    for (let r = 1; r < lines.length; r++) {
      const cols = parseCsvLine(lines[r]);
      const name = cols[nameIdx] || "";
      const email = cols[emailIdx] || "";
      if (!name || !email) continue;
      const rawPhoto = photoIdx !== -1 ? cols[photoIdx] || "" : "";
      const photo = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(rawPhoto) ? rawPhoto : "";
      if (knownEmails.has(email.toLowerCase())) {
        const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (existing && photo && !existing.photo) {
          existing.photo = photo;
          photoAdded++;
        }
        skippedCount++;
        continue;
      }
      knownEmails.add(email.toLowerCase());

      const status = statusIdx !== -1 ? normalizeStatus(cols[statusIdx]) : "login";
      const customFields = [];
      headers.forEach((h, idx) => {
        if (idx !== nameIdx && idx !== emailIdx && idx !== statusIdx && idx !== photoIdx && h && cols[idx]) {
          customFields.push({ label: h, value: cols[idx] });
        }
      });

      const swatchColor = barSwatches[(users.length + importedCount) % barSwatches.length];
      imported.push({
        id: Date.now() + r,
        name,
        email,
        status,
        color: swatchColor,
        photo,
        customFields,
      });
      importedCount++;
    }

    if (importedCount > 0) {
      users = [...imported, ...users];
      saveAndRender();
      verticalNavbar.classList.remove("mobile-open");
      sidebarBackdrop.classList.remove("open");
      showToast(`Imported ${importedCount}, skipped ${skippedCount} duplicate`);
    } else {
      if (photoAdded) {
        saveAndRender();
        showToast(`Added ${photoAdded} picture${photoAdded > 1 ? "s" : ""}`);
        return;
      }
      showToast(skippedCount ? `All ${skippedCount} already exist` : "No valid user rows found");
    }
  };
  reader.readAsText(file);
});


/* ==================== 10. AVATAR COLOR BAR ==================== */
function saveSwatches() {
  localStorage.setItem("bar_soft_swatches", JSON.stringify(barSwatches));
}

function renderSwatchBar() {
  const scrollPos = mainSwatchesContainer.scrollLeft;
  mainSwatchesContainer.querySelectorAll(".swatch").forEach((el) => el.remove());

  barSwatches.forEach((hex) => {
    const isSelected = hex.toUpperCase() === selectedColor.toUpperCase();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "swatch" + (isSelected ? " active" : "");
    btn.dataset.color = hex;
    btn.style.background = hex;
    btn.title = `${hex} (Double tap to remove)`;
    if (isSelected) {
      btn.textContent = "✓";
    }

    btn.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const now = Date.now();
      const upperHex = hex.toUpperCase();

      if (lastTappedHex === upperHex && now - lastTapTimestamp < 450) {
        lastTappedHex = null;
        lastTapTimestamp = 0;
        blockPickerOpenUntil = now + 500;
        removeSwatchFromBar(hex);
      } else {
        lastTappedHex = upperHex;
        lastTapTimestamp = now;
        if (!isSelected) {
          selectedColor = hex;
          renderSwatchBar();
        }
      }
    });

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    mainSwatchesContainer.insertBefore(btn, openCustomPickerBtn);
  });
  mainSwatchesContainer.scrollLeft = scrollPos;
}

function removeSwatchFromBar(hexToRemove) {
  if (barSwatches.length <= 1) {
    showToast("At least 1 color is required");
    return;
  }
  const upper = hexToRemove.toUpperCase();
  barSwatches = barSwatches.filter((c) => c.toUpperCase() !== upper);
  if (selectedColor.toUpperCase() === upper) {
    selectedColor = barSwatches[0];
  }
  saveSwatches();
  renderSwatchBar();
  showToast("Color removed from bar");
}

function addCustomSwatchToBar(hex) {
  const normalized = hex.toUpperCase();
  barSwatches = [normalized, ...barSwatches.filter((c) => c.toUpperCase() !== normalized)];
  saveSwatches();
  selectedColor = normalized;
  lastTappedHex = null;
  lastTapTimestamp = 0;
  renderSwatchBar();
  const added = mainSwatchesContainer.querySelector(".swatch.active");
  if (added) mainSwatchesContainer.scrollLeft = 0;
}

renderSwatchBar();


/* ==================== 11. CUSTOM COLUMNS ==================== */
const customFieldsList = document.getElementById("customFieldsList");
const addCustomFieldBtn = document.getElementById("addCustomFieldBtn");

function createCustomFieldRow(labelVal = "", valueVal = "") {
  const row = document.createElement("div");
  row.className = "custom-field-row";
  row.innerHTML = `
        <input type="text" class="cf-label" placeholder="Column" value="${labelVal}" />
        <input type="text" class="cf-value" placeholder="Value" value="${valueVal}" />
        <button type="button" class="remove-field-btn" title="Remove field">✕</button>
      `;
  row.querySelector(".remove-field-btn").addEventListener("click", () => {
    row.remove();
  });
  customFieldsList.appendChild(row);
}

addCustomFieldBtn.addEventListener("click", () => {
  createCustomFieldRow();
});


/* ==================== 12. COLOR WHEEL ==================== */
const pickerModal = document.getElementById("pickerModal");
const cancelPickerBtn = document.getElementById("cancelPickerBtn");
const applyPickerBtn = document.getElementById("applyPickerBtn");
const hexCodeInput = document.getElementById("hexCodeInput");
const selectedColorPill = document.getElementById("selectedColorPill");
const wheelStage = document.getElementById("wheelStage");
const canvas = document.getElementById("colorWheelCanvas");
const ctx = canvas.getContext("2d");
const hueKnob = document.getElementById("hueKnob");
const svKnob = document.getElementById("svKnob");

const size = 250;
const cx = 125;
const cy = 125;
const outerR = 120;
const innerR = 96;
const sqSize = 114;
const sqX = cx - sqSize / 2;
const sqY = cy - sqSize / 2;

const MIN_SAT = 0.04;
const MAX_SAT = 0.24;
const MIN_VAL = 0.9;
const MAX_VAL = 1.0;

let hue = 250;
let normX = 0.65;
let normY = 0.1;
let dragMode = null;

function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    g = 0;
    b = c;
  } else {
    r = c;
    g = 0;
    b = x;
  }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function rgbToHex(r, g, b) {
  return (
    "#" +
    [r, g, b]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function getSoftColorHex(h, nx, ny) {
  const s = MIN_SAT + nx * (MAX_SAT - MIN_SAT);
  const v = MAX_VAL - ny * (MAX_VAL - MIN_VAL);
  const [r, g, b] = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

function hexToSoftState(hex) {
  const clean = hex.replace("#", "");
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return null;
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  const d = max - min;
  let h = 250;
  const s = max === 0 ? 0 : d / max;
  const v = max;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const clampedS = Math.max(MIN_SAT, Math.min(MAX_SAT, s));
  const clampedV = Math.max(MIN_VAL, Math.min(MAX_VAL, v));
  const nx = (clampedS - MIN_SAT) / (MAX_SAT - MIN_SAT);
  const ny = (MAX_VAL - clampedV) / (MAX_VAL - MIN_VAL);
  return { h, nx, ny };
}

function renderWheelCanvas() {
  ctx.save();
  ctx.scale(2, 2);
  ctx.clearRect(0, 0, size, size);

  for (let angle = 0; angle < 360; angle += 0.5) {
    const startRad = ((angle - 0.6) * Math.PI) / 180;
    const endRad = ((angle + 0.6) * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(cx, cy, (outerR + innerR) / 2, startRad, endRad);
    ctx.lineWidth = outerR - innerR;
    ctx.strokeStyle = `hsl(${angle}, 85%, 86%)`;
    ctx.stroke();
  }

  const steps = 36;
  const cellW = sqSize / steps;
  const cellH = sqSize / steps;
  for (let iy = 0; iy < steps; iy++) {
    const ty = iy / (steps - 1);
    for (let ix = 0; ix < steps; ix++) {
      const tx = ix / (steps - 1);
      ctx.fillStyle = getSoftColorHex(hue, tx, ty);
      ctx.fillRect(sqX + ix * cellW, sqY + iy * cellH, cellW + 0.6, cellH + 0.6);
    }
  }

  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1;
  ctx.strokeRect(sqX, sqY, sqSize, sqSize);

  ctx.restore();

  const midR = (outerR + innerR) / 2;
  const rad = (hue * Math.PI) / 180;
  hueKnob.style.left = `${cx + midR * Math.cos(rad)}px`;
  hueKnob.style.top = `${cy + midR * Math.sin(rad)}px`;
  hueKnob.style.background = `hsl(${hue}, 85%, 84%)`;

  const kx = sqX + normX * sqSize;
  const ky = sqY + normY * sqSize;
  svKnob.style.left = `${kx}px`;
  svKnob.style.top = `${ky}px`;

  const currentSoftHex = getSoftColorHex(hue, normX, normY);
  svKnob.style.background = currentSoftHex;
  selectedColorPill.style.background = currentSoftHex;
  hexCodeInput.value = currentSoftHex;
  applyPickerBtn.style.background = pickerTarget === "theme" ? currentSoftHex : "";
  applyPickerBtn.style.color = pickerTarget === "theme" ? "#1e293b" : "";
}

function updateFromPointer(clientX, clientY, mode) {
  const rect = wheelStage.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;

  if (mode === "hue") {
    let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    hue = deg;
  } else if (mode === "sv") {
    const clampedX = Math.max(sqX, Math.min(sqX + sqSize, x));
    const clampedY = Math.max(sqY, Math.min(sqY + sqSize, y));
    normX = (clampedX - sqX) / sqSize;
    normY = (clampedY - sqY) / sqSize;
  }
  renderWheelCanvas();
}

wheelStage.addEventListener("pointerdown", (e) => {
  const rect = wheelStage.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const dist = Math.hypot(x - cx, y - cy);

  if (dist >= innerR - 6 && dist <= outerR + 8) {
    dragMode = "hue";
  } else if (x >= sqX - 6 && x <= sqX + sqSize + 6 && y >= sqY - 6 && y <= sqY + sqSize + 6) {
    dragMode = "sv";
  }

  if (dragMode) {
    wheelStage.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY, dragMode);
  }
});

wheelStage.addEventListener("pointermove", (e) => {
  if (!dragMode) return;
  updateFromPointer(e.clientX, e.clientY, dragMode);
});

wheelStage.addEventListener("pointerup", () => {
  dragMode = null;
});

openCustomPickerBtn.addEventListener("click", (e) => {
  if (Date.now() < blockPickerOpenUntil) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  openPicker("avatar");
});

function openPicker(target) {
  pickerTarget = target;
  const forTheme = target === "theme";
  document.querySelector(".picker-badge").textContent = forTheme
    ? "Choose Theme Color"
    : "Soft Pastel Colors Only";
  applyPickerBtn.textContent = forTheme ? "Apply Theme" : "Add & Select";
  const saved = localStorage.getItem("directory_theme") || "";
  const start = forTheme && saved.startsWith("#") ? saved : selectedColor;
  const parsed = hexToSoftState(start) || { h: 250, nx: 0.65, ny: 0.1 };
  hue = parsed.h;
  normX = parsed.nx;
  normY = parsed.ny;
  renderWheelCanvas();
  pickerModal.classList.add("open");
}

cancelPickerBtn.addEventListener("click", () => {
  pickerModal.classList.remove("open");
});

pickerModal.addEventListener("click", (e) => {
  if (e.target === pickerModal) {
    pickerModal.classList.remove("open");
  }
});

applyPickerBtn.addEventListener("click", () => {
  if (pickerTarget === "theme") {
    applyTheme(hexCodeInput.value);
    showToast("Theme changed");
  } else {
    addCustomSwatchToBar(hexCodeInput.value);
  }
  pickerModal.classList.remove("open");
});


/* ==================== 13. NAYA USER ADD KARNA ==================== */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.getElementById("userForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("userName").value.trim();
  const email = document.getElementById("userEmail").value.trim();
  const status = userStatusInput.value;

  if (!name || !email) return;

  const halfFilled = [...customFieldsList.querySelectorAll(".custom-field-row")].some(
    (row) => !row.querySelector(".cf-label").value.trim() !== !row.querySelector(".cf-value").value.trim(),
  );
  if (halfFilled) {
    showToast("Fill both column name and value");
    return;
  }

  const customFields = [];
  customFieldsList.querySelectorAll(".custom-field-row").forEach((row) => {
    const fLabel = row.querySelector(".cf-label").value.trim();
    const fValue = row.querySelector(".cf-value").value.trim();
    if (fLabel && fValue) {
      customFields.push({ label: fLabel, value: fValue });
    }
  });

  users.unshift({
    id: Date.now(),
    name,
    email,
    status,
    color: selectedColor,
    photo: pendingPhoto,
    customFields,
  });

  saveAndRender();
  e.target.reset();
  setPhoto("");
  setFormStatus("login");
  customFieldsList.innerHTML = "";
  selectedColor = barSwatches[0];
  lastTappedHex = null;
  renderSwatchBar();
  mainSwatchesContainer.scrollLeft = 0;
  document.activeElement.blur();
});


/* ==================== 14. DELETE POPUP ==================== */
const delModal = document.getElementById("delModal");
let pendingDeleteId = null;

function deleteUser(id) {
  const user = users.find((u) => u.id === id);
  if (!user) return;
  pendingDeleteId = id;
  const avatar = document.getElementById("delAvatar");
  avatar.textContent = user.photo ? "" : getInitials(user.name);
  avatar.style.background = user.photo ? `url("${user.photo}") center / cover` : user.color;
  avatar.style.boxShadow = `0 0 0 3px ${user.color}`; // bahar wali ring: user ka chuna color
  document.getElementById("delTitle").textContent = `Delete ${user.name}?`;
  document.getElementById("delEmail").textContent = user.email;
  delModal.classList.add("open");
}

function closeDeleteModal() {
  pendingDeleteId = null;
  delModal.classList.remove("open");
}

document.getElementById("delKeep").addEventListener("click", closeDeleteModal);
delModal.addEventListener("click", (e) => {
  if (e.target === delModal) closeDeleteModal();
});
document.getElementById("delYes").addEventListener("click", () => {
  if (pendingDeleteId === null) return;
  users = users.filter((u) => u.id !== pendingDeleteId);
  closeDeleteModal();
  saveAndRender();
  showToast("User deleted");
});


/* ==================== 15. LOGIN/LOGOUT BADALNA, SAVE, SEARCH ==================== */
function toggleUserStatus(id) {
  users = users.map((u) => (u.id === id ? { ...u, status: u.status === "login" ? "logout" : "login" } : u));
  saveAndRender();
}

document.getElementById("searchInput").addEventListener("input", renderUsers);

function saveAndRender() {
  try {
    localStorage.setItem("directory_users", JSON.stringify(users));
  } catch (err) {
    showToast("Storage full: not saved");
  }
  renderUsers();
}

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}


/* ==================== 16. TABLE DIKHANA ==================== */
function renderUsers() {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const containerEl = document.getElementById("tableContainer");

  const totalCount = users.length;
  const loginCount = users.filter((u) => u.status === "login").length;
  const logoutCount = users.filter((u) => u.status === "logout").length;

  document.getElementById("countAll").textContent = totalCount;
  document.getElementById("countLogin").textContent = loginCount;
  document.getElementById("countLogout").textContent = logoutCount;

  document.getElementById("navCountAll").textContent = totalCount;
  document.getElementById("navCountLogin").textContent = loginCount;
  document.getElementById("navCountLogout").textContent = logoutCount;

  const filtered = users.filter((u) => {
    const matchesFilter = currentFilter === "all" || u.status === currentFilter;
    const customText = (u.customFields || []).map((cf) => `${cf.label} ${cf.value}`.toLowerCase()).join(" ");
    const matchesSearch =
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      customText.includes(query);
    return matchesFilter && matchesSearch;
  });

  if (filtered.length === 0) {
    containerEl.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon">👥</div>
            <h3>${totalCount ? "No matching users" : "Your directory is empty"}</h3>
            <p>${totalCount ? "Try a different search or filter." : "Add a user using the form to see their avatar, email, custom details, and login status here."}</p>
          </div>
        `;
    return;
  }

  const dynamicColumns = [];
  const seenKeys = new Set();
  filtered.forEach((u) => {
    (u.customFields || []).forEach((cf) => {
      const key = cf.label.trim().toLowerCase();
      if (key && !seenKeys.has(key)) {
        seenKeys.add(key);
        dynamicColumns.push({ key, title: cf.label.trim() });
      }
    });
  });

  const dynamicHeadersHtml = dynamicColumns.map((col) => `<th>${escapeHtml(col.title)}</th>`).join("");

  const rowsHtml = filtered
    .map((u) => {
      const fieldMap = {};
      (u.customFields || []).forEach((cf) => {
        fieldMap[cf.label.trim().toLowerCase()] = cf.value;
      });

      const dynamicCellsHtml = dynamicColumns
        .map((col) => {
          const val = fieldMap[col.key];
          return val ? `<td>${escapeHtml(val)}</td>` : `<td class="muted-cell">—</td>`;
        })
        .join("");

      return `
            <tr>
              <td>
                <div class="user-info">
                  ${u.photo ? `<img class="avatar" src="${u.photo}" alt="" style="border-color:${u.color}" />` : `<div class="avatar" style="background:${u.color}; border-color:${u.color}; color:#1e293b;">${getInitials(u.name)}</div>`}
                  <span>${escapeHtml(u.name)}</span>
                </div>
              </td>
              <td>${escapeHtml(u.email)}</td>
              ${dynamicCellsHtml}
              <td>
                <span class="badge ${u.status}" onclick="toggleUserStatus(${u.id})" title="Click to toggle Login / Logout">
                  <span class="dot"></span>
                  ${u.status === "login" ? "Login" : "Logout"}
                </span>
              </td>
              <td>
                <button class="delete-btn" onclick="deleteUser(${u.id})" title="Delete">✕</button>
              </td>
            </tr>
          `;
    })
    .join("");

  containerEl.innerHTML = `
        <div class="table-scroll-wrap">
          <table class="directory-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                ${dynamicHeadersHtml}
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      `;
}

renderUsers();


/* ==================== 17. UPLOAD PICS ==================== */
var pendingPhoto = "";
const addPhotoBtn = document.getElementById("addPhotoBtn");
const photoInput = document.getElementById("photoInput");

function setPhoto(dataUrl) {
  pendingPhoto = dataUrl;
  addPhotoBtn.innerHTML = dataUrl
    ? `<img class="photo-thumb" src="${dataUrl}" alt="" /> Remove ✕`
    : "Upload Pics";
}

addPhotoBtn.addEventListener("click", (e) => {
  if (pendingPhoto) {
    e.preventDefault();
    setPhoto("");
    return;
  }
  photoInput.value = "";
});

setPhoto("");

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const side = Math.min(img.width, img.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 128, 128);
    ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
    setPhoto(canvas.toDataURL("image/jpeg", 0.8));
    URL.revokeObjectURL(url);
  };
  img.onerror = () => showToast("Could not read this picture");
  img.src = url;
});
