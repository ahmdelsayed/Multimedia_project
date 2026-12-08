import { lessons } from "./lessons.js";
import { t, getLanguage } from "./localization.js";
import { renderGenericSessionOutput } from "./session_renderer.js";

const MAX_PANELS = 4;
const MAX_IMAGES = 5;
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 20_000_000;
let nextPanelId = 2;
let nextImageId = 1;
let panels = [createPanel("panel-1")];
let compareImages = [];
let draggingPanelId = null;

function createPanel(id) {
  return {
    id,
    sessionNumber: "04",
    selectedImageId: null,
    selectedOperationId: null,
    operations: [],
    operationsReady: false,
    operationsLoading: false,
    operationsPromise: null,
    result: null,
    resultImageId: null,
    resultOperationId: null,
    loading: false,
    status: "",
    error: ""
  };
}

function operationIcon(operation) {
  const id = operation.id.toLowerCase();
  if (id.includes("histogram") || id.includes("bins") || id.includes("total") || id.includes("masked") || id.includes("top_half") || ["matplotlib_gray", "manual_gray", "opencv_gray", "opencv_color"].includes(id)) return "chart";
  if (id.includes("gray")) return "grayscale";
  if (id.includes("threshold")) return "threshold";
  if (id.includes("resize")) return "resize";
  if (id.includes("rotate")) return "rotate";
  if (id.includes("cmy") || id.includes("rgb") || id.includes("color")) return "palette";
  return "layers";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>\"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

function icon(name) {
  const paths = {
    grip: '<path d="M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01" stroke-width="3"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    plus: '<path d="M12 5v14m-7-7h14"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
    play: '<path d="m8 5 12 7-12 7V5Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    grayscale: '<path d="M12 3a9 9 0 1 0 0 18V3Z"/><circle cx="12" cy="12" r="9"/>',
    threshold: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4v16"/>',
    resize: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>',
    rotate: '<path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 1-2-5l3 5"/>',
    chart: '<path d="M4 19V5m0 14h17"/><path d="M8 16v-5m5 5V7m5 9v-8"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a1.8 1.8 0 0 0 1.3-3.1 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3c0-4.9-4-8.8-9-8.8Z"/><circle cx="7.5" cy="11" r=".8"/><circle cx="10" cy="7.5" r=".8"/><circle cx="15" cy="8" r=".8"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.image}</svg>`;
}

function supportedLessons() {
  // Include all lessons that have a source file and are not reserved placeholders.
  // Sessions 04/05/06 are always supported; future sessions with a live backend
  // endpoint are automatically included once the API accepts them.
  return lessons.filter((lesson) => lesson.sourcePresent && !lesson.reserved);
}

function sessionLabel(lesson) {
  const label = lesson.titleKey ? t(lesson.titleKey) : lesson.title;
  return `${lesson.learningLabel || `L${lesson.number}`} · Session ${String(lesson.number).padStart(2, "0")} · ${label}`;
}

function imageById(id) {
  return compareImages.find((image) => image.id === id) || null;
}

function fileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderImageLibrary() {
  if (!compareImages.length) {
    return `<p class="muted-copy compare-empty-library">${t("compareNoImagesYet")}</p>`;
  }
  return `<div class="compare-image-library">${compareImages.map((image) => `
    <article class="compare-image-chip image-zoom-container" data-image-id="${image.id}">
      <img src="${image.url}" alt="${escapeHTML(image.file.name)}">
      <span title="${escapeHTML(image.file.name)}">${escapeHTML(image.file.name)}</span>
      <small>${image.width} × ${image.height} · ${fileSize(image.file.size)}</small>
      <button type="button" class="image-zoom-btn" style="position:absolute;top:6px;inset-inline-start:6px;padding:3px 6px;font-size:9px;" data-lightbox-src="${image.url}" data-lightbox-title="${escapeHTML(image.file.name)}" aria-label="Zoom">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:11px;height:11px;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
      </button>
      <button type="button" data-remove-compare-image="${image.id}" aria-label="${t("compareRemoveImage")}">${icon("close")}</button>
    </article>`).join("")}</div>`;
}

function renderPanelOutput(panel) {
  if (panel.loading && !panel.result) return `<div class="compare-panel-message is-loading"><span class="compare-spinner"></span>${t("compareRunning")}</div>`;
  const errorMarkup = panel.error ? `<div class="compare-panel-message is-error" role="alert">${escapeHTML(panel.error)}</div>` : "";
  if (!panel.result) return errorMarkup || `<div class="compare-panel-message">${t("compareNoOutput")}</div>`;

  const image = imageById(panel.resultImageId);
  const payload = panel.result;
  const lang = getLanguage();

  // Use the generic renderer for all panels — it handles image, plot and
  // values result types and displays original + result side by side.
  // The compare-specific wrapper (progress markup + error) is kept here.
  const operation = panel.operations.find((item) => item.id === panel.resultOperationId);
  const translatedPayload = {
    ...payload,
    operation_label: lang === "ar"
      ? (operation?.label_ar || operation?.label || payload.operation_label || "")
      : (operation?.label || payload.operation_label || "")
  };
  const progressMarkup = panel.loading ? `<div class="compare-panel-message is-loading"><span class="compare-spinner"></span>${t("compareRunning")}</div>` : "";
  return `${progressMarkup}${errorMarkup}${renderGenericSessionOutput(translatedPayload, image, lang)}`;
}

function renderPanel(panel, index, available) {
  const currentImage = imageById(panel.selectedImageId);
  const options = available.map((lesson) => {
    const number = String(lesson.number).padStart(2, "0");
    return `<option value="${number}" ${panel.sessionNumber === number ? "selected" : ""}>${escapeHTML(sessionLabel(lesson))}</option>`;
  }).join("");
  const imageOptions = compareImages.map((image) => `<option value="${image.id}" ${panel.selectedImageId === image.id ? "selected" : ""}>${escapeHTML(image.file.name)}</option>`).join("");
  const selectedOperation = panel.operations.find((operation) => operation.id === panel.selectedOperationId);
  const runDisabled = !currentImage || !panel.operationsReady || !panel.selectedOperationId || panel.loading;
  const status = panel.status || (panel.operationsLoading ? t("compareLoadingOperations") : t("compareReady"));

  return `<article class="compare-panel" draggable="true" data-panel-id="${panel.id}">
    <header class="compare-panel-head">
      <div class="panel-title-wrap"><span class="drag-handle" title="${t("dragToReorder")}">${icon("grip")}</span><strong>${t("panelLabel")} ${String(index + 1).padStart(2, "0")}</strong></div>
      ${panels.length > 1 ? `<button type="button" data-remove-panel="${panel.id}" aria-label="${t("removePanel")}">${icon("close")}</button>` : "<span></span>"}
    </header>
    <div class="compare-panel-body">
      <label class="mini-label" for="compare-session-${panel.id}">${t("compareSession")}</label>
      <select class="select-field" id="compare-session-${panel.id}" data-panel-session="${panel.id}">${options}</select>
      <label class="mini-label" for="compare-image-${panel.id}">${t("compareImage")}</label>
      <select class="select-field" id="compare-image-${panel.id}" data-panel-image="${panel.id}" ${compareImages.length ? "" : "disabled"}>
        <option value="">${t("compareChooseImage")}</option>${imageOptions}
      </select>
      <span class="mini-label">${t("compareOperation")}</span>
      <div class="compare-operation-grid" role="group" aria-label="${t("compareOperation")}">
        ${panel.operationsReady ? panel.operations.map((operation) => {
          const label = getLanguage() === "ar" ? operation.label_ar || operation.label : operation.label;
          const selected = panel.selectedOperationId === operation.id;
          return `<button type="button" class="compare-operation-card${selected ? " is-selected" : ""}" data-panel-operation="${panel.id}" data-operation-id="${escapeHTML(operation.id)}" aria-pressed="${selected}">
            <span class="compare-operation-icon">${icon(operationIcon(operation))}</span>
            <span class="compare-operation-copy"><strong>${escapeHTML(label)}</strong><small>${escapeHTML(operation.academic_source)}</small></span>
            <span class="compare-operation-check">${icon("check")}</span>
          </button>`;
        }).join("") : `<p class="compare-operation-message">${escapeHTML(status)}</p>`}
      </div>
      ${selectedOperation ? `<details class="compare-code-details"><summary>${t("compareSourceCode")} · ${escapeHTML(selectedOperation.academic_source)}</summary><pre dir="ltr"><code>${escapeHTML(selectedOperation.source_code || "")}</code></pre></details>` : ""}
      <button class="button button-primary compare-run-button" type="button" data-run-panel="${panel.id}" ${runDisabled ? "disabled" : ""}>${icon("play")} ${panel.loading ? t("compareRunning") : t("compareRun")}</button>
      <p class="compare-panel-status" role="status">${escapeHTML(status)}</p>
      <div class="compare-panel-output" data-panel-output="${panel.id}">${renderPanelOutput(panel)}</div>
      <div class="compare-panel-foot"><span>${t("panelStatusConnected")}</span><span>${t("dragToReorder")}</span></div>
    </div>
  </article>`;
}

export function renderCompareWorkspace() {
  const available = supportedLessons();
  const columns = Math.max(1, Math.min(MAX_PANELS, panels.length));
  return `<section class="compare-upload-section surface-card">
      <div class="surface-card-header"><div><h2>${t("compareUploadTitle")}</h2><p>${t("compareUploadDescription")}</p></div><span class="lesson-number">${compareImages.length}/${MAX_IMAGES}</span></div>
      <div class="surface-card-body">
        <label class="upload-zone compare-upload-zone" id="compare-upload-zone" for="compare-images-input">
          <input class="file-input-hidden" id="compare-images-input" type="file" accept="image/png,image/jpeg,image/webp" multiple>
          <span class="upload-icon">${icon("upload")}</span><strong>${t("compareUploadPrompt")}</strong><p>${t("compareUploadTypes")}</p>
        </label>
        ${renderImageLibrary()}
      </div>
    </section>
    <div class="compare-toolbar"><span class="compare-count">${panels.length}/${MAX_PANELS} · ${t("panelLimit")}</span><button class="button button-primary" id="add-compare-panel" type="button" ${panels.length >= MAX_PANELS ? "disabled" : ""}>${icon("plus")} ${t("addPanel")}</button></div>
    <div class="compare-grid" style="--panel-columns:${columns}">${panels.map((panel, index) => renderPanel(panel, index, available)).join("")}</div>`;
}

async function addFiles(files, notify, draw) {
  for (const file of Array.from(files || [])) {
    if (compareImages.length >= MAX_IMAGES) { notify(t("imageLimitReached"), true); break; }
    const extension = `.${String(file.name || "").split(".").pop().toLowerCase()}`;
    const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
    const allowedExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"]);
    if (!allowedTypes.has(file.type) && !allowedExtensions.has(extension)) { notify(t("invalidImage"), true); continue; }
    if (!file.size || file.size > MAX_FILE_BYTES) { notify(t("compareFileSizeError"), true); continue; }
    const url = URL.createObjectURL(file);
    const dimensions = await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight, ok: true });
      image.onerror = () => resolve({ ok: false });
      image.src = url;
    });
    if (!dimensions.ok || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS) {
      URL.revokeObjectURL(url); notify(t("imageLoadError"), true); continue;
    }
    const id = `compare-image-${nextImageId++}`;
    compareImages.push({ id, file, url, width: dimensions.width, height: dimensions.height });
    if (panels[0] && !panels[0].selectedImageId) panels[0].selectedImageId = id;
  }
  draw();
}

