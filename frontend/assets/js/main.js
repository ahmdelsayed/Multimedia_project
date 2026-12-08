import { getCurrentRoute, onRouteChange } from "./router.js";
import { getLanguage, setLanguage, toggleLanguage, t } from "./localization.js";
import { lessons, renderHome, renderLessons, renderLessonDetail, bindLessonUploader } from "./lessons.js";
import { bindCompareWorkspace } from "./compare.js";
import { renderCompiler } from "./compiler.js";
import { refreshLessons } from "./lessons.js";
import { initLightbox, openLightbox } from "./lightbox.js";

const appView = document.getElementById("app-view");
const breadcrumbs = document.getElementById("breadcrumbs");
let cleanupCurrentView = null;
let backendConnected = false;
let backendVersion = "";

const icons = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h7"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
};

function installIcons(scope = document) {
  scope.querySelectorAll("[data-icon]").forEach((element) => {
    const name = element.dataset.icon;
    if (!icons[name]) return;
    element.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  });
}

function notify(message, isError = false) {
  const region = document.getElementById("toast-region");
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " toast-error" : ""}`;
  toast.textContent = message;
  region.append(toast);
  window.setTimeout(() => toast.remove(), 3200);
}

function updateNavigation(route) {
  document.querySelectorAll("[data-route]").forEach((link) => {
    const active = link.dataset.lessonId
      ? route.name === "lesson" && link.dataset.lessonId === route.params[0]
      : link.dataset.route === route.name || (route.name === "lesson" && link.dataset.route === "lessons");
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function setLessonMenuExpanded(expanded) {
  const toggle = document.getElementById("lesson-nav-toggle");
  const submenu = document.getElementById("lesson-subnav");
  toggle.setAttribute("aria-expanded", String(expanded));
  submenu.hidden = !expanded;
  updateLessonMenuLabel();
}

function updateLessonMenuLabel() {
  const toggle = document.getElementById("lesson-nav-toggle");
  const expanded = toggle.getAttribute("aria-expanded") === "true";
  const label = t(expanded ? "collapseLessons" : "expandLessons");
  toggle.setAttribute("aria-label", label);
  toggle.title = label;
}

function updateBreadcrumbs(route, lesson) {
  const labels = {
    home: t("navHome"), lessons: t("navLessons"),
    compiler: t("navCompiler"), lesson: lesson ? (lesson.titleKey ? t(lesson.titleKey) : lesson.title) : t("navLessons")
  };
  const label = labels[route.name] || t("notFound");
  const safeLabel = String(label ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  breadcrumbs.innerHTML = route.name === "home"
    ? `<span class="crumb-current">${t("breadcrumbHome")}</span>`
    : `<a href="#/home">${t("breadcrumbHome")}</a><span class="crumb-separator">/</span><span class="crumb-current">${safeLabel}</span>`;
}

function renderCurrentRoute() {
  const route = getCurrentRoute();
  if (route.name === "compare") {
    window.location.hash = "#/lessons";
    return;
  }
  if (cleanupCurrentView) { cleanupCurrentView(); cleanupCurrentView = null; }
  const lesson = route.name === "lesson" ? lessons.find((item) => item.id === route.params[0]) : null;
  updateNavigation(route);
  if (route.name === "lesson") setLessonMenuExpanded(true);
  else updateLessonMenuLabel();
  updateBreadcrumbs(route, lesson);

  switch (route.name) {
    case "home": appView.innerHTML = renderHome(); break;
    case "lessons": appView.innerHTML = renderLessons(); break;
    case "lesson": {
      const markup = renderLessonDetail(route.params[0]);
      appView.innerHTML = markup || `<div class="pending-panel"><div><h2>${t("notFound")}</h2><p>${t("notFoundDescription")}</p><a class="button button-primary" href="#/lessons">${t("backToLessons")}</a></div></div>`;
      if (markup) {
        const cleanupLessonWorkspace = bindLessonUploader(appView, notify);
        const compareWorkspace = appView.querySelector("#lesson-compare-workspace");
        const cleanupCompareWorkspace = bindCompareWorkspace(compareWorkspace, notify);
        cleanupCurrentView = () => {
          cleanupLessonWorkspace();
          cleanupCompareWorkspace();
        };
      }
      break;
    }
    case "compiler": appView.innerHTML = renderCompiler(); break;
    default:
      appView.innerHTML = `<div class="pending-panel"><div><h2>${t("notFound")}</h2><p>${t("notFoundDescription")}</p><a class="button button-primary" href="#/home">${t("returnHome")}</a></div></div>`;
  }
  closeMobileNavigation();
}

function openMobileNavigation() {
  document.body.classList.add("sidebar-open");
  document.getElementById("mobile-menu-button")?.setAttribute("aria-expanded", "true");
}
function closeMobileNavigation() {
  document.body.classList.remove("sidebar-open");
  document.getElementById("mobile-menu-button")?.setAttribute("aria-expanded", "false");
}

function updateNavigationCounts() {
  const lessonCountElement = document.getElementById("lesson-nav-count");
  if (lessonCountElement) {
    const lessonCount = lessons.filter((lesson) => lesson.sourcePresent && !lesson.reserved).length;
    lessonCountElement.textContent = String(lessonCount).padStart(2, "0");
  }
}

function updateRuntimeIndicators() {
  const apiIndicator = document.getElementById("api-indicator");
  const apiLabel = document.getElementById("api-indicator-label");
  const runtimeIndicator = document.getElementById("runtime-indicator");
  const runtimeLabel = document.getElementById("runtime-indicator-label");
  if (apiLabel) apiLabel.textContent = backendConnected ? `${t("apiConnected")} · v${backendVersion || "?"}` : t("previewOnly");
  if (runtimeLabel) runtimeLabel.textContent = backendConnected ? t("localApi") : t("localPreview");
  apiIndicator?.querySelector(".status-dot")?.classList.toggle("status-dot-warn", !backendConnected);
  runtimeIndicator?.querySelector(".status-dot")?.classList.toggle("status-dot-warn", !backendConnected);
  if (apiIndicator) apiIndicator.title = backendConnected ? `FastAPI is responding on this device · version ${backendVersion || "unknown"}` : "Run the local startup script to enable image processing";
}

async function detectBackend() {
  try {
    const response = await fetch("/api/health", { headers: { Accept: "application/json" }, cache: "no-store" });
    const data = response.ok ? await response.json() : null;
    backendConnected = response.ok && data?.status === "ok";
    backendVersion = backendConnected ? String(data.version || "") : "";
  } catch {
    backendConnected = false;
  }
  updateRuntimeIndicators();
}

function handleLanguageToggle() {
  toggleLanguage();
  updateRuntimeIndicators();
  renderCurrentRoute();
}

document.getElementById("language-toggle").addEventListener("click", handleLanguageToggle);
document.getElementById("lesson-nav-toggle").addEventListener("click", () => {
  const expanded = document.getElementById("lesson-nav-toggle").getAttribute("aria-expanded") === "true";
  setLessonMenuExpanded(!expanded);
});
document.getElementById("mobile-menu-button").addEventListener("click", () => {
  if (document.body.classList.contains("sidebar-open")) closeMobileNavigation();
  else openMobileNavigation();
});
document.getElementById("mobile-scrim").addEventListener("click", closeMobileNavigation);
window.addEventListener("app:refresh-view", renderCurrentRoute);
onRouteChange(renderCurrentRoute);

// Initialize Lightbox Image Viewer & Global Click Handler
initLightbox();
document.addEventListener("click", (e) => {
  const btn = e.target.closest(".image-zoom-btn, [data-lightbox-src]");
  if (!btn) return;
  const src = btn.dataset.lightboxSrc || btn.closest(".image-zoom-container, figure, article")?.querySelector("img")?.src;
  const title = btn.dataset.lightboxTitle || btn.closest(".image-zoom-container, figure, article")?.querySelector("figcaption, strong, h3")?.textContent || "Image Preview";
  if (src) {
    e.preventDefault();
    openLightbox({ src, title });
  }
});

setLanguage(getLanguage());
installIcons();
updateNavigationCounts();
updateRuntimeIndicators();
detectBackend();
renderCurrentRoute();
document.documentElement.dataset.appReady = "true";
const bootStatus = document.getElementById("app-boot-status");
if (bootStatus) bootStatus.remove();
refreshLessons().then(() => {
  updateNavigationCounts();
  window.dispatchEvent(new Event("app:refresh-view"));
}).catch((error) => {
  updateNavigationCounts();
  notify(getLanguage() === "ar" ? "تعذر تحديث قائمة الدروس من الخادم؛ اعرض الدروس الأساسية المتاحة." : "Could not refresh the lesson catalogue from the backend; showing the bundled lessons.", true);
  console.warn("Lesson catalogue refresh failed:", error);
});
