import { t, getLanguage } from "./localization.js";
import { renderGenericSessionOutput, canRenderGeneric } from "./session_renderer.js";
import { openLightbox } from "./lightbox.js";
import { createCodeEditor } from "./code_editor.js";

const fallbackLessons = [
  {
    id: "session-04", number: "04", learningLabel: "L1", file: "sec4.py", titleKey: "session04", descKey: "session04Desc",
    sourcePresent: true, sourceHeader: "Session: 04 - Digital Images with OpenCV & Matplotlib"
  },
  {
    id: "session-05", number: "05", learningLabel: "L2", file: "sec5.py", titleKey: "session05", descKey: "session05Desc",
    sourcePresent: true, sourceHeader: "Session: 05 - Image Histogram with Python & OpenCV"
  },
  {
    id: "session-06", number: "06", learningLabel: "L3", file: "sec6.py", titleKey: "session06", descKey: "session06Desc",
    sourcePresent: true, sourceHeader: "Session: 06 - Color Models: CMY & CMYK with Python & OpenCV"
  },
  {
    id: "session-07", number: "07", learningLabel: "L4", file: "sec7.py", titleKey: "session07", descKey: "session07Desc",
    sourcePresent: true, sourceHeader: "Session: 07 - Image Quantization with Python, NumPy & OpenCV"
  }
];

export let lessons = [...fallbackLessons];

export async function refreshLessons() {
  const response = await fetch("/api/lessons", { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!response.ok) throw new Error("Lesson catalogue API is unavailable.");
  const remote = await response.json();
  const mapped = remote.map((item) => ({
    id: item.id, number: String(item.session_number ?? "?" ).padStart(2, "0"),
    file: item.source_filename, title: item.title, description: item.description || "",
    titleKey: null, descKey: null, sourcePresent: true, status: item.status,
    learningLabel: item.learning_label
  }));
  lessons = [...mapped];
  return lessons;
}

function lessonTitle(lesson) {
  return lesson.titleKey ? t(lesson.titleKey) : escapeHTML(lesson.title || `Session ${lesson.number}`);
}

function lessonDescription(lesson) {
  return lesson.descKey ? t(lesson.descKey) : escapeHTML(lesson.description || "");
}

function icon(name) {
  const paths = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    code: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4m-2-11-4 14"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    zoom: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    grayscale: '<path d="M12 3a9 9 0 1 0 0 18V3Z"/><circle cx="12" cy="12" r="9"/>',
    threshold: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/>',
    resize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>',
    rotate: '<path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 1-2-5l3 5"/>',
    chart: '<path d="M4 19V5m0 14h17"/><path d="M8 16v-5m5 5V7m5 9v-8"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a1.8 1.8 0 0 0 1.3-3.1 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3c0-4.9-4-8.8-9-8.8Z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="7.5" r=".8"/><circle cx="15" cy="8" r=".8"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.info}</svg>`;
}

function operationIcon(operation) {
  if (operation.icon) return operation.icon;
  const id = operation.id.toLowerCase();
  if (id.includes("histogram") || id.includes("bins") || id.includes("total") || id.includes("masked") || id.includes("top_half") || ["matplotlib_gray", "manual_gray", "opencv_gray", "opencv_color"].includes(id)) return "chart";
  if (id.includes("gray")) return "grayscale";
  if (id.includes("threshold")) return "threshold";
  if (id.includes("resize")) return "resize";
  if (id.includes("rotate")) return "rotate";
  if (id.includes("cmy") || id.includes("rgb") || id.includes("color")) return "palette";
  return "layers";
}

function mixColor(from, to, ratio) {
  const parse = (hex) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const fromRGB = parse(from);
  const toRGB = parse(to);
  const weight = Math.min(1, Math.max(0, ratio));
  const channel = (index) => Math.round(fromRGB[index] + (toRGB[index] - fromRGB[index]) * weight);
  return `rgb(${channel(0)}, ${channel(1)}, ${channel(2)})`;
}

function pixelGrid(x, y, cols, rows, cell, gap, pattern) {
  let markup = "";
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      markup += `<rect x="${(x + col * (cell + gap)).toFixed(1)}" y="${(y + row * (cell + gap)).toFixed(1)}" width="${cell}" height="${cell}" rx="${Math.max(1.4, cell * 0.24).toFixed(1)}" fill="${pattern(col, row)}"/>`;
    }
  }
  return markup;
}

function quantizedDisc(col, row, cols, rows) {
  const dx = (col + 0.5) / cols - 0.5;
  const dy = (row + 0.5) / rows - 0.5;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.22) return "#f4b942";
  if (distance < 0.34) return "rgba(244,185,66,.78)";
  if (distance < 0.45) return "rgba(234,106,133,.72)";
  if (distance < 0.56) return "rgba(98,169,212,.52)";
  return "rgba(255,255,255,.08)";
}

function svgFrame(label, body) {
  return `<svg viewBox="0 0 420 330" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="heroCard" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#202d41"/><stop offset="1" stop-color="#151f2e"/></linearGradient></defs>
    <rect x="0.5" y="0.5" width="419" height="329" rx="24" fill="url(#heroCard)" stroke="rgba(255,255,255,.08)"/>
    ${body}
  </svg>`;
}

function heroArt() {
  const heights = [16, 26, 40, 58, 76, 66, 48, 34, 22, 14];
  const bars = heights.map((height, index) => {
    const fill = index > 6 ? "rgba(98,169,212,.6)" : index > 4 ? "rgba(234,106,133,.65)" : "rgba(244,185,66,.88)";
    return `<rect x="${214 + index * 18}" y="${(178 - height).toFixed(1)}" width="12" height="${height}" rx="3" fill="${fill}"/>`;
  }).join("");
  const steps = [300, 300, 277, 277, 254, 254, 231, 231];
  const stepPath = steps.map((y, index) => `${index === 0 ? "M" : "L"}${12 + index * 56} ${y}`).join(" ");
  const stepDots = steps
    .map((y, index) => (index % 2 === 0 ? `<circle cx="${12 + index * 56}" cy="${y}" r="3.2" fill="#f4b942"/>` : ""))
    .join("");
  return svgFrame(
    "Pixel matrix, intensity histogram and quantisation levels",
    `<g direction="ltr" style="direction:ltr">
      ${pixelGrid(14, 16, 7, 7, 20, 4, (col, row) => quantizedDisc(col, row, 7, 7))}
      <text x="14" y="200" fill="#8795a8" font-family="Inter, sans-serif" font-size="8" font-weight="700" letter-spacing="1.4">PIXEL MATRIX</text>
      ${bars}
      <text x="214" y="200" fill="#8795a8" font-family="Inter, sans-serif" font-size="8" font-weight="700" letter-spacing="1.4">HISTOGRAM</text>
      <line x1="14" y1="216" x2="406" y2="216" stroke="rgba(255,255,255,.07)"/>
      <path d="${stepPath}" fill="none" stroke="#f4b942" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>
      ${stepDots}
      <text x="14" y="318" fill="#8795a8" font-family="Inter, sans-serif" font-size="8" font-weight="700" letter-spacing="1.4">QUANTIZATION · 4 LEVELS</text>
    </g>`
  );
}

const sessionVisuals = {
  "04": () => `<svg viewBox="0 0 300 120" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g direction="ltr" style="direction:ltr">
      ${pixelGrid(18, 24, 6, 6, 11, 3, (col, row) => quantizedDisc(col, row, 6, 6))}
      <path d="M112 57h30m-8-7 8 7-8 7" fill="none" stroke="rgba(135,149,168,.75)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      ${pixelGrid(166, 18, 12, 12, 5, 2, (col, row) => quantizedDisc(col, row, 12, 12))}
      <text x="18" y="112" fill="#8795a8" font-family="Inter, sans-serif" font-size="8" font-weight="700" letter-spacing="1.2">6 × 6</text>
      <text x="166" y="112" fill="#8795a8" font-family="Inter, sans-serif" font-size="8" font-weight="700" letter-spacing="1.2">12 × 12</text>
    </g>
  </svg>`,
  "05": () => {
    const heights = [18, 30, 44, 62, 78, 70, 52, 36, 24, 14];
    const bars = heights
      .map((height, index) => `<rect x="${20 + index * 27}" y="${(84 - height).toFixed(1)}" width="16" height="${height}" rx="3" fill="${mixColor("#62a9d4", "#f4b942", index / 9)}"/>`)
      .join("");
    const ramp = Array.from({ length: 20 }, (_, index) => `<rect x="${(20 + index * 13).toFixed(1)}" y="95" width="13" height="13" fill="${mixColor("#0f1724", "#f3f4f6", index / 19)}"/>`).join("");
    return `<svg viewBox="0 0 300 120" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${bars}${ramp}</svg>`;
  },
  "06": () => `<svg viewBox="0 0 300 120" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g direction="ltr" style="direction:ltr">
      <g style="mix-blend-mode:screen">
        <rect x="32" y="22" width="58" height="58" rx="12" fill="#62a9d4" opacity=".85"/>
        <rect x="72" y="22" width="58" height="58" rx="12" fill="#ea6a85" opacity=".85"/>
        <rect x="112" y="22" width="58" height="58" rx="12" fill="#f4b942" opacity=".85"/>
      </g>
      <text x="53" y="98" fill="#8795a8" font-family="Inter, sans-serif" font-size="9" font-weight="800" letter-spacing="1.2">C</text>
      <text x="93" y="98" fill="#8795a8" font-family="Inter, sans-serif" font-size="9" font-weight="800" letter-spacing="1.2">M</text>
      <text x="133" y="98" fill="#8795a8" font-family="Inter, sans-serif" font-size="9" font-weight="800" letter-spacing="1.2">Y</text>
      <path d="M192 51h22m-7-6 7 6-7 6" fill="none" stroke="rgba(135,149,168,.7)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="230" y="22" width="52" height="52" rx="11" fill="#0d1421" stroke="rgba(255,255,255,.16)"/>
      <text x="248" y="98" fill="#8795a8" font-family="Inter, sans-serif" font-size="9" font-weight="800" letter-spacing="1.2">K</text>
    </g>
  </svg>`,
  "07": () => {
    const smooth = Array.from({ length: 40 }, (_, index) => `<rect x="${(20 + index * 6.5).toFixed(1)}" y="18" width="6.5" height="34" fill="${mixColor("#1b2535", "#f4b942", index / 39)}"/>`).join("");
    const levels = [0, 1, 2, 3]
      .map((level) => `<rect x="${20 + level * 65}" y="66" width="65" height="34" fill="${mixColor("#1b2535", "#f4b942", level / 3)}"/>`)
      .join("");
    return `<svg viewBox="0 0 300 120" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${smooth}${levels}</svg>`;
  },
  default: () => `<svg viewBox="0 0 300 120" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <g fill="none" stroke="rgba(244,185,66,.5)" stroke-width="1.6"><path d="m150 30 56 30-56 30-56-30Z"/><path d="m94 78 56 30 56-30"/></g>
  </svg>`
};