async function loadOperations(panel, draw, isActive) {
  if (!panel || panel.operationsLoading || panel.operationsReady) return;
  panel.operationsLoading = true;
  panel.error = "";
  panel.status = t("compareLoadingOperations");
  draw();
  try {
    const session = String(panel.sessionNumber).padStart(2, "0");
    const response = await fetch(`/api/sessions/${session}/operations`, { headers: { Accept: "application/json" }, cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);
    if (!Array.isArray(payload.operations) || !payload.operations.length) throw new Error(t("compareNoOperations"));
    panel.operations = payload.operations;
    panel.operationsReady = true;
    panel.selectedOperationId = panel.operations[0].id;
    panel.status = t("compareReady");
  } catch (error) {
    panel.operationsReady = false;
    panel.error = error.message || t("compareLoadError");
    panel.status = t("compareLoadError");
  } finally {
    panel.operationsLoading = false;
    panel.operationsPromise = null;
    if (isActive()) draw();
  }
}

async function runPanel(panel, notify, draw) {
  if (panel.loading) return;
  const image = imageById(panel.selectedImageId);
  if (!image || !panel.selectedOperationId) {
    panel.error = t("compareNeedImageAndOperation");
    draw();
    return;
  }
  panel.loading = true;
  panel.error = "";
  panel.status = t("compareRunning");
  draw();
  try {
    const session = String(panel.sessionNumber).padStart(2, "0");
    const form = new FormData();
    form.append("file", image.file, image.file.name);
    form.append("operation", panel.selectedOperationId);
    const response = await fetch(`/api/sessions/${session}/process`, { method: "POST", body: form });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.detail || `HTTP ${response.status}`);
    panel.result = payload;
    panel.resultImageId = image.id;
    panel.resultOperationId = panel.selectedOperationId;
    panel.status = t("compareComplete");
    notify(t("compareComplete"));
  } catch (error) {
    panel.error = error.message || t("compareRunError");
    panel.status = t("compareRunError");
    notify(panel.error, true);
  } finally {
    panel.loading = false;
    draw();
  }
}

