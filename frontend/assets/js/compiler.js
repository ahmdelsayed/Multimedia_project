import { t } from "./localization.js";

function icon(name) {
  const paths = {
    shield: '<path d="M12 3 20 6v5c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="m5 12 4 4L19 6"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function renderCompiler() {
  return `<div class="page-heading"><div><span class="eyebrow">${t("compilerEyebrow")}</span><h1>${t("compilerHeading")}</h1><p>${t("compilerIntro")}</p></div></div>
    <section class="pending-panel">
      <div><div class="pending-icon">${icon("shield")}</div><h2>${t("compilerPendingTitle")}</h2><p>${t("compilerPendingDescription")}</p><span class="pending-tag">${t("sourceIntegration")}</span>
        <div class="pending-checklist"><div>${icon("check")} ${t("compilerCheck1")}</div><div>${icon("check")} ${t("compilerCheck2")}</div><div>${icon("check")} ${t("compilerCheck3")}</div></div>
      </div>
    </section>`;
}