function sessionVisual(lesson) {
  const key = String(lesson.number).padStart(2, "0");
  const build = sessionVisuals[key] || sessionVisuals.default;
  return build();
}

function lessonCard(lesson, compact = false) {
  const title = lessonTitle(lesson);
  const description = lessonDescription(lesson);
  return `<a class="lesson-card${compact ? " lesson-card-compact" : ""}" href="#/lesson/${encodeURIComponent(lesson.id)}" aria-label="${t("openLesson")}: ${title}">
    <div class="lesson-visual">${sessionVisual(lesson)}</div>
    <div class="lesson-card-body">
      <div class="lesson-card-top"><span class="lesson-meta">Session ${lesson.number}</span><span class="lesson-state"><i class="status-dot status-dot-warn"></i>${t("sourceFileFound")}</span></div>
      <h3>${title}</h3>
      <p>${description}</p>
      <div class="lesson-card-bottom"><span class="lesson-meta">${escapeHTML(lesson.file || "")}</span><span class="circle-arrow">${icon("arrow")}</span></div>
    </div>
  </a>`;
}

export function renderHome() {
  const mainLessons = lessons.filter((lesson) => lesson.sourcePresent);
  const startHref = mainLessons.length ? `#/lesson/${encodeURIComponent(mainLessons[0].id)}` : "#/lessons";
  const facts = [
    { icon: "layers", label: t("heroFactSessions") },
    { icon: "code", label: t("heroFactSource") },
    { icon: "chart", label: t("heroFactStack") }
  ];
  const flow = [
    { title: t("stepUpload"), description: t("stepUploadDesc"), icon: "upload" },
    { title: t("stepChooseOperation"), description: t("stepChooseOperationDesc"), icon: "layers" },
    { title: t("stepUnderstand"), description: t("stepUnderstandDesc"), icon: "code" },
    { title: t("stepExperiment"), description: t("stepExperimentDesc"), icon: "chart" }
  ];
  return `<section class="home-hero">
    <div class="home-hero-copy">
      <span class="hero-kicker"><span></span>${t("heroKicker")}</span>
      <h1>${t("heroTitleA")}<br><em>${t("heroTitleB")}</em></h1>
      <p>${t("heroDescription")}</p>
      <div class="hero-actions">
        <a class="button button-primary" href="${startHref}">${t("heroPrimary")} ${icon("play")}</a>
        <a class="button button-quiet" href="#/lessons">${t("heroSecondary")}</a>
      </div>
      <div class="hero-facts">${facts.map((fact) => `<span>${icon(fact.icon)}${fact.label}</span>`).join("")}</div>
    </div>
    <div class="home-hero-art">${heroArt()}</div>
  </section>

  <section class="section-block">
    <div class="section-head"><div><h2>${t("lessonsTitle")}</h2><p>${t("lessonsSubtitle")}</p></div><a class="text-link" href="#/lessons">${t("viewAllLessons")} ${icon("arrow")}</a></div>
    <div class="lesson-grid lesson-home-grid">${mainLessons.map((lesson) => lessonCard(lesson, true)).join("")}</div>
  </section>

  <section class="flow-section">
    <div class="section-head"><div><h2>${t("howItWorksTitle")}</h2><p>${t("howItWorksSubtitle")}</p></div></div>
    <ol class="flow-track">${flow
      .map((step, index) => `<li class="flow-step"><span class="flow-icon">${icon(step.icon)}</span><strong>${step.title}</strong><p>${step.description}</p></li>`)
      .join("")}</ol>
  </section>`;
}

export function renderLessons() {
  return `<div class="page-heading"><div><span class="eyebrow">${t("lessonsEyebrow")}</span><h1>${t("lessonsHeading")}</h1><p>${t("lessonsIntro")}</p></div></div>
    <div class="notice" style="margin-bottom:18px">${icon("info")}<div>${t("sourceNote")}</div></div>
    <div class="lesson-grid lesson-library-grid">${lessons.map((lesson) => lessonCard(lesson)).join("")}</div>`;
}