export function bindCompareWorkspace(root, notify) {
  const controller = new AbortController();
  const { signal } = controller;
  let active = true;
  const draw = () => { if (active) root.innerHTML = renderCompareWorkspace(); };
  const panelById = (id) => panels.find((panel) => panel.id === id);


  root.addEventListener("dragover", (event) => {
    const zone = event.target.closest("#compare-upload-zone");
    if (!zone || !event.dataTransfer?.types?.includes("Files")) return;
    event.preventDefault();
    zone.classList.add("drag-over");
  }, { signal });
  root.addEventListener("dragleave", (event) => {
    const zone = event.target.closest("#compare-upload-zone");
    if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("drag-over");
  }, { signal });
  root.addEventListener("drop", async (event) => {
    const zone = event.target.closest("#compare-upload-zone");
    if (!zone || !event.dataTransfer?.files?.length) return;
    event.preventDefault();
    zone.classList.remove("drag-over");
    await addFiles(event.dataTransfer.files, notify, draw);
  }, { signal });

  root.addEventListener("change", async (event) => {
    const target = event.target;
    if (target.id === "compare-images-input") {
      await addFiles(target.files, notify, draw);
      target.value = "";
      return;
    }
    if (target.matches("[data-panel-session]")) {
      const panel = panelById(target.dataset.panelSession);
      if (!panel) return;
      panel.sessionNumber = target.value;
      panel.operations = [];
      panel.operationsReady = false;
      panel.operationsPromise = null;
      panel.selectedOperationId = null;
      panel.result = null;
      panel.resultImageId = null;
      panel.error = "";
      panel.status = t("compareLoadingOperations");
      draw();
      await loadOperations(panel, draw, () => active && panels.includes(panel));
      return;
    }
    if (target.matches("[data-panel-image]")) {
      const panel = panelById(target.dataset.panelImage);
      if (!panel) return;
      panel.selectedImageId = target.value || null;
      panel.result = null;
      panel.resultImageId = null;
      panel.error = "";
      panel.status = t("compareReady");
      draw();
      return;
    }
  }, { signal });

  root.addEventListener("click", async (event) => {
    const operationCard = event.target.closest("[data-panel-operation]");
    if (operationCard) {
      const panel = panelById(operationCard.dataset.panelOperation);
      if (!panel) return;
      panel.selectedOperationId = operationCard.dataset.operationId || null;
      panel.result = null;
      panel.error = "";
      panel.status = t("compareReady");
      draw();
      return;
    }

    const removeImage = event.target.closest("[data-remove-compare-image]");
    if (removeImage) {
      const id = removeImage.dataset.removeCompareImage;
      const imageIndex = compareImages.findIndex((image) => image.id === id);
      if (imageIndex >= 0) {
        URL.revokeObjectURL(compareImages[imageIndex].url);
        compareImages.splice(imageIndex, 1);
        panels.forEach((panel) => {
          if (panel.selectedImageId === id) panel.selectedImageId = null;
          if (panel.resultImageId === id) { panel.result = null; panel.resultImageId = null; }
        });
        draw();
      }
      return;
    }
    if (event.target.closest("#add-compare-panel")) {
      if (panels.length >= MAX_PANELS) { notify(t("panelLimitReached"), true); return; }
      const panel = createPanel(`panel-${nextPanelId++}`);
      panels.push(panel);
      draw();
      await loadOperations(panel, draw, () => active && panels.includes(panel));
      notify(t("panelAdded"));
      return;
    }
    const removePanel = event.target.closest("[data-remove-panel]");
    if (removePanel) {
      const id = removePanel.dataset.removePanel;
      panels = panels.filter((panel) => panel.id !== id);
      draw();
      notify(t("panelRemoved"));
      return;
    }
    const runButton = event.target.closest("[data-run-panel]");
    if (runButton) {
      const panel = panelById(runButton.dataset.runPanel);
      if (panel) await runPanel(panel, notify, draw);
    }
  }, { signal });

  root.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".compare-panel[data-panel-id]");
    if (!card) return;
    draggingPanelId = card.dataset.panelId;
    card.classList.add("dragging");
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", draggingPanelId);
    }
  }, { signal });
  root.addEventListener("dragover", (event) => {
    const card = event.target.closest(".compare-panel[data-panel-id]");
    if (!card || !draggingPanelId) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    card.classList.toggle("drag-target", card.dataset.panelId !== draggingPanelId);
  }, { signal });
  root.addEventListener("drop", (event) => {
    if (event.target.closest("#compare-upload-zone")) return;
    const card = event.target.closest(".compare-panel[data-panel-id]");
    if (!card || !draggingPanelId) return;
    event.preventDefault();
    const fromIndex = panels.findIndex((panel) => panel.id === draggingPanelId);
    const toIndex = panels.findIndex((panel) => panel.id === card.dataset.panelId);
    if (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex) {
      const [moved] = panels.splice(fromIndex, 1);
      panels.splice(toIndex, 0, moved);
    }
    draggingPanelId = null;
    draw();
  }, { signal });
  root.addEventListener("dragend", () => {
    draggingPanelId = null;
    root.querySelectorAll(".compare-panel").forEach((card) => card.classList.remove("dragging", "drag-target"));
  }, { signal });

  draw();
  panels.forEach((panel) => { if (!panel.operationsReady && !panel.operationsLoading) loadOperations(panel, draw, () => active && panels.includes(panel)); });
  return () => { active = false; controller.abort(); };
}
