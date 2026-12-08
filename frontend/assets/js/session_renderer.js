/**
 * session_renderer.js — Generic session output renderer
 *
 * Renders any FastAPI /api/sessions/{n}/process response without being
 * hardcoded to a specific session number.  Sessions 04, 05 and 06 keep
 * their own specialist renderers in lessons.js; this module is used as
 * the fallback for every other session and as the primary renderer in the
 * Compare workspace.
 *
 * Result-type detection (in priority order):
 *   1. payload.result_type === "values"  → show numeric value table
 *   2. payload.result_type === "plot"    → show plot image
 *   3. payload.plot_base64 present       → show plot image
 *   4. payload.result_type === "image"   → show processed image
 *   5. payload.image_base64 present      → show processed image
 *   6. fallback                          → show summary only
 *
 * API contract assumptions (all fields optional/nullable):
 *   payload.operation_label   string
 *   payload.operation_label_ar string
 *   payload.academic_source   string
 *   payload.result_type       "image" | "plot" | "values"
 *   payload.image_base64      string (base64)
 *   payload.mime_type         string  (default "image/png")
 *   payload.plot_base64       string (base64)
 *   payload.plot_mime_type    string  (default "image/png")
 *   payload.cmyk_values       number[]  (C M Y K)
 *   payload.pixel_rgb         number[]  (R G B)
 *   payload.summary           object    (key→value metadata)
 *   payload.output            object    (alternative metadata source)
 *   payload.original          object    (original image metadata)
 *   payload.input_adapter_note string
 *
 *   item  — { url: string, file: { name: string } } | null
 *   lang  — "en" | "ar"
 */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
}

/** Format a metadata value for display. */
function formatMetaValue(value, lang) {
  if (Array.isArray(value)) return value.join(" · ");
  if (typeof value === "boolean") return value ? (lang === "ar" ? "نعم" : "Yes") : (lang === "ar" ? "لا" : "No");
  if (typeof value === "number") return value.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
  return String(value ?? "");
}

/** Render a metadata/summary table (up to maxRows rows). */
function renderSummaryTable(summary, lang, maxRows = 14) {
  const entries = Object.entries(summary ?? {}).slice(0, maxRows);
  if (!entries.length) return "";
  const rows = entries.map(([key, value]) => {
    const label = key.replaceAll("_", " ");
    const shown = formatMetaValue(value, lang);
    return `<div><span>${escapeHTML(label)}</span><code>${escapeHTML(shown)}</code></div>`;
  }).join("");
  return `<div class="processing-metadata">${rows}</div>`;
}

/**
 * Render the result visual area: image, plot, CMYK values, or generic values.
 * Returns an HTML string.
 */
function renderResultVisual(payload, lang) {
  const isAr = lang === "ar";
  const resultType = payload.result_type
    ?? (payload.plot_base64 ? "plot" : payload.image_base64 ? "image" : null);

  // --- Numeric values result (e.g. single-pixel CMYK from Session 06) --------
  if (resultType === "values" || (!resultType && Array.isArray(payload.cmyk_values))) {
    const labels = Array.isArray(payload.cmyk_values) && payload.cmyk_values.length === 4
      ? ["C", "M", "Y", "K"]
      : null;
    const values = payload.cmyk_values ?? payload.output_values ?? [];
    const valueItems = Array.isArray(values)
      ? values.map((v, i) =>
          `<span><small>${escapeHTML(labels?.[i] ?? String(i))}</small><b>${Number(v).toFixed(6)}</b></span>`
        ).join("")
      : "";
    const pixelNote = Array.isArray(payload.pixel_rgb)
      ? `<p>${isAr ? `قيم البكسل RGB: ${payload.pixel_rgb.join(" · ")}` : `RGB pixel: ${payload.pixel_rgb.join(" · ")}`}</p>`
      : "";
    const heading = isAr ? "ناتج العملية" : "Operation result";
    return `<div class="cmyk-value-result"><strong>${escapeHTML(payload.operation_label || heading)}</strong><div class="cmyk-values">${valueItems}</div>${pixelNote}</div>`;
  }

  // --- Plot result (histogram, CMYK separations, etc.) -----------------------
  if (resultType === "plot" && payload.plot_base64) {
    const caption = isAr ? "المخطط البياني الناتج" : "Generated plot";
    const src = `data:${escapeHTML(payload.plot_mime_type || "image/png")};base64,${payload.plot_base64}`;
    return `<figure class="image-zoom-container"><img src="${src}" alt="${escapeHTML(caption)}"><button type="button" class="image-zoom-btn" data-lightbox-src="${src}" data-lightbox-title="${escapeHTML(caption)}" aria-label="${isAr ? "تكبير" : "Zoom"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span>${isAr ? "تكبير" : "Zoom"}</span></button><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
  }

  // --- Image result (grayscale, threshold, CMY image, etc.) ------------------
  if (resultType === "image" && payload.image_base64) {
    const caption = isAr ? "الناتج المعالج" : "Processed output";
    const src = `data:${escapeHTML(payload.mime_type || "image/png")};base64,${payload.image_base64}`;
    return `<figure class="image-zoom-container"><img src="${src}" alt="${escapeHTML(caption)}"><button type="button" class="image-zoom-btn" data-lightbox-src="${src}" data-lightbox-title="${escapeHTML(caption)}" aria-label="${isAr ? "تكبير" : "Zoom"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span>${isAr ? "تكبير" : "Zoom"}</span></button><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
  }

  // --- Fallback: infer from presence of base64 fields (no result_type set) ---
  if (payload.plot_base64) {
    const caption = isAr ? "المخطط البياني الناتج" : "Generated plot";
    const src = `data:${escapeHTML(payload.plot_mime_type || "image/png")};base64,${payload.plot_base64}`;
    return `<figure class="image-zoom-container"><img src="${src}" alt="${escapeHTML(caption)}"><button type="button" class="image-zoom-btn" data-lightbox-src="${src}" data-lightbox-title="${escapeHTML(caption)}" aria-label="${isAr ? "تكبير" : "Zoom"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span>${isAr ? "تكبير" : "Zoom"}</span></button><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
  }
  if (payload.image_base64) {
    const caption = isAr ? "الناتج المعالج" : "Processed output";
    const src = `data:${escapeHTML(payload.mime_type || "image/png")};base64,${payload.image_base64}`;
    return `<figure class="image-zoom-container"><img src="${src}" alt="${escapeHTML(caption)}"><button type="button" class="image-zoom-btn" data-lightbox-src="${src}" data-lightbox-title="${escapeHTML(caption)}" aria-label="${isAr ? "تكبير" : "Zoom"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span>${isAr ? "تكبير" : "Zoom"}</span></button><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
  }

  return ""; // nothing to show
}