export function renderLessonDetail(lessonId) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson || !lesson.sourcePresent) return null;
  const title = lessonTitle(lesson);
  const sessionNumber = String(lesson.number).padStart(2, "0");
  const hasProcessing = lesson.sourcePresent;
  const isAr = getLanguage() === "ar";

  const fileLabel = escapeHTML(lesson.file || `sec${Number(sessionNumber)}.py`);
  const labels = {
    addImage: isAr ? "أضف صورة" : "Add an image",
    addHint: isAr ? "JPG · PNG · WEBP فقط · حتى 5 صور" : "JPG · PNG · WEBP only · up to 5 images",
    image: isAr ? "الصورة" : "IMAGE",
    imagePlaceholder: isAr ? "ارفع صورة أولًا" : "Upload an image first",
    operations: isAr ? "العمليات" : "OPERATIONS",
    loading: isAr ? "جارٍ تحميل العمليات..." : "Loading operations…",
    original: isAr ? "الصورة الأصلية" : "Original",
    processed: isAr ? "الناتج" : "Output",
    source: isAr ? "المصدر" : "Source",
    awaiting: isAr ? "بانتظار التنفيذ" : "Awaiting run",
    uploadFirst: isAr ? "ارفع صورة لبدء العمل" : "Upload an image to start",
    runFirst: isAr ? "شغّل عملية لعرض الناتج" : "Run an operation to see the output",
    code: isAr ? "كود المحاضر" : "Instructor code",
    copy: isAr ? "نسخ" : "Copy",
    copyTitle: isAr ? "نسخ الكود" : "Copy code",
    zoomOriginal: isAr ? "تكبير الصورة الأصلية" : "Zoom original image",
    zoomProcessed: isAr ? "تكبير الناتج" : "Zoom processed image",
    zoom: isAr ? "تكبير" : "Zoom",
    expand: isAr ? "عرض كبير" : "Expand",
    expandOriginal: isAr ? "فتح الصورة الأصلية في عرض كبير" : "Open the original image in a large view",
    expandProcessed: isAr ? "فتح الناتج في عرض كبير" : "Open the output in a large view",
    fullscreen: isAr ? "ملء الشاشة" : "Fullscreen",
    exitFullscreen: isAr ? "إنهاء ملء الشاشة" : "Exit fullscreen",
    closeView: isAr ? "إغلاق" : "Close",
    resizePanels: isAr ? "تغيير عرض اللوحتين" : "Resize the two image panels",
    resizeRail: isAr ? "تغيير عرض عمود العمليات" : "Resize the operations column",
    resizeCode: isAr ? "تغيير عرض عمود الكود" : "Resize the editor column",
    collapseRail: isAr ? "طي عمود العمليات" : "Collapse the operations column",
    collapseCode: isAr ? "طي عمود الكود" : "Collapse the editor column",
    resetLayout: isAr ? "إعادة الضبط" : "Reset layout",
    back: isAr ? "كل الجلسات" : "All sessions",
    size: isAr ? "الأبعاد" : "Size",
    file: isAr ? "الملف" : "File",
    channels: isAr ? "القنوات" : "Channels",
    status: isAr
      ? "ارفع صورة، اختار عملية، وعدّل الكود أو شغّله كما هو."
      : "Upload an image, pick an operation, then run the code as it is or after your edit."
  };

  const workspaceMarkup = hasProcessing ? `
    <div class="lesson-shell">
      <header class="shell-bar">
        <div class="shell-bar-main">
          <span class="shell-index">${sessionNumber}</span>
          <h1>${title}</h1>
          <code class="shell-file">${fileLabel}</code>
        </div>
        <div class="shell-bar-actions">
          <button type="button" class="editor-tool-btn" id="layout-reset" title="${labels.resetLayout}" aria-label="${labels.resetLayout}">
            ${icon("reset")} <span>${labels.resetLayout}</span>
          </button>
          <a class="shell-back" href="#/lessons">${icon("arrow")}<span>${labels.back}</span></a>
        </div>
      </header>

      <div class="shell-grid">
        <aside class="shell-rail" id="lesson-processing" data-session-number="${sessionNumber}">
          <label class="shell-upload" id="upload-zone" for="lesson-image-input" tabindex="0">
            <input class="file-input-hidden" id="lesson-image-input" type="file" accept="image/png,image/jpeg,image/webp" multiple>
            ${icon("upload")}
            <span><strong>${labels.addImage}</strong><em>${labels.addHint}</em></span>
          </label>

          <div class="shell-field">
            <label class="mini-label" for="lesson-selected-image">${labels.image}</label>
            <select id="lesson-selected-image" class="select-field" disabled><option value="">${labels.imagePlaceholder}</option></select>
          </div>

          <div class="shell-ops">
            <span class="mini-label" id="lesson-operation-label">${labels.operations}</span>
            <div class="operation-card-groups" id="lesson-operation-cards" role="group" aria-labelledby="lesson-operation-label">
              <p class="operation-grid-message">${labels.loading}</p>
            </div>
          </div>
        </aside>

        <div class="grid-split" data-col-split="rail" role="separator" aria-orientation="vertical" tabindex="0" aria-label="${labels.resizeRail}">
          <span class="grid-split-grip" aria-hidden="true"></span>
          <button type="button" class="grid-split-toggle" data-collapse="rail" aria-label="${labels.collapseRail}" aria-expanded="true">${icon("chevron")}</button>
        </div>

        <section class="shell-stage" aria-label="${labels.original} / ${labels.processed}">
          <div class="image-thumb-strip" id="image-thumb-strip"></div>

          <article class="image-box" id="original-image-box">
            <div class="image-box-header">
              <span>${labels.original}</span>
              <span class="lesson-state"><i class="status-dot"></i><span id="original-state-text">${labels.source}</span></span>
            </div>
            <div class="image-box-view image-zoom-container">
              <div id="original-image-view" class="image-box-placeholder">
                ${icon("image")}
                <span>${labels.uploadFirst}</span>
              </div>
              <div class="image-actions">
                <button type="button" class="image-zoom-btn" id="zoom-original-btn" style="display:none;" aria-label="${labels.zoomOriginal}">
                  ${icon("zoom")} <span>${labels.zoom}</span>
                </button>
                <button type="button" class="image-expand-btn" id="expand-original-btn" style="display:none;" aria-label="${labels.expandOriginal}">
                  ${icon("expand")} <span>${labels.expand}</span>
                </button>
              </div>
            </div>
            <div class="image-box-footer">
              <span>${labels.size}: <code id="original-dims">—</code></span>
              <span>${labels.file}: <code id="original-size">—</code></span>
            </div>
          </article>

          <div class="stage-split" id="stage-split" role="separator" aria-orientation="vertical" tabindex="0" aria-label="${labels.resizePanels}"><span></span></div>

          <article class="image-box" id="processed-image-box">
            <div class="image-box-header">
              <span>${labels.processed}</span>
              <span class="lesson-state"><i class="status-dot status-dot-warn"></i><span id="processed-state-text">${labels.awaiting}</span></span>
            </div>
            <div class="image-box-view image-zoom-container">
              <div id="processed-image-view" class="image-box-placeholder">
                ${icon("code")}
                <span>${labels.runFirst}</span>
              </div>
              <div class="image-actions">
                <button type="button" class="image-zoom-btn" id="zoom-processed-btn" style="display:none;" aria-label="${labels.zoomProcessed}">
                  ${icon("zoom")} <span>${labels.zoom}</span>
                </button>
                <button type="button" class="image-expand-btn" id="expand-processed-btn" style="display:none;" aria-label="${labels.expandProcessed}">
                  ${icon("expand")} <span>${labels.expand}</span>
                </button>
              </div>
            </div>
            <div class="image-box-footer">
              <span>${labels.processed}: <code id="processed-dims">—</code></span>
              <span>${labels.channels}: <code id="processed-channels">—</code></span>
              <span id="processed-scale-note" hidden></span>
            </div>
          </article>
        </section>

        <div class="grid-split" data-col-split="code" role="separator" aria-orientation="vertical" tabindex="0" aria-label="${labels.resizeCode}">
          <span class="grid-split-grip" aria-hidden="true"></span>
          <button type="button" class="grid-split-toggle" data-collapse="code" aria-label="${labels.collapseCode}" aria-expanded="true">${icon("chevron")}</button>
        </div>

        <section class="shell-code" aria-labelledby="panel-code-heading">
          <div class="shell-code-head">
            <h2 id="panel-code-heading">${icon("code")}<span>${labels.code}</span></h2>
            <div class="shell-code-actions">
              <span class="editor-lang-tag">Python 3.12 · OpenCV</span>
              <button type="button" class="editor-tool-btn" id="btn-copy-code" title="${labels.copyTitle}">
                ${icon("copy")} <span id="copy-btn-text">${labels.copy}</span>
              </button>
            </div>
          </div>
          <div class="shell-editor"><div id="vs-editor-mount" class="vs-editor-host"></div></div>
          <div class="shell-status">
            <p id="lesson-status" role="status" aria-live="polite">${labels.status}</p>
            <div class="editor-error-alert" id="editor-error-alert" role="alert"></div>
          </div>
        </section>
      </div>

      <div class="panel-expand" id="panel-expand" role="dialog" aria-modal="true" aria-labelledby="panel-expand-title" hidden>
        <div class="panel-expand-head">
          <span class="panel-expand-title" id="panel-expand-title"></span>
          <div class="panel-expand-actions">
            <button type="button" class="editor-tool-btn" id="panel-expand-fullscreen" aria-label="${labels.fullscreen}">
              ${icon("fullscreen")} <span data-fs-label>${labels.fullscreen}</span>
            </button>
            <button type="button" class="editor-tool-btn" id="panel-expand-close" aria-label="${labels.closeView}">
              ${icon("close")} <span>${labels.closeView}</span>
            </button>
          </div>
        </div>
        <div class="panel-expand-view"><img id="panel-expand-img" alt=""></div>
      </div>

      <div class="shell-aux" hidden aria-hidden="true">
        <div id="image-preview-area"></div>
        <div id="lesson-processing-output"></div>
        <strong id="lesson-code-source"></strong>
        <p id="lesson-code-explanation"></p>
        <ol class="operation-explanation-steps" id="lesson-explanation-steps"></ol>
        <details class="operation-source-details" id="lesson-source-details"><summary id="lesson-source-summary"></summary><pre><code id="lesson-source-code"></code></pre></details>
        <div id="lesson-operation-guidance"></div>
      </div>
    </div>` : `
    <div class="operation-empty">
      <div>
        <span class="empty-symbol">${icon("code")}</span>
        <strong>${t("operationsPending")}</strong>
        <p>${isAr ? "لم يتم ربط عمليات هذا السكشن بعد." : "This session's operations are not integrated yet."}</p>
      </div>
    </div>`;

  return workspaceMarkup;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const lessonWorkspaceStates = new Map();

function getLessonWorkspaceState(sessionNumber) {
  if (!lessonWorkspaceStates.has(sessionNumber)) {
    lessonWorkspaceStates.set(sessionNumber, {
      selected: [], selectedImageId: null, operations: [], operationsReady: false,
      selectedOperationId: null, lastPayload: null, lastImageId: null, lastOperationId: null, loading: false,
      operationsPromise: null
    });
  }
  return lessonWorkspaceStates.get(sessionNumber);
}

