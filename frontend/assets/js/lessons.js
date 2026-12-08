import { t, getLanguage } from "./localization.js";
import { renderGenericSessionOutput, canRenderGeneric } from "./session_renderer.js";
import { openLightbox } from "./lightbox.js";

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
    id: "session-07", number: "07", learningLabel: "L4", file: null, titleKey: "session07", descKey: "session07Desc",
    sourcePresent: false, reserved: true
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
    titleKey: null, descKey: null, sourcePresent: true, reserved: false, status: item.status,
    learningLabel: item.learning_label
  }));
  const reserved = fallbackLessons.filter((lesson) => lesson.reserved && !remote.some((item) => Number(item.session_number) === Number(lesson.number)));
  lessons = [...mapped, ...reserved];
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
    grayscale: '<path d="M12 3a9 9 0 1 0 0 18V3Z"/><circle cx="12" cy="12" r="9"/>',
    threshold: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/>',
    resize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>',
    rotate: '<path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 1-2-5l3 5"/>',
    chart: '<path d="M4 19V5m0 14h17"/><path d="M8 16v-5m5 5V7m5 9v-8"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a1.8 1.8 0 0 0 1.3-3.1 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3c0-4.9-4-8.8-9-8.8Z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="7.5" r=".8"/><circle cx="15" cy="8" r=".8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18V3Z"/>',
    flip: '<path d="M4 7h16l-4-4m4 14H4l4 4"/><path d="M12 3v18"/>',
    blur: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v1m0 18v1M2 12h1m18 0h1"/>',
    edge: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 8h3v3H8zm5 5h3v3h-3z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.info}</svg>`;
}

const workspaceOperations = [
  { id: "brightness", workspaceOperation: true, icon: "sun", label: "Brightness", label_ar: "السطوع", explanation_en: "Adjust pixel brightness with OpenCV's convertScaleAbs operation.", explanation_ar: "اضبط سطوع البكسلات باستخدام عملية convertScaleAbs في OpenCV.", explanation_steps_en: ["convertScaleAbs applies the selected offset to pixel values.", "The result is clipped to the valid 8-bit range."], explanation_steps_ar: ["تضيف convertScaleAbs الإزاحة المختارة إلى قيم البكسلات.", "تُحصر النتيجة ضمن المجال الصحيح ذي 8 بت."] },
  { id: "contrast", workspaceOperation: true, icon: "contrast", label: "Contrast", label_ar: "التباين", explanation_en: "Scale the distance of pixel values from black to adjust contrast.", explanation_ar: "غيّر مقياس قيم البكسلات لضبط تباين الصورة.", explanation_steps_en: ["The alpha parameter scales each input value.", "A factor above 1 increases contrast; a factor below 1 reduces it."], explanation_steps_ar: ["يضرب معامل alpha كل قيمة دخل في معامل القياس.", "القيمة الأكبر من 1 تزيد التباين، والأقل من 1 تخفضه."] },
  { id: "flip", workspaceOperation: true, icon: "flip", label: "Flip / Mirror", label_ar: "قلب / عكس", explanation_en: "Mirror the image horizontally, vertically, or across both axes.", explanation_ar: "اعكس الصورة أفقيًا أو رأسيًا أو على المحورين.", explanation_steps_en: ["Choose the horizontal, vertical, or both-axes flip code.", "OpenCV reorders pixels without changing their color values."], explanation_steps_ar: ["اختر رمز القلب الأفقي أو الرأسي أو على المحورين.", "تعيد OpenCV ترتيب البكسلات دون تغيير قيم ألوانها."] },
  { id: "gaussian_blur", workspaceOperation: true, icon: "blur", label: "Gaussian Blur", label_ar: "تمويه Gaussian", explanation_en: "Smooth the image with a configurable odd-sized Gaussian kernel.", explanation_ar: "نعّم الصورة باستخدام مرشح Gaussian قابل لضبط الحجم الفردي.", explanation_steps_en: ["The odd kernel size defines the neighborhood used for smoothing.", "Gaussian weights give nearby pixels more influence than distant pixels."], explanation_steps_ar: ["يحدد حجم النواة الفردي الجوار المستخدم للتنعيم.", "تعطي أوزان Gaussian البكسلات القريبة تأثيرًا أكبر من البعيدة."] },
  { id: "canny_edge", workspaceOperation: true, icon: "edge", label: "Edge Detection", label_ar: "اكتشاف الحواف", explanation_en: "Find image edges with the OpenCV Canny detector and adjustable thresholds.", explanation_ar: "اكتشف حواف الصورة باستخدام Canny مع عتبات قابلة للضبط.", explanation_steps_en: ["Canny compares image gradients against the two thresholds.", "The output is a single-channel edge map."], explanation_steps_ar: ["تقارن Canny تدرجات الصورة بعتبتي الكشف.", "الناتج خريطة حواف ذات قناة واحدة."] }
];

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

function lessonCard(lesson, compact = false) {
  const title = lessonTitle(lesson);
  const description = lessonDescription(lesson);
  if (lesson.reserved) {
    return `<article class="lesson-card reserved-card">
      <div class="lesson-card-top"><span class="lesson-number">L4</span><span class="lesson-state">${t("reserved")}</span></div>
      <h3>${title}</h3><p>${description}</p>
      <div class="lesson-card-bottom"><span class="lesson-meta">Session 07</span><span class="lesson-meta">${t("sourcePending")}</span></div>
    </article>`;
  }
  return `<a class="lesson-card" href="#/lesson/${encodeURIComponent(lesson.id)}" aria-label="${t("openLesson")}: ${title}">
    <div class="lesson-card-top"><span class="lesson-number">${escapeHTML(lesson.learningLabel || `L${lesson.number}`)}</span><span class="lesson-state"><i class="status-dot status-dot-warn"></i>${t("sourceFileFound")}</span></div>
    <h3>${title}</h3><p>${description}</p>
    <div class="lesson-card-bottom"><span class="lesson-meta">Session ${lesson.number} · ${escapeHTML(lesson.file || "")}</span><span class="circle-arrow">${icon("arrow")}</span></div>
  </a>`;
}

export function renderHome() {
  const currentLanguage = getLanguage();
  const mainLessons = lessons.filter((lesson) => lesson.sourcePresent);
  return `<section class="hero-panel">
    <div class="hero-copy">
      <span class="hero-kicker"><span></span>${t("heroKicker")}</span>
      <h1>${t("heroTitleA")}<br><em>${t("heroTitleB")}</em></h1>
      <p>${t("heroDescription")}</p>
      <div class="hero-actions">
        <a class="button button-primary" href="#/lessons">${t("lessonsButton")} ${icon("arrow")}</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <div class="pixel-orbit">${Array.from({ length: 25 }, () => "<span></span>").join("")}</div>
      <div class="art-tag tag-top"><span class="color-dots"><i></i><i></i><i></i></span> RGB <strong>→</strong> CMYK</div>
      <div class="art-tag tag-bottom">PIXEL MATRIX <strong>· 2D</strong></div>
    </div>
  </section>

  <section class="section-block">
    <div class="section-head"><div><h2>${t("lessonsTitle")}</h2><p>${t("lessonsSubtitle")}</p></div><a class="text-link" href="#/lessons">${t("viewAllLessons")} ${icon("arrow")}</a></div>
    <div class="lesson-grid">${mainLessons.map((lesson) => lessonCard(lesson, true)).join("")}</div>
  </section>

  <section class="learning-strip" aria-label="Learning process">
    <div class="learning-step"><div class="step-index">01</div><div><strong>${t("stepUpload")}</strong><span>${t("stepUploadDesc")}</span></div></div>
    <div class="learning-step"><div class="step-index">02</div><div><strong>${t("stepChooseOperation")}</strong><span>${t("stepChooseOperationDesc")}</span></div></div>
    <div class="learning-step"><div class="step-index">03</div><div><strong>${t("stepUnderstand")}</strong><span>${t("stepUnderstandDesc")}</span></div></div>
    <div class="learning-step"><div class="step-index">04</div><div><strong>${t("stepExperiment")}</strong><span>${t("stepExperimentDesc")}</span></div></div>
  </section>`;
}

export function renderLessons() {
  return `<div class="page-heading"><div><span class="eyebrow">${t("lessonsEyebrow")}</span><h1>${t("lessonsHeading")}</h1><p>${t("lessonsIntro")}</p></div></div>
    <div class="notice" style="margin-bottom:18px">${icon("info")}<div>${t("sourceNote")}</div></div>
    <div class="lesson-grid lesson-library-grid">${lessons.map((lesson) => lessonCard(lesson)).join("")}</div>
    <div class="tag-row"><span class="soft-tag">Session 08 · ${t("future")}</span><span class="soft-tag">Session 09 · ${t("future")}</span><span class="soft-tag">Session 10 · ${t("future")}</span><span class="soft-tag">Session 11 · ${t("future")}</span></div>`;
}

export function renderLessonDetail(lessonId) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson || !lesson.sourcePresent) return null;
  const title = lessonTitle(lesson);
  const sessionNumber = String(lesson.number).padStart(2, "0");
  const hasProcessing = lesson.sourcePresent && !lesson.reserved;
  const isAr = getLanguage() === "ar";

  const processingIntro = sessionNumber === "04"
    ? (isAr
      ? "ارفع صورة، اختار عملية من كود المحاضر، وبعدها اضغط تنفيذ العملية لعرض النتيجة الفعلية."
      : "Upload an image, choose an operation from the instructor source, then press Run operation to see the real result.")
    : sessionNumber === "05"
      ? (isAr
        ? "ارفع صورة، اختار طريقة حساب المدرج من كود المحاضر، ثم اضغط تنفيذ العملية لعرض الرسم والبيانات."
        : "Upload an image, choose a histogram method from the instructor source, then run it to view the chart and data.")
      : sessionNumber === "06"
        ? (isAr
          ? "ارفع صورة واختار تحويل CMY أو CMYK أو إعادة بناء RGB أو تحويل بكسل واحد باستخدام دالة المحاضر الأصلية."
          : "Upload an image and choose CMY, CMYK, RGB reconstruction, or single-pixel conversion using the instructor source.")
        : (isAr
          ? "ارفع صورة، اختار العملية المتاحة من السكشن، ثم اضغط تنفيذ العملية لعرض النتيجة."
          : "Upload an image, choose an available operation, then press Run operation to see the result.");

  const threePanelWorkspace = hasProcessing ? `
    <div class="multimedia-workspace" id="multimedia-workspace">
      <!-- Panel A: Image Workspace -->
      <section class="workspace-panel panel-images" aria-labelledby="panel-images-heading">
        <div class="workspace-panel-header">
          <h3 id="panel-images-heading">${icon("image")} ${isAr ? "مساحة الصور" : "Image Workspace"}</h3>
          <span class="workspace-panel-badge">${isAr ? "اللوحة أ" : "PANEL A"}</span>
        </div>
        <div class="workspace-panel-body">
          <!-- Compact upload drop zone -->
          <label class="upload-zone" id="upload-zone" for="lesson-image-input" tabindex="0" style="min-height:100px;padding:14px;">
            <input class="file-input-hidden" id="lesson-image-input" type="file" accept="image/png,image/jpeg,image/webp" multiple>
            <span class="upload-icon" style="width:36px;height:36px;margin-bottom:6px;">${icon("upload")}</span>
            <strong>${isAr ? "اسحب الصور هنا أو اضغط للتصفح" : "Drop images or click to upload"}</strong>
            <span class="upload-hint">PNG, JPG, WEBP · ${isAr ? "حد أقصى 5 صور · 12MB" : "Up to 5 images · 12MB max"}</span>
          </label>

          <!-- Thumbnails Strip -->
          <div class="image-thumb-strip" id="image-thumb-strip"></div>

          <!-- Original vs Processed Image Stages -->
          <div class="image-stage-grid">
            <!-- Original Image Box -->
            <article class="image-box" id="original-image-box">
              <div class="image-box-header">
                <span>${isAr ? "الصورة الأصلية" : "Original Image"}</span>
                <span class="lesson-state"><i class="status-dot"></i><span id="original-state-text">${isAr ? "المصدر" : "Source"}</span></span>
              </div>
              <div class="image-box-view image-zoom-container">
                <div id="original-image-view" class="image-box-placeholder">
                  ${icon("image")}
                  <span>${isAr ? "ارفع صورة لبدء العمل" : "Upload an image to start"}</span>
                </div>
                <button type="button" class="image-zoom-btn" id="zoom-original-btn" style="display:none;" aria-label="${isAr ? "تكبير الصورة الأصلية" : "Zoom original image"}">
                  ${icon("zoom")} <span>${isAr ? "تكبير" : "Zoom"}</span>
                </button>
              </div>
              <div class="image-box-footer">
                <span>${isAr ? "الأبعاد:" : "Size:"} <code id="original-dims">—</code></span>
                <span>${isAr ? "الملف:" : "File:"} <code id="original-size">—</code></span>
              </div>
            </article>

            <!-- Processed Output Box -->
            <article class="image-box" id="processed-image-box">
              <div class="image-box-header">
                <span>${isAr ? "الناتج المعالج" : "Processed Output"}</span>
                <span class="lesson-state"><i class="status-dot status-dot-warn"></i><span id="processed-state-text">${isAr ? "بانتظار التنفيذ" : "Awaiting Run"}</span></span>
              </div>
              <div class="image-box-view image-zoom-container">
                <div id="processed-image-view" class="image-box-placeholder">
                  ${icon("code")}
                  <span>${isAr ? "اختر عملية واضغط تشغيل لعرض الناتج" : "Select operation and press Run"}</span>
                </div>
                <button type="button" class="image-zoom-btn" id="zoom-processed-btn" style="display:none;" aria-label="${isAr ? "تكبير الناتج" : "Zoom processed image"}">
                  ${icon("zoom")} <span>${isAr ? "تكبير" : "Zoom"}</span>
                </button>
              </div>
              <div class="image-box-footer">
                <span>${isAr ? "الناتج:" : "Output:"} <code id="processed-dims">—</code></span>
                <span>${isAr ? "القنوات:" : "Channels:"} <code id="processed-channels">—</code></span>
              </div>
            </article>
          </div>

          <!-- Compatibility containers for test assertions -->
          <div id="image-preview-area" style="display:none;"></div>
          <div id="lesson-processing-output" style="display:none;"></div>
        </div>
      </section>

      <!-- Panel B: Operation Selection & Parameters -->
      <section class="workspace-panel panel-operations" id="lesson-processing" data-session-number="${sessionNumber}" aria-labelledby="panel-ops-heading">
        <div class="workspace-panel-header">
          <h3 id="panel-ops-heading">${icon("code")} ${isAr ? "العملية والمعاملات" : "Operations & Parameters"}</h3>
          <span class="workspace-panel-badge">${isAr ? "اللوحة ب" : "PANEL B"}</span>
        </div>
        <div class="workspace-panel-body">
          <div class="operation-select-group">
            <label class="mini-label" for="lesson-selected-image">${isAr ? "الصورة المحددة" : "SELECTED IMAGE"}</label>
            <select id="lesson-selected-image" class="select-field" disabled><option value="">${isAr ? "ارفع صورة أولًا" : "Upload an image first"}</option></select>
          </div>

          <div class="operation-picker-group">
            <span class="mini-label" id="lesson-operation-label">${isAr ? "اختر العملية" : "CHOOSE OPERATION"}</span>
            <div class="operation-card-groups" id="lesson-operation-cards" role="group" aria-labelledby="lesson-operation-label">
              <p class="operation-grid-message">${isAr ? "جارٍ تحميل العمليات..." : "Loading operations…"}</p>
            </div>
          </div>

          <div class="operation-guidance-card">
            <strong id="lesson-code-source">${isAr ? "المصدر الأكاديمي" : "ACADEMIC SOURCE"}</strong>
            <p id="lesson-code-explanation">${isAr ? "سيظهر مقتطف كود المحاضر والشرح فور اختيار العملية." : "Instructor code excerpt and explanation will appear once selected."}</p>
            <ol class="operation-explanation-steps" id="lesson-explanation-steps"></ol>
            <details class="operation-source-details" id="lesson-source-details">
              <summary id="lesson-source-summary">${isAr ? "عرض مقتطف المصدر الأصلي" : "Show exact source excerpt"}</summary>
              <pre><code id="lesson-source-code"></code></pre>
            </details>
          </div>

          <!-- Dynamic Parameter Controls -->
          <div class="params-container" id="operation-params-container" style="display:none;">
            <div class="params-header">
              <span>${isAr ? "معاملات تفاعلية" : "Interactive Parameters"}</span>
              <span class="lesson-meta">${isAr ? "تحديث تلقائي للكود" : "Syncs to Code"}</span>
            </div>
            <div id="params-controls-body"></div>
          </div>

          <div class="notice" style="margin-top:auto;">
            ${icon("info")}
            <div id="lesson-operation-guidance">
              ${isAr
                  ? "مقتطف المصدر حرفي ولا يتغير. يشغّل Run المحوّل المرتبط بالمصدر بعد التحقق من بصمته، وليس ملف المحاضرة كاملًا ذي عمليات القراءة والرسم. تُتحقق تعديلات Session 04 قبل التشغيل."
                  : "The source excerpt is exact and remains unchanged. Run uses its hash-verified adapter, not the full lecture file with top-level file and plotting I/O. Session 04 edits are validated before execution."}
            </div>
          </div>
        </div>
      </section>

      <!-- Panel C: Real Editable Code Editor -->
      <section class="workspace-panel panel-code" aria-labelledby="panel-code-heading">
        <div class="workspace-panel-header">
          <div class="editor-status-indicators">
            <h3 id="panel-code-heading">${icon("code")} ${isAr ? "محرر الكود" : "Python Code Editor"}</h3>
            <span class="editor-lang-tag">Python 3.12 · OpenCV</span>
            <span class="editor-modified-pill" id="editor-modified-pill">
              ${isAr ? "● معدّل" : "● Modified"}
            </span>
          </div>
          <div class="editor-buttons">
            <button type="button" class="editor-tool-btn" id="btn-copy-code" title="${isAr ? "نسخ الكود" : "Copy code"}">
              ${icon("copy")} <span id="copy-btn-text">${isAr ? "نسخ" : "Copy"}</span>
            </button>
            <button type="button" class="editor-tool-btn" id="btn-experiment-code" hidden title="${isAr ? "إنشاء نسخة للتجربة" : "Create an experiment copy"}">
              ${icon("code")} <span>${isAr ? "نسخة للتجربة" : "Experiment copy"}</span>
            </button>
            <button type="button" class="editor-tool-btn" id="btn-reset-code" title="${isAr ? "استعادة المصدر أو القيم الافتراضية" : "Reset to original source or default code"}">
              ${icon("reset")} <span>${isAr ? "استعادة" : "Reset"}</span>
            </button>
          </div>
        </div>
        <div class="workspace-panel-body">
          <div class="code-editor-wrapper">
            <textarea id="lesson-editable-code" class="code-textarea" spellcheck="false" placeholder="# Python code will appear here after selecting an operation..."></textarea>
          </div>

          <div class="editor-run-footer">
            <div class="editor-run-row">
              <button type="button" id="lesson-run" class="btn-run-editor" disabled>
                ${icon("play")}
                <span id="lesson-run-label">${isAr ? "تشغيل / تحديث النتيجة" : "Run / Refresh Result"}</span>
                <small style="opacity:0.75;font-size:10px;margin-inline-start:4px">(Ctrl+Enter)</small>
              </button>
            </div>
            <div class="editor-feedback-box">
              <p id="lesson-status" class="muted-copy" role="status" aria-live="polite">
                ${isAr ? "ارفع صورة واختار عملية ثم اضغط تشغيل." : "Upload an image, select an operation, then press Run."}
              </p>
              <div class="editor-error-alert" id="editor-error-alert" role="alert"></div>
            </div>
          </div>
        </div>
      </section>
    </div>` : `
    <div class="operation-empty">
      <div>
        <span class="empty-symbol">${icon("code")}</span>
        <strong>${t("operationsPending")}</strong>
        <p>${isAr ? "لم يتم ربط عمليات هذا السكشن بعد. لن تظهر عمليات غير موجودة في المصدر الأكاديمي." : "This session's operations are not integrated yet. Operations absent from the academic source will not be shown."}</p>
      </div>
    </div>`;

  return `<div class="page-heading">
    <div><span class="eyebrow">${t("lessonDetail")} · ${escapeHTML(lesson.learningLabel || `L${lesson.number}`)}</span><h1>${title}</h1><p>Session ${sessionNumber} · ${escapeHTML(lesson.file || "")}</p></div>
    <div class="page-actions"><a class="button button-secondary" href="#/lessons">${icon("arrow")} ${t("backToLessons")}</a></div>
  </div>
  <div class="notice" style="margin-bottom:16px">${icon("info")}<div>${t("sourceNote")}</div></div>
  ${threePanelWorkspace}
  ${hasProcessing ? `<details class="integrated-compare-section">
    <summary><span class="integrated-compare-title">${t("integratedCompareTitle")}</span><span class="integrated-compare-hint">${t("integratedCompareDescription")}</span></summary>
    <div id="lesson-compare-workspace"></div>
  </details>` : ""}`;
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
      operationsPromise: null, paramsByOperation: {}, modifiedOperationCode: {}, customCodeByOperation: {}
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
  const runButton = root.querySelector("#lesson-run");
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
  const origDims = root.querySelector("#original-dims");
  const origSize = root.querySelector("#original-size");
  const procDims = root.querySelector("#processed-dims");
  const procChannels = root.querySelector("#processed-channels");
  const procStateText = root.querySelector("#processed-state-text");
  const editableCode = root.querySelector("#lesson-editable-code");
  const modifiedPill = root.querySelector("#editor-modified-pill");
  const btnCopyCode = root.querySelector("#btn-copy-code");
  const btnExperimentCode = root.querySelector("#btn-experiment-code");
  const btnResetCode = root.querySelector("#btn-reset-code");
  const copyBtnText = root.querySelector("#copy-btn-text");
  const errorAlert = root.querySelector("#editor-error-alert");
  const paramsContainer = root.querySelector("#operation-params-container");
  const paramsBody = root.querySelector("#params-controls-body");

  const state = getLessonWorkspaceState(sessionNumber);
  const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);
  const allowedExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"]);
  let animationTimer = null;
  let activeParams = {};

  const operationLabel = (operation) => getLanguage() === "ar"
    ? (operation?.label_ar || operation?.label || "")
    : (operation?.label || "");

  const renderOperationCards = () => {
    if (!operationCards) return;
    if (!state.operationsReady) {
      operationCards.innerHTML = `<p class="operation-grid-message">${getLanguage() === "ar" ? "جارٍ تحميل العمليات..." : "Loading operations…"}</p>`;
      return;
    }
    const renderGroup = (operations, title) => operations.length
      ? `<section class="operation-card-group"><h4>${title}</h4><div class="operation-card-grid">${operations.map((operation) => {
        const selected = operation.id === state.selectedOperationId;
        const source = operation.workspaceOperation ? t("workspaceToolBadge") : operation.academic_source;
        return `<button type="button" class="operation-card${selected ? " is-selected" : ""}" data-operation-id="${escapeHTML(operation.id)}" aria-pressed="${selected}">
          <span class="operation-card-icon">${icon(operationIcon(operation))}</span>
          <span class="operation-card-copy"><strong>${escapeHTML(operationLabel(operation))}</strong><small>${escapeHTML(source || "")}</small></span>
          <span class="operation-card-check">${icon("check")}</span>
        </button>`;
      }).join("")}</div></section>`
      : "";
    const academicOperations = state.operations.filter((operation) => !operation.workspaceOperation);
    const customOperations = state.operations.filter((operation) => operation.workspaceOperation);
    operationCards.innerHTML = `${renderGroup(academicOperations, t("sourceBackedOperations"))}${renderGroup(customOperations, t("workspaceTools"))}`;
  };

  const updateRunState = () => {
    if (runButton) runButton.disabled = !state.operationsReady || !state.selected.length || !state.selectedOperationId || state.loading;
  };

  const selectedItem = () => state.selected.find((item) => item.id === state.selectedImageId) || state.selected[0] || null;

  // Code generator based on operation and current parameters
  const generateCode = (opId, params = {}) => {
    if (opId === "brightness") {
      return `adjusted = cv2.convertScaleAbs(image, alpha=1.0, beta=${params.beta ?? 0})`;
    }
    if (opId === "contrast") {
      return `adjusted = cv2.convertScaleAbs(image, alpha=${Number(params.alpha ?? 1.25).toFixed(2)}, beta=0)`;
    }
    if (opId === "flip") {
      return `flipped = cv2.flip(image, ${params.flipCode ?? 1})`;
    }
    if (opId === "gaussian_blur") {
      const kernel = params.kernel ?? 5;
      return `blurred = cv2.GaussianBlur(image, (${kernel}, ${kernel}), 0)`;
    }
    if (opId === "canny_edge") {
      return `gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)\nedges = cv2.Canny(gray, ${params.threshold1 ?? 80}, ${params.threshold2 ?? 160})`;
    }
    if (opId === "grayscale") {
      return "gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)";
    }
    if (opId === "threshold_127" || opId === "threshold_100") {
      const thresh = params.thresh ?? (opId === "threshold_100" ? 100 : 127);
      const maxval = params.maxval ?? 255;
      const type = params.type ?? "cv2.THRESH_BINARY";
      return `gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)\n_, thresholded = cv2.threshold(gray, ${thresh}, ${maxval}, ${type})`;
    }
    if (opId === "resize_300" || opId === "resize_150") {
      const w = params.width ?? (opId === "resize_150" ? 150 : 300);
      const h = params.height ?? (opId === "resize_150" ? 150 : 300);
      return `resized = cv2.resize(image, (${w}, ${h}))`;
    }
    if (opId === "rotate_90_cw" || opId === "rotate_180") {
      const rot = params.rotFlag ?? (opId === "rotate_180" ? "cv2.ROTATE_180" : "cv2.ROTATE_90_CLOCKWISE");
      return `rotated = cv2.rotate(image, ${rot})`;
    }
    const currentOp = state.operations.find((op) => op.id === opId);
    return currentOp?.source_code || "";
  };

  const renderParamControls = (opId) => {
    if (!paramsContainer || !paramsBody) return;
    const isAr = getLanguage() === "ar";
    paramsBody.innerHTML = "";
    paramsContainer.style.display = "none";

    const formatParam = (value, step) => step < 1 ? Number(value).toFixed(2) : String(value);
    const addSlider = (key, label, min, max, step, defaultValue) => {
      activeParams[key] = activeParams[key] ?? defaultValue;
      const rangeId = `param-${key}-range`;
      const numberId = `param-${key}-number`;
      const valueId = `param-${key}-value`;
      const value = formatParam(activeParams[key], step);
      paramsBody.insertAdjacentHTML("beforeend", `
        <div class="param-control-row">
          <label class="param-label-text" for="${rangeId}">${label}: <output id="${valueId}">${value}</output></label>
          <div class="param-slider-wrap">
            <input type="range" class="param-slider" id="${rangeId}" min="${min}" max="${max}" step="${step}" value="${value}">
            <input type="number" class="param-number-input" id="${numberId}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}">
          </div>
        </div>`);
      const range = paramsBody.querySelector(`#${rangeId}`);
      const number = paramsBody.querySelector(`#${numberId}`);
      const outputValue = paramsBody.querySelector(`#${valueId}`);
      const update = (raw) => {
        const numeric = Number(raw);
        if (!Number.isFinite(numeric)) return;
        const stepped = min + Math.round((Math.min(max, Math.max(min, numeric)) - min) / step) * step;
        activeParams[key] = Number(stepped.toFixed(2));
        if (opId === "canny_edge" && key === "threshold1" && activeParams.threshold1 >= activeParams.threshold2) {
          activeParams.threshold2 = Math.min(500, activeParams.threshold1 + 1);
          paramsBody.querySelector("#param-threshold2-range").value = activeParams.threshold2;
          paramsBody.querySelector("#param-threshold2-number").value = activeParams.threshold2;
          paramsBody.querySelector("#param-threshold2-value").textContent = activeParams.threshold2;
        } else if (opId === "canny_edge" && key === "threshold2" && activeParams.threshold2 <= activeParams.threshold1) {
          activeParams.threshold1 = Math.max(0, activeParams.threshold2 - 1);
          paramsBody.querySelector("#param-threshold1-range").value = activeParams.threshold1;
          paramsBody.querySelector("#param-threshold1-number").value = activeParams.threshold1;
          paramsBody.querySelector("#param-threshold1-value").textContent = activeParams.threshold1;
        }
        const displayValue = formatParam(activeParams[key], step);
        range.value = displayValue;
        number.value = displayValue;
        outputValue.textContent = displayValue;
        updateCodeFromParams();
      };
      range.addEventListener("input", (event) => update(event.target.value));
      number.addEventListener("change", (event) => update(event.target.value));
    };

    const addSelect = (key, label, options, defaultValue) => {
      activeParams[key] = activeParams[key] ?? defaultValue;
      paramsBody.innerHTML = `<div class="param-control-row">
        <label class="param-label-text" for="param-${key}">${label}</label>
        <select id="param-${key}" class="select-field param-select">${options.map(([value, name]) =>
          `<option value="${value}" ${activeParams[key] === value ? "selected" : ""}>${name}</option>`).join("")}</select>
      </div>`;
      paramsBody.querySelector(`#param-${key}`).addEventListener("change", (event) => {
        activeParams[key] = event.target.value;
        updateCodeFromParams();
      });
    };

    if (opId === "brightness") {
      addSlider("beta", isAr ? "السطوع" : "Brightness", -100, 100, 1, 0);
      paramsContainer.style.display = "flex";
      return;
    }

    if (opId === "contrast") {
      addSlider("alpha", isAr ? "مستوى التباين" : "Contrast level", 0.25, 3, 0.05, 1.25);
      paramsContainer.style.display = "flex";
      return;
    }

    if (opId === "flip") {
      addSelect("flipCode", isAr ? "اتجاه القلب" : "Mirror direction", [
        ["1", isAr ? "أفقي" : "Horizontal"],
        ["0", isAr ? "رأسي" : "Vertical"],
        ["-1", isAr ? "المحوران" : "Both axes"]
      ], "1");
      paramsContainer.style.display = "flex";
      return;
    }

    if (opId === "gaussian_blur") {
      addSlider("kernel", isAr ? "شدة التمويه · حجم المرشح" : "Blur strength · kernel size", 3, 15, 2, 5);
      paramsContainer.style.display = "flex";
      return;
    }

    if (opId === "canny_edge") {
      addSlider("threshold1", isAr ? "العتبة الدنيا" : "Lower threshold", 0, 499, 1, 80);
      addSlider("threshold2", isAr ? "العتبة العليا" : "Upper threshold", 1, 500, 1, 160);
      paramsContainer.style.display = "flex";
      return;
    }

    if (opId === "threshold_127" || opId === "threshold_100") {
      const defaultThresh = opId === "threshold_100" ? 100 : 127;
      activeParams.thresh = activeParams.thresh ?? defaultThresh;
      activeParams.maxval = activeParams.maxval ?? 255;
      activeParams.type = activeParams.type ?? "cv2.THRESH_BINARY";

      paramsBody.innerHTML = `
        <div class="param-control-row">
          <span class="param-label-text">${isAr ? "قيمة العتبة (Threshold)" : "Threshold Value"}: <strong id="val-thresh">${activeParams.thresh}</strong></span>
          <div class="param-slider-wrap">
            <input type="range" class="param-slider" id="input-thresh" min="0" max="255" value="${activeParams.thresh}">
            <input type="number" class="param-number-input" id="num-thresh" min="0" max="255" value="${activeParams.thresh}">
          </div>
        </div>
        <div class="param-control-row" style="margin-top:8px;">
          <span class="param-label-text">${isAr ? "القيمة القصوى (Max Value)" : "Max Value"}: <strong id="val-maxval">${activeParams.maxval}</strong></span>
          <div class="param-slider-wrap">
            <input type="range" class="param-slider" id="input-maxval" min="0" max="255" value="${activeParams.maxval}">
            <input type="number" class="param-number-input" id="num-maxval" min="0" max="255" value="${activeParams.maxval}">
          </div>
        </div>
        <div class="param-control-row" style="margin-top:8px;">
          <span class="param-label-text">${isAr ? "نوع العتبة (Type)" : "Threshold Type"}:</span>
          <select id="input-thresh-type" class="select-field" style="min-height:30px;font-size:10px;">
            <option value="cv2.THRESH_BINARY" ${activeParams.type === "cv2.THRESH_BINARY" ? "selected" : ""}>THRESH_BINARY</option>
            <option value="cv2.THRESH_BINARY_INV" ${activeParams.type === "cv2.THRESH_BINARY_INV" ? "selected" : ""}>THRESH_BINARY_INV</option>
            <option value="cv2.THRESH_TRUNC" ${activeParams.type === "cv2.THRESH_TRUNC" ? "selected" : ""}>THRESH_TRUNC</option>
            <option value="cv2.THRESH_TOZERO" ${activeParams.type === "cv2.THRESH_TOZERO" ? "selected" : ""}>THRESH_TOZERO</option>
          </select>
        </div>
      `;
      paramsContainer.style.display = "flex";

      const tRange = paramsBody.querySelector("#input-thresh");
      const tNum = paramsBody.querySelector("#num-thresh");
      const tDisp = paramsBody.querySelector("#val-thresh");
      const mRange = paramsBody.querySelector("#input-maxval");
      const mNum = paramsBody.querySelector("#num-maxval");
      const mDisp = paramsBody.querySelector("#val-maxval");
      const typeSelect = paramsBody.querySelector("#input-thresh-type");

      const onThreshChange = (val) => {
        const normalized = Math.min(255, Math.max(0, Math.round(Number(val) || 0)));
        activeParams.thresh = normalized;
        tRange.value = normalized;
        tNum.value = normalized;
        tDisp.textContent = normalized;
        updateCodeFromParams();
      };
      tRange.addEventListener("input", (e) => onThreshChange(e.target.value));
      tNum.addEventListener("change", (e) => onThreshChange(e.target.value));

      const onMaxChange = (val) => {
        const normalized = Math.min(255, Math.max(0, Math.round(Number(val) || 0)));
        activeParams.maxval = normalized;
        mRange.value = normalized;
        mNum.value = normalized;
        mDisp.textContent = normalized;
        updateCodeFromParams();
      };
      mRange.addEventListener("input", (e) => onMaxChange(e.target.value));
      mNum.addEventListener("change", (e) => onMaxChange(e.target.value));

      typeSelect.addEventListener("change", (e) => {
        activeParams.type = e.target.value;
        updateCodeFromParams();
      });
      return;
    }

    if (opId === "resize_300" || opId === "resize_150") {
      const defaultSize = opId === "resize_150" ? 150 : 300;
      activeParams.width = activeParams.width ?? defaultSize;
      activeParams.height = activeParams.height ?? defaultSize;

      paramsBody.innerHTML = `
        <div class="param-control-row">
          <span class="param-label-text">${isAr ? "العرض الجديد (Width)" : "New Width (px)"}</span>
          <input type="number" class="param-number-input" id="resize-w" min="1" max="2000" value="${activeParams.width}">
        </div>
        <div class="param-control-row" style="margin-top:8px;">
          <span class="param-label-text">${isAr ? "الارتفاع الجديد (Height)" : "New Height (px)"}</span>
          <input type="number" class="param-number-input" id="resize-h" min="1" max="2000" value="${activeParams.height}">
        </div>
      `;
      paramsContainer.style.display = "flex";

      const wInput = paramsBody.querySelector("#resize-w");
      const hInput = paramsBody.querySelector("#resize-h");
      const normalizeDimension = (raw) => {
        const value = Number(raw);
        return Number.isFinite(value) ? Math.min(2000, Math.max(1, Math.round(value))) : defaultSize;
      };
      wInput.addEventListener("change", (e) => {
        activeParams.width = normalizeDimension(e.target.value);
        wInput.value = activeParams.width;
        updateCodeFromParams();
      });
      hInput.addEventListener("change", (e) => {
        activeParams.height = normalizeDimension(e.target.value);
        hInput.value = activeParams.height;
        updateCodeFromParams();
      });
      return;
    }

    if (opId === "rotate_90_cw" || opId === "rotate_180") {
      activeParams.rotFlag = activeParams.rotFlag ?? (opId === "rotate_180" ? "cv2.ROTATE_180" : "cv2.ROTATE_90_CLOCKWISE");
      paramsBody.innerHTML = `
        <div class="param-control-row">
          <span class="param-label-text">${isAr ? "زاوية التدوير" : "Rotation Angle"}</span>
          <select id="rotate-select" class="select-field" style="min-height:30px;font-size:10px;">
            <option value="cv2.ROTATE_90_CLOCKWISE" ${activeParams.rotFlag === "cv2.ROTATE_90_CLOCKWISE" ? "selected" : ""}>${isAr ? "90° مع عقارب الساعة" : "90° Clockwise"}</option>
            <option value="cv2.ROTATE_180" ${activeParams.rotFlag === "cv2.ROTATE_180" ? "selected" : ""}>${isAr ? "180°" : "180°"}</option>
            <option value="cv2.ROTATE_90_COUNTERCLOCKWISE" ${activeParams.rotFlag === "cv2.ROTATE_90_COUNTERCLOCKWISE" ? "selected" : ""}>${isAr ? "90° عكس عقارب الساعة" : "90° Counter-Clockwise"}</option>
          </select>
        </div>
      `;
      paramsContainer.style.display = "flex";

      paramsBody.querySelector("#rotate-select").addEventListener("change", (e) => {
        activeParams.rotFlag = e.target.value;
        updateCodeFromParams();
      });
      return;
    }

    // Default: hide params if operation has no interactive parameters
    paramsContainer.style.display = "none";
  };

  const updateCodeFromParams = () => {
    const code = generateCode(state.selectedOperationId, activeParams);
    state.paramsByOperation[state.selectedOperationId] = { ...activeParams };
    state.modifiedOperationCode[state.selectedOperationId] = true;
    state.customCodeByOperation[state.selectedOperationId] = code;
    if (editableCode) editableCode.value = code;
    if (editableCode) editableCode.readOnly = false;
    if (btnExperimentCode) btnExperimentCode.hidden = true;
    if (modifiedPill) modifiedPill.classList.add("is-active");
    const operation = state.operations.find((item) => item.id === state.selectedOperationId);
    if (codeSource && operation) {
      codeSource.textContent = operation.workspaceOperation
        ? `${t("workspaceToolBadge")} · ${t("modifiedOperationCode")}`
        : `${operation.academic_source} · ${t("modifiedOperationCode")}`;
    }
  };

  const draw = () => {
    const isAr = getLanguage() === "ar";
    if (state.selected.length === 0) {
      if (thumbStrip) thumbStrip.innerHTML = "";
      if (origView) {
        origView.innerHTML = `${icon("image")}<span>${isAr ? "ارفع صورة لبدء العمل" : "Upload an image to start"}</span>`;
      }
      if (zoomOrigBtn) zoomOrigBtn.style.display = "none";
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
      if (editableCode) editableCode.value = "";
      if (editableCode) editableCode.readOnly = true;
      if (btnExperimentCode) btnExperimentCode.hidden = true;
      if (codeSource) codeSource.textContent = getLanguage() === "ar" ? "اختار عملية لعرض الكود" : "Choose an operation to view its source";
      if (codeExplanation) codeExplanation.textContent = getLanguage() === "ar" ? "سيظهر هنا المقتطف الفعلي من ملف المحاضر." : "The exact source excerpt will appear here.";
      if (explanationSteps) explanationSteps.replaceChildren();
      return;
    }
    const source = String(operation.source_code || "");
    if (sourceDetails) sourceDetails.hidden = !source;
    const customized = state.modifiedOperationCode[operation.id] === true;
    if (sourceSummary) {
      const sourceLabel = getLanguage() === "ar" ? "مقتطف المصدر الأصلي" : "Exact source excerpt";
      sourceSummary.textContent = `${sourceLabel}${operation.academic_source ? ` · ${operation.academic_source}` : ""}`;
    }
    if (codeSource) {
      const codeLabel = customized
        ? t("modifiedOperationCode")
        : (getLanguage() === "ar" ? "عملية مرتبطة بالمصدر" : "Source-backed operation");
      codeSource.textContent = operation.workspaceOperation
        ? `${getLanguage() === "ar" ? "أداة مساحة العمل" : "Workspace tool"} · ${customized ? codeLabel : (getLanguage() === "ar" ? "كود OpenCV مولّد" : "Generated OpenCV code")}`
        : `${operation.academic_source || ""} · ${codeLabel}`;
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

    activeParams = { ...(state.paramsByOperation[operation.id] || {}) };
    const generated = state.customCodeByOperation[operation.id] || generateCode(operation.id, activeParams) || source;
    const displayedCode = operation.workspaceOperation
      ? generated
      : (sessionNumber === "04" && customized ? generated : source);
    if (editableCode) {
      editableCode.value = displayedCode;
      editableCode.readOnly = !operation.workspaceOperation && (sessionNumber !== "04" || !customized);
    }
    if (btnExperimentCode) btnExperimentCode.hidden = operation.workspaceOperation || sessionNumber !== "04" || customized;
    if (codeElement) codeElement.textContent = source;
    if (modifiedPill) modifiedPill.classList.toggle("is-active", customized);
    if (errorAlert) errorAlert.classList.remove("is-visible");

    renderParamControls(operation.id);
    state.paramsByOperation[operation.id] = { ...activeParams };
  };

  const showCurrentOperation = (animate = false) => {
    const operation = state.operations.find((item) => item.id === state.selectedOperationId) || state.operations[0];
    if (operation && !state.selectedOperationId) state.selectedOperationId = operation.id;
    renderOperationCards();
    showCode(operation, animate);
  };

  const renderOutput = () => {
    const isAr = getLanguage() === "ar";
    const item = state.selected.find((candidate) => candidate.id === state.lastImageId);
    if (!state.lastPayload || !item) {
      if (procView) procView.innerHTML = `${icon("code")}<span>${isAr ? "اختر عملية واضغط تشغيل لعرض الناتج" : "Select operation and press Run"}</span>`;
      if (zoomProcBtn) zoomProcBtn.style.display = "none";
      if (procDims) procDims.textContent = "—";
      if (procChannels) procChannels.textContent = "—";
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
    } else if (payload.cmyk_values && procView) {
      procView.innerHTML = `
        <div class="cmyk-value-result" style="width:100%;min-height:auto;padding:12px;">
          <strong>${escapeHTML(label)}</strong>
          <div class="cmyk-values">${payload.cmyk_values.map((v, i) => `<span><small>${["C","M","Y","K"][i]}</small><b>${Number(v).toFixed(4)}</b></span>`).join("")}</div>
        </div>`;
      if (zoomProcBtn) zoomProcBtn.style.display = "none";
    }

    const outShape = payload.output?.shape || [];
    if (procDims) procDims.textContent = outShape.length ? `${outShape.join(" × ")} px` : "—";
    if (procChannels) procChannels.textContent = payload.output?.channels ? String(payload.output.channels) : "—";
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

  // Editor manual edit tracking
  editableCode?.addEventListener("input", () => {
    state.modifiedOperationCode[state.selectedOperationId] = true;
    state.customCodeByOperation[state.selectedOperationId] = editableCode.value;
    if (modifiedPill) modifiedPill.classList.add("is-active");
    if (errorAlert) errorAlert.classList.remove("is-visible");
    const operation = state.operations.find((item) => item.id === state.selectedOperationId);
    if (codeSource && operation) {
      codeSource.textContent = operation.workspaceOperation
        ? `${t("workspaceToolBadge")} · ${t("modifiedOperationCode")}`
        : `${operation.academic_source} · ${t("modifiedOperationCode")}`;
    }
  });

  btnExperimentCode?.addEventListener("click", () => {
    const operation = state.operations.find((item) => item.id === state.selectedOperationId);
    if (!operation || operation.workspaceOperation || sessionNumber !== "04") return;
    updateCodeFromParams();
    editableCode?.focus();
  });

  // Editor keyboard shortcut Ctrl+Enter to run
  editableCode?.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      runButton?.click();
    }
  });

  // Reset button
  btnResetCode?.addEventListener("click", () => {
    activeParams = {};
    state.paramsByOperation[state.selectedOperationId] = {};
    state.modifiedOperationCode[state.selectedOperationId] = false;
    delete state.customCodeByOperation[state.selectedOperationId];
    const curOp = state.operations.find((op) => op.id === state.selectedOperationId);
    showCode(curOp, false);
    if (errorAlert) errorAlert.classList.remove("is-visible");
    notify(getLanguage() === "ar" ? "تمت استعادة الكود الأصلي للعملية." : "Reset to default operation code.");
  });

  // Copy button
  btnCopyCode?.addEventListener("click", async () => {
    const text = editableCode?.value || "";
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
        ? `تم تحميل ${state.operations.filter((item) => !item.workspaceOperation).length} عملية أكاديمية و${workspaceOperations.length} أداة مساحة عمل.`
        : `${state.operations.filter((item) => !item.workspaceOperation).length} source-backed operations and ${workspaceOperations.length} workspace tools loaded.`;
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
            state.operations = [...payload.operations, ...workspaceOperations];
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
        ? `تم تحميل ${state.operations.filter((item) => !item.workspaceOperation).length} عملية أكاديمية و${workspaceOperations.length} أداة مساحة عمل.`
        : `${state.operations.filter((item) => !item.workspaceOperation).length} source-backed operations and ${workspaceOperations.length} workspace tools loaded.`;
      updateRunState();
    } catch (error) {
      state.operationsReady = false;
      if (runButton) runButton.disabled = true;
      status.textContent = getLanguage() === "ar"
        ? `تعذر تحميل العمليات: ${error.message}. تأكد من تشغيل FastAPI ومن سلامة ملف السكشن الأصلي.`
        : `Could not load operations: ${error.message}. Check FastAPI and the protected academic source file.`;
      operationCards.innerHTML = `<p class="operation-grid-message is-error">${escapeHTML(status.textContent)}</p>`;
    }
  };

  runButton?.addEventListener("click", async () => {
    const item = selectedItem();
    if (!item) {
      if (status) status.textContent = getLanguage() === "ar" ? "ارفع صورة واختارها أولًا." : "Upload and select an image first.";
      return;
    }
    if (!state.selectedOperationId) return;
    const selectedOperation = state.operations.find((operation) => operation.id === state.selectedOperationId);
    state.loading = true;
    updateRunState();
    const runLabel = root.querySelector("#lesson-run-label");
    const originalLabel = runLabel ? runLabel.textContent : (getLanguage() === "ar" ? "تشغيل / تحديث النتيجة" : "Run / Refresh Result");
    if (runLabel) runLabel.textContent = getLanguage() === "ar" ? "جارٍ التنفيذ…" : "Processing…";
    if (status) status.textContent = getLanguage() === "ar" ? `جارٍ تنفيذ العملية على FastAPI المحلي — Session ${sessionNumber}…` : `Processing on local FastAPI — Session ${sessionNumber}…`;
    if (errorAlert) errorAlert.classList.remove("is-visible");

    try {
      const form = new FormData();
      form.append("file", item.file, item.file.name);
      form.append("operation", state.selectedOperationId);

      const userCode = editableCode?.value?.trim();
      if (selectedOperation?.workspaceOperation && userCode) {
        form.append("code", userCode);
      } else if (sessionNumber === "04" && modifiedPill?.classList.contains("is-active") && userCode) {
        form.append("code", userCode);
      }

      const processUrl = selectedOperation?.workspaceOperation
        ? "/api/workspace/process"
        : `/api/sessions/${apiSession}/process`;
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
        if (runLabel) runLabel.textContent = originalLabel;
        updateRunState();
      } else {
        window.dispatchEvent(new Event("app:refresh-view"));
      }
    }
  });

  draw();
  if (state.operationsReady && state.operations.length) {
    state.selectedOperationId = state.selectedOperationId || state.operations[0].id;
    renderOperationCards();
    showCurrentOperation(false);
    updateRunState();
  }
  renderOutput();
  if (state.loading && runButton) {
    runButton.disabled = true;
    const runLabel = root.querySelector("#lesson-run-label");
    if (runLabel) runLabel.textContent = getLanguage() === "ar" ? "جارٍ التنفيذ…" : "Processing…";
  }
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
