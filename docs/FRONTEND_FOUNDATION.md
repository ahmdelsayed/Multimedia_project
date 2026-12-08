# Frontend foundation — current implementation notes (v0.6.0)

## Design system

The approved **Chromatic Science** direction is preserved, with the lesson operation area redesigned as responsive SVG-icon cards and parameter panels. All design tokens are centralized in `frontend/assets/css/variables.css`:

- Background: `#111827`
- Secondary background: `#1B2535`
- Primary accent: `#F4B942`
- Secondary accent: `#EA6A85`
- Cards: `#202C3E`

Derived text, border, status and code colors remain CSS variables. No full redesign or palette replacement was made.

## Frontend modules

- `frontend/index.html` — app shell, startup fallback, navigation and paused Compiler item.
- `frontend/assets/js/main.js` — routing, navigation, language rerender and API connection/version indicator.
- `frontend/assets/js/localization.js` — English/Arabic labels and RTL/LTR behavior.
- `frontend/assets/js/lessons.js` — image upload, metadata, operation list, source excerpt, Run and original/result rendering.
- `frontend/assets/js/compare.js` — five-image library, four independent processing panels, results, drag reorder and per-panel status.

## Current browser-verified workflows

The Chromium/Playwright harness loaded the actual app shell and frontend modules, routed same-origin API requests to the FastAPI TestClient, and verified:

1. Session 04 upload → operation list → exact source excerpt → Run → original and processed output.
2. Session 05 upload and histogram output.
3. Session 06 upload and CMY output.
4. Switching to Arabic and English while lesson images/results remain visible.
5. Compare upload, four panels, independent results from Sessions 04/05/06, fourth-panel limit, drag reorder and result-state retention.
6. No console errors, uncaught page errors or intercepted request errors in that harness run.

A follow-up live Windows browser check against Uvicorn verified all five workspace-tool runs and parameter-to-code updates, a source-backed grayscale run, clipboard copy/reset, comparison upload and processing, no horizontal overflow at 390 px, and RTL language switching. A clean-machine/user-device acceptance check remains outstanding.

## State boundaries

- Lesson images and results survive route rerender caused by language switching within the same browser page.
- Compare panel state/results survive the language rerender within the page.
- State is held in JavaScript module memory. Reloading, closing the tab or restarting the browser clears unpersisted image selections/results.

## Not yet complete

- Reviewed bilingual pedagogical explanation beside every important source-code line.
- An independent student experiment editor and student-owned copy; current parameter controls are limited to the five allowlisted workspace tools.
- Secure Run / Apply for student experiments beyond the fixed allowlisted academic operations.
- Local OS-isolated Compiler Online sandbox. Compiler remains disabled.
- Clean-machine Windows setup and owner-side browser acceptance check.