export function bindLessonUploader(root, notify) {
  const input = root.querySelector("#lesson-image-input");
  const zone = root.querySelector("#upload-zone");
  const previewArea = root.querySelector("#image-preview-area");
  if (!input || !zone) return () => {};

  const workspace = root.querySelector("#lesson-processing");
  const sessionNumber = workspace?.dataset.sessionNumber || null;
  const canProcess = !!sessionNumber;
  const apiSession = canProcess ? String(Number(sessionNumber)).padStart(2, "0") : null;
  const imageSelect = root.querySelector("#lesson-selected-image");
  let editor = null;
  const operationCards = root.querySelector("#lesson-operation-cards");
  const status = root.querySelector("#lesson-status");
  const output = root.querySelector("#lesson-processing-output");
  const codeElement = root.querySelector("#lesson-source-code");
  const sourceDetails = root.querySelector("#lesson-source-details");
  const sourceSummary = root.querySelector("#lesson-source-summary");
  const codeSource = root.querySelector("#lesson-code-source");
  const codeExplanation = root.querySelector("#lesson-code-explanation");
  const explanationSteps = root.querySelector("#lesson-explanation-steps");
  const guidance = root.querySelector("#lesson-operation-guidance");

  // Three-Panel UI elements
  const thumbStrip = root.querySelector("#image-thumb-strip");
  const origView = root.querySelector("#original-image-view");
  const procView = root.querySelector("#processed-image-view");
  const zoomOrigBtn = root.querySelector("#zoom-original-btn");
  const zoomProcBtn = root.querySelector("#zoom-processed-btn");

  const expandOrigBtn = root.querySelector("#expand-original-btn");
  const expandProcBtn = root.querySelector("#expand-processed-btn");
  const expandOverlay = root.querySelector("#panel-expand");
  const expandImage = root.querySelector("#panel-expand-img");
  const expandTitle = root.querySelector("#panel-expand-title");
  const expandFullBtn = root.querySelector("#panel-expand-fullscreen");
  const expandCloseBtn = root.querySelector("#panel-expand-close");
  const expandFsLabel = expandFullBtn ? expandFullBtn.querySelector("[data-fs-label]") : null;
  const stageEl = root.querySelector(".shell-stage");
  const stageSplit = root.querySelector("#stage-split");
  const gridEl = root.querySelector(".shell-grid");
  const railEl = root.querySelector(".shell-rail");
  const codeEl = root.querySelector(".shell-code");
  const layoutResetBtn = root.querySelector("#layout-reset");
  let expandReturnFocus = null;

  const isRTL = () => (document.documentElement.getAttribute("dir") || "").toLowerCase() === "rtl";

  const closeExpand = () => {
    if (!expandOverlay || expandOverlay.hidden) return;
    if (document.fullscreenElement === expandOverlay && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    expandOverlay.hidden = true;
    const back = expandReturnFocus;
    expandReturnFocus = null;
    if (back && typeof back.focus === "function") back.focus();
  };

  const openExpand = (source, title, trigger) => {
    if (!expandOverlay || !expandImage || !source) return;
    expandImage.src = source;
    expandImage.alt = title || "";
    if (expandTitle) expandTitle.textContent = title || "";
    expandOverlay.hidden = false;
    expandReturnFocus = trigger || null;
    if (expandCloseBtn) expandCloseBtn.focus();
  };

  if (expandCloseBtn) expandCloseBtn.addEventListener("click", closeExpand);
  if (expandOverlay) {
    expandOverlay.addEventListener("click", (event) => {
      if (event.target === expandOverlay) closeExpand();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && expandOverlay && !expandOverlay.hidden) closeExpand();
  });
  if (expandFullBtn && expandOverlay) {
    expandFullBtn.addEventListener("click", () => {
      if (document.fullscreenElement === expandOverlay) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        return;
      }
      if (typeof expandOverlay.requestFullscreen === "function") {
        expandOverlay.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const active = document.fullscreenElement === expandOverlay;
      if (expandFsLabel) expandFsLabel.textContent = active ? labels.exitFullscreen : labels.fullscreen;
    });
  }

  // ---- Layout: resizable columns, resizable image panels, remembered ----
  const LAYOUT_KEY = "mm-lab-layout";
  const LAYOUT_DEFAULTS = { rail: 0, code: 0, stage: 50, railCollapsed: false, codeCollapsed: false };
  const layout = Object.assign({}, LAYOUT_DEFAULTS);
  try { Object.assign(layout, JSON.parse(localStorage.getItem(LAYOUT_KEY) || "{}")); } catch (error) { /* start from the defaults */ }
  const saveLayout = () => {
    try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)); } catch (error) { /* storage may be unavailable */ }
  };

  const gridWidth = () => (gridEl && gridEl.clientWidth) || window.innerWidth || 1280;
  const clampRail = (value) => Math.round(Math.min(Math.max(value, 170), Math.min(560, gridWidth() * 0.46)));
  const clampCode = (value) => Math.round(Math.min(Math.max(value, 300), Math.max(340, gridWidth() * 0.62)));

  const syncCollapseButtons = () => {
    root.querySelectorAll("[data-collapse]").forEach((button) => {
      const collapsed = button.dataset.collapse === "rail" ? layout.railCollapsed : layout.codeCollapsed;
      button.setAttribute("aria-expanded", collapsed ? "false" : "true");
      button.classList.toggle("is-collapsed", Boolean(collapsed));
    });
  };

  const applyLayout = () => {
    if (!gridEl || !railEl || !codeEl) return;
    if (window.innerWidth <= 1240) {
      gridEl.style.gridTemplateColumns = "";
      railEl.classList.remove("is-collapsed");
      codeEl.classList.remove("is-collapsed");
      syncCollapseButtons();
      return;
    }
    if (!layout.rail) layout.rail = Math.round(railEl.getBoundingClientRect().width) || 290;
    if (!layout.code) layout.code = Math.round(codeEl.getBoundingClientRect().width) || 520;
    layout.rail = clampRail(layout.rail);
    layout.code = clampCode(layout.code);
    const railWidth = layout.railCollapsed ? 0 : layout.rail;
    const codeWidth = layout.codeCollapsed ? 0 : layout.code;
    gridEl.style.gridTemplateColumns = `${railWidth}px 10px minmax(0, 1fr) 10px ${codeWidth}px`;
    railEl.classList.toggle("is-collapsed", Boolean(layout.railCollapsed));
    codeEl.classList.toggle("is-collapsed", Boolean(layout.codeCollapsed));
    syncCollapseButtons();
  };

  root.querySelectorAll("[data-col-split]").forEach((handle) => {
    const which = handle.dataset.colSplit;
    let drag = null;
    const widthOf = () => (which === "rail" ? railEl : codeEl).getBoundingClientRect().width;
    handle.addEventListener("pointerdown", (event) => {
      if (event.target.closest("[data-collapse]")) return;
      drag = { x: event.clientX, width: widthOf() };
      handle.classList.add("is-dragging");
      handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    handle.addEventListener("pointermove", (event) => {
      if (!drag) return;
      const delta = (event.clientX - drag.x) * (isRTL() ? -1 : 1);
      if (which === "rail") layout.rail = clampRail(drag.width + delta);
      else layout.code = clampCode(drag.width - delta);
      applyLayout();
    });
    const endDrag = (event) => {
      if (!drag) return;
      drag = null;
      handle.classList.remove("is-dragging");
      if (handle.hasPointerCapture?.(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      saveLayout();
    };
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
    handle.addEventListener("keydown", (event) => {
      const step = event.key === "ArrowLeft" ? -24 : event.key === "ArrowRight" ? 24 : 0;
      if (!step) return;
      event.preventDefault();
      const delta = isRTL() ? -step : step;
      if (which === "rail") layout.rail = clampRail(widthOf() + delta);
      else layout.code = clampCode(widthOf() - delta);
      applyLayout();
      saveLayout();
    });
  });

  root.querySelectorAll("[data-collapse]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => event.stopPropagation());
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (button.dataset.collapse === "rail") layout.railCollapsed = !layout.railCollapsed;
      else layout.codeCollapsed = !layout.codeCollapsed;
      applyLayout();
      saveLayout();
    });
  });

  if (layoutResetBtn) {
    layoutResetBtn.addEventListener("click", () => {
      Object.assign(layout, LAYOUT_DEFAULTS);
      if (gridEl) gridEl.style.gridTemplateColumns = "";
      if (stageEl) { stageEl.style.gridTemplateColumns = ""; stageEl.style.gridTemplateRows = ""; }
      if (gridEl) applyLayout();
      applyStageSplit(LAYOUT_DEFAULTS.stage);
      if (railEl) railEl.classList.remove("is-collapsed");
      if (codeEl) codeEl.classList.remove("is-collapsed");
      try { localStorage.removeItem(LAYOUT_KEY); } catch (error) { /* ignore */ }
      syncCollapseButtons();
    });
  }

  // ---- Original and Output share the stage height ----
  const clampStage = (value) => Math.min(Math.max(value, 20), 80);
  const applyStageSplit = (value) => {
    if (!stageEl) return;
    const pct = clampStage(value);
    layout.stage = pct;
    stageEl.style.gridTemplateRows = `auto minmax(0, ${pct}fr) 10px minmax(0, ${100 - pct}fr)`;
  };
  if (stageSplit && stageEl) {
    applyStageSplit(layout.stage || 50);
    let drag = null;
    stageSplit.addEventListener("pointerdown", (event) => {
      drag = { y: event.clientY, stage: layout.stage || 50 };
      stageSplit.classList.add("is-dragging");
      stageSplit.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    stageSplit.addEventListener("pointermove", (event) => {
      if (!drag) return;
      const height = stageEl.clientHeight || 1;
      applyStageSplit(drag.stage + ((event.clientY - drag.y) / height) * 100);
    });
    const endDrag = (event) => {
      if (!drag) return;
      drag = null;
      stageSplit.classList.remove("is-dragging");
      if (stageSplit.hasPointerCapture?.(event.pointerId)) stageSplit.releasePointerCapture(event.pointerId);
      saveLayout();
    };
    stageSplit.addEventListener("pointerup", endDrag);
    stageSplit.addEventListener("pointercancel", endDrag);
    stageSplit.addEventListener("keydown", (event) => {
      const step = event.key === "ArrowUp" ? -3 : event.key === "ArrowDown" ? 3 : 0;
      if (!step) return;
      event.preventDefault();
      applyStageSplit((layout.stage || 50) + step);
      saveLayout();
    });
  }

  let layoutResizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(layoutResizeTimer);
    layoutResizeTimer = setTimeout(() => { if (gridEl) applyLayout(); applyStageSplit(layout.stage || 50); }, 150);
  });

  applyLayout();
  const origDims = root.querySelector("#original-dims");
  const origSize = root.querySelector("#original-size");
  const procDims = root.querySelector("#processed-dims");
  const scaleNote = root.querySelector("#processed-scale-note");
  const procChannels = root.querySelector("#processed-channels");
  const procStateText = root.querySelector("#processed-state-text");
  const btnCopyCode = root.querySelector("#btn-copy-code");
  const copyBtnText = root.querySelector("#copy-btn-text");
  const errorAlert = root.querySelector("#editor-error-alert");

  const state = getLessonWorkspaceState(sessionNumber);
  const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);
  const allowedExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"]);
  let animationTimer = null;

  const operationLabel = (operation) => getLanguage() === "ar"
    ? (operation?.label_ar || operation?.label || "")
    : (operation?.label || "");

  const renderOperationCards = () => {
    if (!operationCards) return;
    if (!state.operationsReady) {
      operationCards.innerHTML = `<p class="operation-grid-message">${getLanguage() === "ar" ? "جارٍ تحميل العمليات..." : "Loading operations…"}</p>`;
      return;
    }
    operationCards.innerHTML = state.operations.length
      ? `<section class="operation-card-group"><h4>${t("sourceBackedOperations")}</h4><div class="operation-card-grid">${state.operations.map((operation) => {
        const selected = operation.id === state.selectedOperationId;
        return `<button type="button" class="operation-card${selected ? " is-selected" : ""}" data-operation-id="${escapeHTML(operation.id)}" aria-pressed="${selected}">
          <span class="operation-card-icon">${icon(operationIcon(operation))}</span>
          <span class="operation-card-copy"><strong>${escapeHTML(operationLabel(operation))}</strong><small>${escapeHTML(operation.academic_source || "")}</small></span>
          <span class="operation-card-check">${icon("check")}</span>
        </button>`;
      }).join("")}</div></section>`
      : "";
  };

  const updateRunState = () => {
    if (!editor) return;
    const hasImage = state.selected.length > 0;
    const canRun = state.operationsReady && hasImage && Boolean(state.selectedOperationId || editor.isDirty());
    editor.setEnabled(canRun && !state.loading);
  };

  const selectedItem = () => state.selected.find((item) => item.id === state.selectedImageId) || state.selected[0] || null;

  const draw = () => {
    const isAr = getLanguage() === "ar";
    if (state.selected.length === 0) {
      if (thumbStrip) thumbStrip.innerHTML = "";
      if (origView) {
        origView.innerHTML = `${icon("image")}<span>${isAr ? "ارفع صورة لبدء العمل" : "Upload an image to start"}</span>`;
      }
      if (zoomOrigBtn) zoomOrigBtn.style.display = "none";
      if (expandOrigBtn) expandOrigBtn.style.display = "none";
      if (origDims) origDims.textContent = "—";
      if (origSize) origSize.textContent = "—";
      if (imageSelect) {
        imageSelect.innerHTML = `<option value="">${isAr ? "ارفع صورة أولًا" : "Upload an image first"}</option>`;
        imageSelect.disabled = true;
      }
      if (previewArea) previewArea.innerHTML = `<p class="muted-copy" style="margin:15px 0 0">${t("noImages")}</p>`;
      updateRunState();
      return;
    }

    const cur = selectedItem();

    // Render thumbnail strip
    if (thumbStrip) {
      thumbStrip.innerHTML = state.selected.map((item) => `
        <div class="image-thumb-card ${item.id === state.selectedImageId ? "active" : ""}" data-thumb-id="${item.id}" title="${escapeHTML(item.file.name)}">
          <img src="${item.url}" alt="${escapeHTML(item.file.name)}">
          <button type="button" class="image-thumb-del" data-remove-image="${item.id}" aria-label="${isAr ? "حذف" : "Remove"}">${icon("close")}</button>
        </div>
      `).join("");
    }

    // Render original image view
    if (cur && origView) {
      origView.innerHTML = `<img src="${cur.url}" alt="${escapeHTML(cur.file.name)}" id="active-orig-img">`;
      if (expandOrigBtn) {
        expandOrigBtn.style.display = "inline-flex";
        expandOrigBtn.onclick = () => openExpand(cur.url, cur.file.name, expandOrigBtn);
      }
      if (zoomOrigBtn) {
        zoomOrigBtn.style.display = "inline-flex";
        zoomOrigBtn.onclick = () => openLightbox({
          src: cur.url,
          title: cur.file.name,
          alt: cur.file.name,
          info: `${cur.width} × ${cur.height} px · ${formatBytes(cur.file.size)}`
        });
      }
      if (origDims) origDims.textContent = `${cur.width} × ${cur.height} px`;
      if (origSize) origSize.textContent = formatBytes(cur.file.size);
    }

    // Sync select dropdown
    if (imageSelect) {
      imageSelect.innerHTML = state.selected.map((item) => `<option value="${item.id}">${escapeHTML(item.file.name)}</option>`).join("");
      if (!state.selected.some((item) => item.id === state.selectedImageId)) state.selectedImageId = state.selected[0].id;
      imageSelect.value = state.selectedImageId;
      imageSelect.disabled = false;
    }

    // Compatibility preview grid for tests
    if (previewArea) {
      previewArea.innerHTML = `<span class="mini-label" style="margin-top:16px">${t("selectedImages")} · ${state.selected.length}/5</span><div class="preview-grid">${state.selected.map((item) => `
        <article class="preview-item" data-preview-id="${item.id}">
          <div class="preview-image-wrap"><img src="${item.url}" alt="${escapeHTML(item.file.name)}"><button class="preview-remove" type="button" data-remove-image="${item.id}" aria-label="${isAr ? "إزالة الصورة" : "Remove image"}">${icon("close")}</button></div>
          <div class="preview-info"><strong title="${escapeHTML(item.file.name)}">${escapeHTML(item.file.name)}</strong><span>${item.width} × ${item.height} px · ${formatBytes(item.file.size)}</span>
          <div class="metadata-grid"><div class="metadata-cell"><span>${t("imageDimensions")}</span><strong>${item.width}×${item.height}</strong></div><div class="metadata-cell"><span>${t("imagePixels")}</span><strong>${(item.width * item.height).toLocaleString(isAr ? "ar-EG" : "en-US")}</strong></div><div class="metadata-cell"><span>${t("imageSize")}</span><strong>${formatBytes(item.file.size)}</strong></div></div></div>
        </article>`).join("")}</div>`;
    }

    updateRunState();
  };

  const showCode = (operation, animate = true) => {
    if (animationTimer) window.clearInterval(animationTimer);
    if (!operation || !codeElement) {
      if (codeElement) codeElement.textContent = "";
      if (sourceDetails) sourceDetails.hidden = true;
      if (sourceSummary) sourceSummary.textContent = getLanguage() === "ar" ? "عرض مقتطف المصدر الأصلي" : "Show exact source excerpt";
      if (editor) editor.setValue("", { makeOriginal: true });
      if (codeSource) codeSource.textContent = getLanguage() === "ar" ? "اختار عملية لعرض الكود" : "Choose an operation to view its source";
      if (codeExplanation) codeExplanation.textContent = getLanguage() === "ar" ? "سيظهر هنا المقتطف الفعلي من ملف المحاضر." : "The exact source excerpt will appear here.";
      if (explanationSteps) explanationSteps.replaceChildren();
      return;
    }
    const source = String(operation.source_code || "");
    if (sourceDetails) sourceDetails.hidden = !source;
    if (sourceSummary) {
      const sourceLabel = getLanguage() === "ar" ? "مقتطف المصدر الأصلي" : "Exact source excerpt";
      sourceSummary.textContent = `${sourceLabel}${operation.academic_source ? ` · ${operation.academic_source}` : ""}`;
    }
    if (codeSource) {
      const codeLabel = getLanguage() === "ar" ? "عملية مرتبطة بالمصدر" : "Source-backed operation";
      codeSource.textContent = `${operation.academic_source || ""} · ${codeLabel}`;
    }
    if (codeExplanation) {
      codeExplanation.textContent = getLanguage() === "ar"
        ? (operation.explanation_ar || "مقتطف حرفي من ملف المحاضر الأصلي.")
        : (operation.explanation_en || "Exact excerpt from the original instructor file.");
    }
    if (explanationSteps) {
      const steps = getLanguage() === "ar"
        ? (operation.explanation_steps_ar || [])
        : (operation.explanation_steps_en || []);
      explanationSteps.innerHTML = steps.map((step) => `<li>${escapeHTML(step)}</li>`).join("");
    }

    if (editor) {
      editor.setValue(source, {
        makeOriginal: true,
        symbol: operation.id,
        sessionLabel: `Session ${String(Number(sessionNumber)).padStart(2, "0")}`,
      });
      editor.hideTerminal();
      editor.setProblemCount(0);
    }
    if (codeElement) codeElement.textContent = source;
    if (errorAlert) errorAlert.classList.remove("is-visible");
  };

  const showCurrentOperation = (animate = false) => {
    const operation = state.operations.find((item) => item.id === state.selectedOperationId) || state.operations[0];
    if (operation && !state.selectedOperationId) state.selectedOperationId = operation.id;
    renderOperationCards();
    showCode(operation, animate);
  };

  const renderScaleNote = (processing) => {
    if (!scaleNote) return;
    const isAr = getLanguage() === "ar";
    if (processing && processing.scaled) {
      const from = `${processing.source_width} × ${processing.source_height}`;
      const to = `${processing.working_width} × ${processing.working_height}`;
      scaleNote.hidden = false;
      scaleNote.textContent = isAr
        ? `صُغّرت الصورة إلى ${to} من ${from} قبل الحساب، والناتج محسوب على النسخة المصغّرة`
        : `Scaled to ${to} from ${from} for processing; the result is computed on the scaled copy`;
    } else {
      scaleNote.hidden = true;
      scaleNote.textContent = "";
    }
  };

  const renderOutput = () => {
    const isAr = getLanguage() === "ar";
    const item = state.selected.find((candidate) => candidate.id === state.lastImageId);
    if (!state.lastPayload || !item) {
      if (procView) procView.innerHTML = `${icon("code")}<span>${isAr ? "اختر عملية واضغط تشغيل لعرض الناتج" : "Select operation and press Run"}</span>`;
      if (zoomProcBtn) zoomProcBtn.style.display = "none";
      if (expandProcBtn) expandProcBtn.style.display = "none";
      if (procDims) procDims.textContent = "—";
      if (procChannels) procChannels.textContent = "—";
      if (scaleNote) { scaleNote.hidden = true; scaleNote.textContent = ""; }
      if (procStateText) procStateText.textContent = isAr ? "بانتظار التنفيذ" : "Awaiting Run";
      if (output) output.innerHTML = "";
      return;
    }

    const payload = state.lastPayload;
    const lastOperation = state.operations.find((op) => op.id === state.lastOperationId);
    const label = operationLabel(lastOperation) || payload.operation_label || "Processed Result";

    // Processed Visual in Panel A
    let processedSrc = "";
    if (payload.image_base64) {
      processedSrc = `data:${payload.mime_type || "image/png"};base64,${payload.image_base64}`;
    } else if (payload.plot_base64) {
      processedSrc = `data:${payload.plot_mime_type || "image/png"};base64,${payload.plot_base64}`;
    }

    if (processedSrc && procView) {
      procView.innerHTML = `<img src="${processedSrc}" alt="${escapeHTML(label)}" id="active-proc-img">`;
      if (zoomProcBtn) {
        zoomProcBtn.style.display = "inline-flex";
        zoomProcBtn.onclick = () => openLightbox({
          src: processedSrc,
          title: label,
          alt: label,
          info: `Shape: ${JSON.stringify(payload.output?.shape || [])}`
        });
      }
    } else if (Array.isArray(payload.output_values) && procView) {
      const labels = Array.isArray(payload.value_labels) ? payload.value_labels : null;
      procView.innerHTML = `
        <div class="cmyk-value-result" style="width:100%;min-height:auto;padding:12px;">
          <strong>${escapeHTML(label)}</strong>
          <div class="cmyk-values">${payload.output_values.map((v, i) => `<span><small>${escapeHTML(labels?.[i] ?? String(i))}</small><b>${Number(v)}</b></span>`).join("")}</div>
        </div>`;
      if (zoomProcBtn) zoomProcBtn.style.display = "none";
    } else if (payload.cmyk_values && procView) {
      procView.innerHTML = `
        <div class="cmyk-value-result" style="width:100%;min-height:auto;padding:12px;">
          <strong>${escapeHTML(label)}</strong>
          <div class="cmyk-values">${payload.cmyk_values.map((v, i) => `<span><small>${["C","M","Y","K"][i]}</small><b>${Number(v).toFixed(4)}</b></span>`).join("")}</div>
        </div>`;
      if (zoomProcBtn) zoomProcBtn.style.display = "none";
    }

    if (expandProcBtn) {
      if (processedSrc) {
        expandProcBtn.style.display = "inline-flex";
        expandProcBtn.onclick = () => openExpand(processedSrc, label, expandProcBtn);
      } else {
        expandProcBtn.style.display = "none";
      }
    }

    const outShape = payload.output?.shape || [];
    if (procDims) procDims.textContent = outShape.length ? `${outShape.join(" × ")} px` : "—";
    if (procChannels) procChannels.textContent = payload.output?.channels ? String(payload.output.channels) : "—";
    renderScaleNote(payload.processing);
    if (procStateText) procStateText.textContent = isAr ? "محدّث بنجاح" : "Updated";

    // Compatibility render in hidden #lesson-processing-output
    if (output) {
      const translatedPayload = { ...payload, operation_label: label };
      if (sessionNumber === "04") output.innerHTML = renderSession04Output(translatedPayload, item, isAr ? "ar" : "en");
      else if (sessionNumber === "05") output.innerHTML = renderSession05Output(translatedPayload, item, isAr ? "ar" : "en");
      else if (sessionNumber === "06") output.innerHTML = renderSession06Output(translatedPayload, item, isAr ? "ar" : "en");
      else output.innerHTML = renderGenericSessionOutput(translatedPayload, item, isAr ? "ar" : "en");
    }
  };

  const addFiles = async (files) => {
    for (const file of Array.from(files || [])) {
      if (state.selected.length >= 5) { notify(t("imageLimitReached")); break; }
      const extension = `.${String(file.name || "").split(".").pop().toLowerCase()}`;
      if (!allowed.has(file.type) && !allowedExtensions.has(extension)) { notify(t("invalidImage"), true); continue; }
      if (file.size > 12 * 1024 * 1024) { notify(getLanguage() === "ar" ? "حجم الصورة أكبر من 12 ميجابايت." : "Image exceeds the 12 MB limit.", true); continue; }
      const url = URL.createObjectURL(file);
      const dimensions = await new Promise((resolve) => {
        const image = new Image();
        image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight, ok: true });
        image.onerror = () => resolve({ ok: false });
        image.src = url;
      });
      if (!dimensions.ok) { URL.revokeObjectURL(url); notify(t("imageLoadError"), true); continue; }
      if (dimensions.width * dimensions.height > 20_000_000) { URL.revokeObjectURL(url); notify(getLanguage() === "ar" ? "أبعاد الصورة أكبر من الحد المسموح به." : "Image dimensions exceed the supported pixel limit.", true); continue; }
      const id = globalThis.crypto?.randomUUID?.() || `img-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      state.selected.push({ id, file, url, width: dimensions.width, height: dimensions.height });
      if (!state.selectedImageId) state.selectedImageId = id;
      if (root.isConnected) draw();
      else window.dispatchEvent(new Event("app:refresh-view"));
      notify(t("imageAdded"));
    }
  };

  input.addEventListener("change", async (event) => {
    await addFiles(event.target.files);
    input.value = "";
  });
  zone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); input.click(); }
  });
  ["dragenter", "dragover"].forEach((name) => zone.addEventListener(name, (event) => { event.preventDefault(); zone.classList.add("drag-over"); }));
  ["dragleave", "drop"].forEach((name) => zone.addEventListener(name, (event) => { event.preventDefault(); zone.classList.remove("drag-over"); }));
  zone.addEventListener("drop", async (event) => addFiles(event.dataTransfer?.files));

  // Thumbnail strip click & remove handling
  thumbStrip?.addEventListener("click", (event) => {
    const delBtn = event.target.closest("[data-remove-image]");
    if (delBtn) {
      event.stopPropagation();
      const removeId = delBtn.dataset.removeImage;
      const index = state.selected.findIndex((item) => item.id === removeId);
      if (index >= 0) {
        const removed = state.selected[index];
        URL.revokeObjectURL(removed.url);
        state.selected.splice(index, 1);
        if (state.selectedImageId === removed.id) state.selectedImageId = state.selected[0]?.id || null;
        if (state.lastImageId === removed.id) { state.lastPayload = null; state.lastImageId = null; state.lastOperationId = null; }
        draw();
        renderOutput();
        notify(t("imageRemoved"));
      }
      return;
    }
    const card = event.target.closest("[data-thumb-id]");
    if (card) {
      state.selectedImageId = card.dataset.thumbId;
      draw();
    }
  });

  // Compatibility preview area click
  previewArea?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-image]");
    if (!button) return;
    const index = state.selected.findIndex((item) => item.id === button.dataset.removeImage);
    if (index < 0) return;
    const removed = state.selected[index];
    URL.revokeObjectURL(removed.url);
    state.selected.splice(index, 1);
    if (state.selectedImageId === removed.id) state.selectedImageId = state.selected[0]?.id || null;
    if (state.lastImageId === removed.id) { state.lastPayload = null; state.lastImageId = null; state.lastOperationId = null; }
    draw();
    renderOutput();
    notify(t("imageRemoved"));
  });

  imageSelect?.addEventListener("change", () => {
    state.selectedImageId = imageSelect.value;
    draw();
    updateRunState();
  });

  operationCards?.addEventListener("click", (event) => {
    const card = event.target.closest("[data-operation-id]");
    if (!card || !operationCards.contains(card)) return;
    state.selectedOperationId = card.dataset.operationId;
    showCurrentOperation(true);
    if (status) status.textContent = getLanguage() === "ar"
      ? "تم اختيار العملية وعرض الكود. اضغط تشغيل لمعالجة الصورة."
      : "Operation selected. Review its code and parameters, then run it.";
    updateRunState();
  });

  // Copy button
  btnCopyCode?.addEventListener("click", async () => {
    const text = editor ? editor.getValue() : "";
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable.");
      await navigator.clipboard.writeText(text);
      if (copyBtnText) copyBtnText.textContent = getLanguage() === "ar" ? "تم النسخ!" : "Copied!";
      setTimeout(() => {
        if (copyBtnText) copyBtnText.textContent = getLanguage() === "ar" ? "نسخ" : "Copy";
      }, 2000);
    } catch (error) {
      notify(t("clipboardUnavailable"), true);
    }
  });

  const loadOperations = async () => {
    if (!canProcess || !operationCards || !status) return;
    if (state.operationsReady && state.operations.length) {
      if (!state.selectedOperationId || !state.operations.some((item) => item.id === state.selectedOperationId)) state.selectedOperationId = state.operations[0].id;
      renderOperationCards();
      showCurrentOperation(false);
      status.textContent = getLanguage() === "ar"
        ? `تم تحميل ${state.operations.length} عملية من مصدر السكشن.`
        : `${state.operations.length} source-backed operations loaded.`;
      updateRunState();
      return;
    }
    status.textContent = getLanguage() === "ar" ? "جارٍ تحميل عمليات السكشن من FastAPI…" : "Loading session operations from FastAPI…";
    try {
      if (!state.operationsPromise) {
        state.operationsPromise = fetch(`/api/sessions/${apiSession}/operations`, { headers: { Accept: "application/json" }, cache: "no-store" })
          .then(async (response) => {
            const payload = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);
            if (!Array.isArray(payload.operations) || payload.operations.length === 0) throw new Error(`No Session ${sessionNumber} operations are registered.`);
            state.operations = [...payload.operations];
            state.operationsReady = true;
            if (!state.selectedOperationId || !state.operations.some((item) => item.id === state.selectedOperationId)) state.selectedOperationId = state.operations[0].id;
            return state.operations;
          })
          .catch((error) => { state.operationsPromise = null; throw error; });
      }
      await state.operationsPromise;
      if (!root.isConnected) return;
      renderOperationCards();
      showCurrentOperation(false);
      status.textContent = getLanguage() === "ar"
        ? `تم تحميل ${state.operations.length} عملية من مصدر السكشن.`
        : `${state.operations.length} source-backed operations loaded.`;
      updateRunState();
    } catch (error) {
      state.operationsReady = false;
      if (editor) editor.setEnabled(false);
      status.textContent = getLanguage() === "ar"
        ? `تعذر تحميل العمليات: ${error.message}. تأكد من تشغيل FastAPI ومن سلامة ملف السكشن الأصلي.`
        : `Could not load operations: ${error.message}. Check FastAPI and the protected academic source file.`;
      operationCards.innerHTML = `<p class="operation-grid-message is-error">${escapeHTML(status.textContent)}</p>`;
    }
  };

  const renderEditedResult = (payload) => {
    const lang = getLanguage();
    const chunks = [];
    const out = String(payload.stdout || "");
    if (out.trim()) chunks.push(`<div class="vs-out-stdout">${escapeHTML(out)}</div>`);
    if (payload.error) {
      const line = payload.error.line ? ` · line ${payload.error.line}` : "";
      chunks.push(`<div class="vs-out-error">${escapeHTML(`${payload.error.type}: ${payload.error.message}`)}${escapeHTML(line)}</div>`);
    } else if (!out.trim() && !payload.image_base64) {
      chunks.push(`<div class="vs-out-muted">${lang === "ar" ? "انتهى التنفيذ بدون ناتج مطبوع." : "The script finished with no printed output."}</div>`);
    }
    if (payload.image_base64) {
      chunks.push(`<img src="data:image/png;base64,${payload.image_base64}" alt="Editor output">`);
    }
    const size = payload.image ? ` · ${payload.image.width}×${payload.image.height}×${payload.image.channels}` : "";
    chunks.push(`<div class="vs-out-muted">${escapeHTML(`${Number(payload.duration_ms || 0)} ms${size}`)}</div>`);
    if (payload.image_scale && payload.image_scale.scaled) {
      const s = payload.image_scale;
      chunks.push(`<div class="vs-out-muted">${escapeHTML(lang === "ar"
        ? `صُغّرت الصورة إلى ${s.working_width} × ${s.working_height} من ${s.source_width} × ${s.source_height} قبل الحساب`
        : `Scaled to ${s.working_width} × ${s.working_height} from ${s.source_width} × ${s.source_height} for this run`)}</div>`);
    }
    if (editor) {
      editor.showTerminal(lang === "ar" ? "المخرجات" : "Output");
      editor.setTerminalHTML(chunks.join(""));
      editor.setProblemCount(payload.error ? 1 : 0);
    }
    // Panel A follows the edited run: the image the code produced, or its printed output.
    if (payload.image_base64 && procView) {
      const src = `data:image/png;base64,${payload.image_base64}`;
      const outLabel = lang === "ar" ? "ناتج الكود المعدّل" : "Output of your code";
      procView.innerHTML = `<img src="${src}" alt="${escapeHTML(outLabel)}" id="active-proc-img">`;
      if (expandProcBtn) {
        expandProcBtn.style.display = "inline-flex";
        expandProcBtn.onclick = () => openExpand(src, outLabel, expandProcBtn);
      }
      if (zoomProcBtn) {
        zoomProcBtn.style.display = "inline-flex";
        zoomProcBtn.onclick = () => openLightbox({ src, title: outLabel, alt: outLabel, info: payload.image_source || "" });
      }
    } else if (procView && !payload.error) {
      const printed = String(payload.stdout || "").trim();
      procView.innerHTML = `<div class="editor-only-output">${escapeHTML(printed || (lang === "ar" ? "هذا التشغيل لا ينتج صورة." : "This run produced no image."))}</div>`;
      if (zoomProcBtn) zoomProcBtn.style.display = "none";
      if (expandProcBtn) expandProcBtn.style.display = "none";
    }
    if (payload.image && procDims) {
      procDims.textContent = `${payload.image.width} × ${payload.image.height} × ${payload.image.channels} px`;
    } else if (procDims && !payload.error) {
      procDims.textContent = "—";
    }
    if (procChannels) procChannels.textContent = payload.image ? String(payload.image.channels) : "—";
    renderScaleNote(payload.image_scale);
    if (procStateText) procStateText.textContent = lang === "ar" ? "من الكود المعدّل" : "From your code";
    if (status) {
      status.textContent = payload.error
        ? (lang === "ar" ? `فشل تنفيذ الكود: ${payload.error.type}` : `Code run failed: ${payload.error.type}`)
        : (lang === "ar" ? "تم تنفيذ الكود المكتوب في المحرر." : "Ran the code exactly as written in the editor.");
    }
    if (errorAlert) errorAlert.classList.remove("is-visible");
  };

  const runEditedCode = async (item) => {
    const lang = getLanguage();
    if (editor) {
      editor.setBusy(true, lang === "ar" ? "جارٍ التنفيذ…" : "Running…");
      editor.showTerminal(lang === "ar" ? "المخرجات" : "Output");
      editor.setTerminalHTML(`<span class="vs-out-muted">${lang === "ar" ? "جارٍ تنفيذ الكود…" : "Running your code…"}</span>`);
    }
    if (status) status.textContent = lang === "ar" ? "جارٍ تنفيذ الكود في بيئة معزولة…" : "Running the editor code in the sandbox…";
    try {
      const form = new FormData();
      form.append("code", editor.getValue());
      form.append("file", item.file, item.file.name);
      const response = await fetch(`/api/sessions/${apiSession}/execute`, { method: "POST", body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);
      if (root.isConnected) renderEditedResult(payload);
    } catch (error) {
      if (editor) {
        editor.showTerminal("Output");
        editor.setTerminalHTML(`<div class="vs-out-error">${escapeHTML(error.message)}</div>`);
        editor.setProblemCount(1);
      }
      if (status) status.textContent = error.message;
    } finally {
      if (editor) editor.setBusy(false, lang === "ar" ? "تشغيل الكود" : "Run code");
      if (root.isConnected) updateRunState();
    }
  };

  const executeCurrent = async () => {
    const item = selectedItem();
    if (!item) {
      if (status) status.textContent = getLanguage() === "ar" ? "ارفع صورة واختارها أولًا." : "Upload and select an image first.";
      return;
    }
    if (editor && editor.isDirty()) {
      await runEditedCode(item);
      return;
    }
    if (!state.selectedOperationId) return;
    state.loading = true;
    updateRunState();
    if (editor) editor.setBusy(true, getLanguage() === "ar" ? "جارٍ التنفيذ…" : "Processing…");
    if (status) status.textContent = getLanguage() === "ar" ? `جارٍ تنفيذ العملية على FastAPI المحلي — Session ${sessionNumber}…` : `Processing on local FastAPI — Session ${sessionNumber}…`;
    if (errorAlert) errorAlert.classList.remove("is-visible");

    try {
      const form = new FormData();
      form.append("file", item.file, item.file.name);
      form.append("operation", state.selectedOperationId);

      const processUrl = `/api/sessions/${apiSession}/process`;
      const response = await fetch(processUrl, { method: "POST", body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);

      state.lastPayload = payload;
      state.lastImageId = item.id;
      state.lastOperationId = state.selectedOperationId;
      state.selectedImageId = item.id;
      state.loading = false;

      if (root.isConnected) {
        renderOutput();
        if (status) status.textContent = getLanguage() === "ar" ? "تم تنفيذ العملية بنجاح وعرض الناتج الحقيقي." : "Operation completed. Real output is displayed.";
        notify(getLanguage() === "ar" ? "تمت المعالجة وتحديث الناتج بنجاح." : "Processing completed successfully.");
      } else {
        window.dispatchEvent(new Event("app:refresh-view"));
      }
    } catch (error) {
      state.loading = false;
      if (errorAlert) {
        errorAlert.textContent = `${getLanguage() === "ar" ? "خطأ في التنفيذ:" : "Execution Error:"} ${error.message}`;
        errorAlert.classList.add("is-visible");
      }
      if (status && root.isConnected) {
        status.textContent = getLanguage() === "ar" ? `فشل تنفيذ العملية: ${error.message}` : `Processing failed: ${error.message}`;
      }
      if (root.isConnected) notify(getLanguage() === "ar" ? "تعذرت المعالجة. راجع رسالة الخطأ." : "Processing failed. See error.", true);
    } finally {
      if (root.isConnected) {
        if (editor) editor.setBusy(false, getLanguage() === "ar" ? "تشغيل الكود" : "Run code");
        updateRunState();
      } else {
        window.dispatchEvent(new Event("app:refresh-view"));
      }
    }
  };

  const editorHost = root.querySelector("#vs-editor-mount");
  if (editorHost) {
    editor = createCodeEditor({
      mount: editorHost,
      filename: `sec${Number(sessionNumber)}.py`,
      workspace: "Multimedia Lab",
      labels: getLanguage() === "ar"
        ? {
          run: "تشغيل الكود", reset: "إعادة تعيين", modified: "معدّل",
          noteClean: "مقتطف من كود المحاضر", noteDirty: "نسخة معدّلة، ملف المحاضر كما هو",
          problems: (count) => `${count} خطأ`,
          cursor: (line, column) => `سطر ${line}، عمود ${column}`,
          terminal: "المخرجات"
        }
        : undefined,
      onRun: () => { executeCurrent(); },
      onReset: () => {
        if (status) status.textContent = getLanguage() === "ar" ? "تمت استعادة كود المحاضر الأصلي." : "Restored the instructor's original code.";
        if (editor) { editor.hideTerminal(); editor.setProblemCount(0); }
        updateRunState();
      },
    });
  }

  draw();
  if (state.operationsReady && state.operations.length) {
    state.selectedOperationId = state.selectedOperationId || state.operations[0].id;
    renderOperationCards();
    showCurrentOperation(false);
    updateRunState();
  }
  renderOutput();
  if (state.loading && editor) editor.setBusy(true, getLanguage() === "ar" ? "جارٍ التنفيذ…" : "Running…");
  loadOperations();

  return () => { if (animationTimer) window.clearInterval(animationTimer); };
}

function renderSession04Output(payload, item, lang) {
  const original = payload.original || {};
  const result = payload.output || {};
  const note = payload.input_adapter_note ? `<p class="notice-inline">${escapeHTML(payload.input_adapter_note)}</p>` : "";
  return `<div class="processing-result-head"><strong>${escapeHTML(payload.operation_label || "Processed image")}</strong><span>${escapeHTML(payload.academic_source || "Session 04 adapter")}</span></div>
    <div class="processing-image-grid"><figure><img src="${item.url}" alt="Original image"><figcaption>${lang === "ar" ? "الصورة الأصلية" : "Original image"}</figcaption></figure>
    <figure><img src="data:${payload.mime_type || "image/png"};base64,${payload.image_base64}" alt="Processed image"><figcaption>${lang === "ar" ? "الناتج المعالج" : "Processed output"}</figcaption></figure></div>
    <div class="processing-metadata"><div><span>${lang === "ar" ? "شكل الصورة الأصلية" : "Uploaded image shape"}</span><code>${escapeHTML(JSON.stringify(original.shape || []))}</code></div><div><span>${lang === "ar" ? "قنوات الصورة الأصلية" : "Uploaded channels"}</span><code>${Number(original.channels || 0)}</code></div><div><span>${lang === "ar" ? `أول Pixel (${original.first_pixel_order || "source"})` : `First source pixel (${original.first_pixel_order || "source"})`}</span><code>${escapeHTML(JSON.stringify(original.first_pixel ?? "—"))}</code></div><div><span>${lang === "ar" ? "أول Pixel بعد تهيئة BGR" : "First pixel after BGR adapter"}</span><code>${escapeHTML(JSON.stringify(payload.processing_input?.first_pixel_bgr ?? "—"))}</code></div><div><span>${lang === "ar" ? "شكل الناتج" : "Output shape"}</span><code>${escapeHTML(JSON.stringify(result.shape || []))}</code></div><div><span>${lang === "ar" ? "قنوات الناتج" : "Output channels"}</span><code>${Number(result.channels || 0)}</code></div><div><span>${lang === "ar" ? "إجمالي Pixels الناتج" : "Output total pixels"}</span><code>${Number(result.total_pixels || 0).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}</code></div></div>${note}`;
}

function renderSession05Output(payload, item, lang) {
  const summary = payload.summary || {};
  const labels = lang === "ar" ? {
    image_width: "عرض الصورة", image_height: "ارتفاع الصورة", total_pixels: "إجمالي Pixels",
    bin_count: "عدد الفئات", count_sum: "مجموع التكرارات", selected_pixels: "Pixels المختارة",
    histogram_total: "مجموع المدرج", expected_total_pixels: "المجموع المتوقع",
    matches_total_pixels: "مطابقة عدد Pixels", zero_intensity_pixels: "Pixels بقيمة صفر",
    histogram_shape: "شكل مصفوفة المدرج", channel_order: "ترتيب القنوات",
    count_sum_per_channel: "مجموع كل قناة", top_half_histogram_total: "مجموع النصف العلوي"
  } : {
    image_width: "Image width", image_height: "Image height", total_pixels: "Total pixels",
    bin_count: "Histogram bins", count_sum: "Histogram count sum", selected_pixels: "Selected pixels",
    histogram_total: "Histogram total", expected_total_pixels: "Expected total pixels",
    matches_total_pixels: "Matches pixel count", zero_intensity_pixels: "Zero-intensity pixels",
    histogram_shape: "Histogram array shape", channel_order: "Channel order",
    count_sum_per_channel: "Count sum per channel", top_half_histogram_total: "Top-half histogram total"
  };
  const statMarkup = Object.entries(summary).map(([key, value]) => {
    const shown = typeof value === "boolean" ? (value ? (lang === "ar" ? "نعم" : "Yes") : (lang === "ar" ? "لا" : "No"))
      : Array.isArray(value) ? value.join(" · ") : (typeof value === "number" ? value.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") : String(value));
    return `<div><span>${escapeHTML(labels[key] || key)}</span><code>${escapeHTML(shown)}</code></div>`;
  }).join("");
  const series = (payload.histogram?.series || []).map((entry) => `${entry.name}${entry.channel ? ` (${entry.channel})` : ""}`).join(" · ");
  const note = payload.input_adapter_note ? `<p class="notice-inline">${escapeHTML(payload.input_adapter_note)}</p>` : "";
  return `<div class="processing-result-head"><strong>${escapeHTML(payload.operation_label || "Histogram result")}</strong><span>${escapeHTML(payload.academic_source || "Session 05 adapter")}</span></div>
    <div class="processing-image-grid"><figure><img src="${item.url}" alt="Original image"><figcaption>${lang === "ar" ? "الصورة الأصلية" : "Original image"}</figcaption></figure>
    <figure><img src="data:${payload.plot_mime_type || "image/png"};base64,${payload.plot_base64}" alt="Histogram plot"><figcaption>${lang === "ar" ? "المدرج الناتج" : "Generated histogram"}</figcaption></figure></div>
    <div class="processing-metadata">${statMarkup}<div><span>${lang === "ar" ? "السلاسل المعروضة" : "Displayed series"}</span><code>${escapeHTML(series || "—")}</code></div></div>${note}`;
}

function renderSession06Output(payload, item, lang) {
  const summary = payload.summary || {};
  const labels = lang === "ar" ? {
    image_width: "عرض الصورة", image_height: "ارتفاع الصورة", total_pixels: "إجمالي البكسلات",
    model: "نموذج اللون", first_pixel_cmy: "أول بكسل CMY", first_pixel_cmyk_uint8: "أول بكسل CMYK",
    epsilon: "قيمة الحماية epsilon", first_pixel_rgb: "أول بكسل RGB", pixel_location: "موضع البكسل", pixel_rgb: "قيمة RGB", CMYK: "قيم CMYK"
  } : {
    image_width: "Image width", image_height: "Image height", total_pixels: "Total pixels",
    model: "Color model", first_pixel_cmy: "First CMY pixel", first_pixel_cmyk_uint8: "First CMYK pixel",
    epsilon: "Epsilon safeguard", first_pixel_rgb: "First RGB pixel", pixel_location: "Pixel location", pixel_rgb: "RGB values", CMYK: "CMYK values"
  };
  const stats = Object.entries(summary).map(([key, value]) => {
    const shown = Array.isArray(value) ? value.join(" · ") : (typeof value === "number" ? value.toLocaleString(lang === "ar" ? "ar-EG" : "en-US") : String(value));
    return `<div><span>${escapeHTML(labels[key] || key)}</span><code>${escapeHTML(shown)}</code></div>`;
  }).join("");
  const resultVisual = payload.result_type === "plot"
    ? `<figure><img src="data:${payload.plot_mime_type || "image/png"};base64,${payload.plot_base64}" alt="CMYK ink separations"><figcaption>${lang === "ar" ? "فصل أحبار CMYK الأربعة" : "Four CMYK ink separations"}</figcaption></figure>`
    : payload.result_type === "image"
      ? `<figure><img src="data:${payload.mime_type || "image/png"};base64,${payload.image_base64}" alt="Processed color model output"><figcaption>${lang === "ar" ? "الناتج المعالج" : "Processed output"}</figcaption></figure>`
      : `<div class="cmyk-value-result"><strong>${lang === "ar" ? "ناتج دالة المحاضر الأصلية rgb_to_cmyk" : "Result from the original instructor function rgb_to_cmyk"}</strong><div class="cmyk-values">${(payload.cmyk_values || []).map((value, index) => `<span><small>${["C", "M", "Y", "K"][index]}</small><b>${Number(value).toFixed(6)}</b></span>`).join("")}</div><p>${lang === "ar" ? `قيم البكسل RGB: ${(payload.pixel_rgb || []).join(" · ")}` : `RGB pixel: ${(payload.pixel_rgb || []).join(" · ")}`}</p></div>`;
  const note = payload.input_adapter_note ? `<p class="notice-inline">${escapeHTML(payload.input_adapter_note)}</p>` : "";
  return `<div class="processing-result-head"><strong>${escapeHTML(payload.operation_label || "Session 06 result")}</strong><span>${escapeHTML(payload.academic_source || "sec6.py")}</span></div>
    <div class="processing-image-grid"><figure><img src="${item.url}" alt="Original image"><figcaption>${lang === "ar" ? "الصورة الأصلية" : "Original image"}</figcaption></figure>${resultVisual}</div>
    <div class="processing-metadata">${stats}</div>${note}`;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