/**
 * renderGenericSessionOutput(payload, item, lang)
 *
 * Public API — the single function callers should use.
 *
 * @param {object}      payload  Response from /api/sessions/{n}/process
 * @param {object|null} item     Uploaded image object { url, file }
 * @param {string}      lang     "en" or "ar"
 * @returns {string}             HTML string ready for innerHTML assignment
 */
export function renderGenericSessionOutput(payload, item, lang) {
  if (!payload) return "";
  const isAr = lang === "ar";

  // --- Header (operation label + source reference) ---------------------------
  const operationLabel = isAr
    ? (payload.operation_label_ar || payload.operation_label || "")
    : (payload.operation_label || "");
  const header = `<div class="processing-result-head">
    <strong>${escapeHTML(operationLabel || (isAr ? "نتيجة العملية" : "Operation result"))}</strong>
    <span>${escapeHTML(payload.academic_source || "")}</span>
  </div>`;

  // --- Original image --------------------------------------------------------
  const originalCaption = isAr ? "الصورة الأصلية" : "Original image";
  const originalFigure = item
    ? `<figure class="image-zoom-container"><img src="${item.url}" alt="${escapeHTML(originalCaption)}"><button type="button" class="image-zoom-btn" data-lightbox-src="${item.url}" data-lightbox-title="${escapeHTML(originalCaption)}" aria-label="${isAr ? "تكبير" : "Zoom"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span>${isAr ? "تكبير" : "Zoom"}</span></button><figcaption>${escapeHTML(originalCaption)}</figcaption></figure>`
    : "";

  // --- Result visual ---------------------------------------------------------
  const resultVisual = renderResultVisual(payload, lang);

  // --- Image grid (original + result side by side) ---------------------------
  const imageGrid = (originalFigure || resultVisual)
    ? `<div class="processing-image-grid">${originalFigure}${resultVisual}</div>`
    : "";

  // --- Summary metadata ------------------------------------------------------
  const summary = payload.summary ?? payload.output ?? {};
  const summaryHTML = renderSummaryTable(summary, lang);

  // --- Adapter note (e.g. grayscale normalisation warning) -------------------
  const note = payload.input_adapter_note
    ? `<p class="notice-inline">${escapeHTML(payload.input_adapter_note)}</p>`
    : "";

  return `${header}${imageGrid}${summaryHTML}${note}`;
}

/**
 * canRenderGeneric(payload)
 *
 * Returns true when renderGenericSessionOutput can produce meaningful output
 * from the given payload.  Callers may use this to decide whether to fall
 * back to a raw JSON dump instead.
 */
export function canRenderGeneric(payload) {
  if (!payload || typeof payload !== "object") return false;
  return !!(
    payload.image_base64 ||
    payload.plot_base64 ||
    payload.cmyk_values ||
    payload.output_values ||
    payload.result_type ||
    Object.keys(payload.summary ?? payload.output ?? {}).length > 0
  );
}
