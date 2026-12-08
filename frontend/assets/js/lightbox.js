// Reusable Image Viewer / Lightbox Component for Multimedia Lab
// Provides modal enlargement, zoom in/out, pan, reset, and keyboard controls.

let modal = null;
let imgElement = null;
let titleElement = null;
let infoElement = null;
let zoomLevelElement = null;
let currentZoom = 1;
let isPanning = false;
let startX = 0;
let startY = 0;
let translateX = 0;
let translateY = 0;
let previousActiveElement = null;

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 5.0;
const ZOOM_STEP = 0.25;

export function initLightbox() {
  if (document.getElementById("multimedia-lightbox")) {
    modal = document.getElementById("multimedia-lightbox");
    return;
  }

  const markup = `
    <div class="lightbox-modal" id="multimedia-lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" hidden>
      <div class="lightbox-backdrop" id="lightbox-backdrop"></div>
      <div class="lightbox-dialog" id="lightbox-dialog">
        <header class="lightbox-header">
          <div class="lightbox-title-wrap">
            <span class="lightbox-badge">ZOOM VIEWER</span>
            <h3 class="lightbox-title" id="lightbox-title">Image</h3>
          </div>
          <div class="lightbox-toolbar">
            <button type="button" class="lightbox-btn" id="lightbox-zoom-out" title="Zoom Out (-)" aria-label="Zoom out">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
            </button>
            <span class="lightbox-zoom-level" id="lightbox-zoom-level">100%</span>
            <button type="button" class="lightbox-btn" id="lightbox-zoom-in" title="Zoom In (+)" aria-label="Zoom in">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
            </button>
            <button type="button" class="lightbox-btn" id="lightbox-reset" title="Reset Zoom (0)" aria-label="Reset zoom">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            </button>
            <span class="lightbox-separator"></span>
            <button type="button" class="lightbox-btn lightbox-close-btn" id="lightbox-close" title="Close (Esc)" aria-label="Close viewer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </header>
        <div class="lightbox-viewport" id="lightbox-viewport">
          <div class="lightbox-canvas" id="lightbox-canvas">
            <img src="" alt="" class="lightbox-img" id="lightbox-image" draggable="false">
          </div>
        </div>
        <footer class="lightbox-footer">
          <span class="lightbox-info" id="lightbox-info"></span>
          <span class="lightbox-hint">Drag to pan · Scroll wheel or +/- to zoom · Esc to close</span>
        </footer>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML("beforeend", markup);
  modal = document.getElementById("multimedia-lightbox");
  imgElement = document.getElementById("lightbox-image");
  titleElement = document.getElementById("lightbox-title");
  infoElement = document.getElementById("lightbox-info");
  zoomLevelElement = document.getElementById("lightbox-zoom-level");

  // Event listeners
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  document.getElementById("lightbox-backdrop").addEventListener("click", closeLightbox);
  document.getElementById("lightbox-zoom-in").addEventListener("click", () => setZoom(currentZoom + ZOOM_STEP));
  document.getElementById("lightbox-zoom-out").addEventListener("click", () => setZoom(currentZoom - ZOOM_STEP));
  document.getElementById("lightbox-reset").addEventListener("click", resetTransform);

  const viewport = document.getElementById("lightbox-viewport");

  // Mouse wheel zoom
  viewport.addEventListener("wheel", (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
    setZoom(currentZoom + delta);
  }, { passive: false });

  // Pan dragging
  viewport.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return; // left click only
    isPanning = true;
    startX = e.clientX - translateX;
    startY = e.clientY - translateY;
    viewport.classList.add("is-panning");
  });

  window.addEventListener("mousemove", (e) => {
    if (!isPanning) return;
    translateX = e.clientX - startX;
    translateY = e.clientY - startY;
    applyTransform();
  });

  window.addEventListener("mouseup", () => {
    if (isPanning) {
      isPanning = false;
      viewport.classList.remove("is-panning");
    }
  });

  // Keyboard navigation
  window.addEventListener("keydown", (e) => {
    if (modal && !modal.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoom(currentZoom + ZOOM_STEP);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setZoom(currentZoom - ZOOM_STEP);
      } else if (e.key === "0" || e.key === "r" || e.key === "R") {
        e.preventDefault();
        resetTransform();
      }
    }
  });
}

function applyTransform() {
  if (!imgElement) return;
  imgElement.style.transform = `translate(${translateX}px, ${translateY}px) scale(${currentZoom})`;
  if (zoomLevelElement) {
    zoomLevelElement.textContent = `${Math.round(currentZoom * 100)}%`;
  }
}

function setZoom(newZoom) {
  currentZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(newZoom * 100) / 100));
  applyTransform();
}

function resetTransform() {
  currentZoom = 1;
  translateX = 0;
  translateY = 0;
  applyTransform();
}

export function openLightbox({ src, title = "Image Preview", alt = "", info = "" } = {}) {
  if (!modal) initLightbox();
  if (!src) return;

  previousActiveElement = document.activeElement;
  currentZoom = 1;
  translateX = 0;
  translateY = 0;

  imgElement.src = src;
  imgElement.alt = alt || title;
  titleElement.textContent = title;
  infoElement.textContent = info;
  applyTransform();

  modal.hidden = false;
  document.body.classList.add("lightbox-open");
  document.getElementById("lightbox-close")?.focus();
}

export function closeLightbox() {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove("lightbox-open");
  if (imgElement) imgElement.src = "";
  if (previousActiveElement && typeof previousActiveElement.focus === "function") {
    previousActiveElement.focus();
  }
}
