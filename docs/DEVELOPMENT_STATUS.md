# Multimedia Lab — Development Status (v0.6.0)

## Executive summary

This release continues the existing project and preserves the approved Chromatic Science identity. The application is a same-origin local web app: FastAPI serves the Vanilla JavaScript frontend and the REST API from the same localhost address. A single cross-platform Python launcher selects a free local port if the preferred port is occupied, prints the exact URL, and the top bar now displays the API build version so an older server on another port can be distinguished from this release.

Sessions 04, 05, and 06 are connected end-to-end. Each lesson workspace uses an accessible visual operation-card grid, displays the exact line-numbered instructor-source excerpt for the selected course operation, and runs its corresponding hash-verified processing adapter. Bilingual operation explanations now include ordered learning steps. Session 04 parameter changes create a separate constrained experiment copy; the protected source remains visible and unchanged. Five additional OpenCV workspace tools remain separate from course operations. The four-panel, multi-session comparison workflow is embedded in the lesson workspace instead of a separate page. Arabic/English switching preserves lesson files/results and comparison panel state/results during the in-page rerender. This is in-memory state only and does not survive reloading the tab.

Compiler Online is intentionally paused. The code editor only runs allowlisted OpenCV operations through the constrained AST interpreter; arbitrary Python execution is not enabled. Full reviewed line-by-line annotations and a persistent student-owned experiment workspace remain incomplete. Docker is unavailable in the current environment, so an OS-isolated Compiler runtime cannot be validated here.

## Verification summary

- **105 pytest tests pass** in the project test suite.
- All 19 built-in operation endpoints are covered by the processing tests: Session 04 (7), Session 05 (8), Session 06 (4).
- Browser automation (Chromium + Playwright) exercised the actual frontend JavaScript modules and the FastAPI TestClient API: lesson upload → operation list → source excerpt → Run → displayed output for Sessions 04, 05, and 06; Arabic/English state retention; four Compare panels; independent results in three panels using different sessions; and the fourth-panel limit and drag reorder. The run reported no browser console errors, uncaught page errors, or intercepted request errors.
- A live Windows browser smoke test against Uvicorn verified parameter-driven code updates and real output for all five workspace tools, a source-backed grayscale operation, separate original/processed images, clipboard copy and reset, and an in-lesson comparison upload/run. At 390 px the lesson view had no horizontal overflow; Arabic/English switching also updated RTL direction.
- A direct live-browser check verified exact source text in the editor for Sessions 04–06, bilingual explanation steps, Session 04 threshold parameter execution (137), real Session 05 histogram and Session 06 CMY outputs, source restoration on reset, and Arabic state retention.
- A live Uvicorn launcher smoke test ran from an isolated project clone with port 8000 deliberately occupied: the launcher selected `http://127.0.0.1:8001`. Root, health (`v0.6.0`), and operation-list endpoints for Sessions 04–06 returned HTTP 200. Three direct multipart image-processing requests against the live Uvicorn server (one per active session) returned valid PNG outputs.
- Windows startup, the complete test suite, and live image-processing requests were exercised in the current Windows environment. A separate clean-machine/user-device verification remains outstanding.

## Verified academic source findings

| File | Actual structure | Integration rule |
|---|---|---|
| `sec4.py` | Module-level statements; no functions or classes | Session 04 adapter mirrors cited OpenCV expressions and fixed parameters without inventing callable functions. |
| `sec5.py` | Module-level statements; no functions or classes | Session 05 adapter preserves the explicit manual nested loops and mirrors source Matplotlib/OpenCV calls. |
| `sec6.py` | Module-level statements plus `rgb_to_cmyk(r, g, b)` at lines 135–150 | Session 06 adapter mirrors image formulas and uses the original function for the single-pixel exercise. |
| `sec7.py` | Not supplied | Session 07 remains reserved. |

The protected files `app.py`, `sec4.py`, `sec5.py`, and `sec6.py` remain byte-identical to the supplied project baseline. Their SHA-256 values are in `SOURCE_CODE_INTEGRITY.md` and enforced for the built-in academic endpoints.

## Current functional slices

### Session 04 — Digital Images

- `GET /api/sessions/04/operations` returns seven source-backed operations with exact source excerpts, bilingual summaries, and ordered explanation steps.
- `POST /api/sessions/04/process` accepts multipart image + operation and returns a real PNG plus source/input/output metadata.
- `POST /api/workspace/process` validates a workspace-tool ID and runs constrained OpenCV code for brightness, contrast, flip, Gaussian blur, or Canny edge detection.
- Operations: grayscale, threshold 127, resize 300×300, rotate 90° clockwise, threshold 100 student task, resize 150×150 student task, rotate 180° student task.

### Session 05 — Image Histogram

- `GET /api/sessions/05/operations` returns eight source-backed operations with exact excerpts and bilingual explanation steps.
- `POST /api/sessions/05/process` returns actual histogram PNG output, histogram values, and numeric summaries.
- Operations: Matplotlib grayscale, manual 256-bin histogram with the instructor's explicit nested loops, OpenCV grayscale, BGR color histograms, masked square, 16-bin task, total-pixel check, and top-half mask.

### Session 06 — CMY & CMYK

- `GET /api/sessions/06/operations` returns four source-backed operations with exact excerpts and bilingual explanation steps.
- `POST /api/sessions/06/process` returns real CMY/RGB images, CMYK ink-separation plot, or source-function CMYK values.
- Operations: CMY conversion, CMYK conversion/separations, RGB reconstruction, and top-left-pixel RGB→CMYK using the original `rgb_to_cmyk` function at `sec6.py:135–150`.

### In-lesson comparison workspace

- The comparison controls are available inside each lesson page; there is no separate Compare route or sidebar entry.
- Upload library: up to five local images (PNG/JPG/JPEG/WEBP; 12 MB each and image-decode/pixel validation).
- Up to four independent panels. Each has its own session number, image ID, operation list and selected operation, result payload, loading/status/error state, and source excerpt.
- Each panel calls its own `GET /api/sessions/{04|05|06}/operations` and `POST /api/sessions/{04|05|06}/process` requests.
- Drag-and-drop reorders panel state objects rather than copying only their DOM.
- A failed later run keeps the last successful output visible with an error message.
- Browser harness verified 3 active panels with actual results from different sessions, one empty fourth panel, four-panel limit, reorder, and state retention through language switching.

### Language and workspace state

- Lesson `File` objects, selected image, operation, source excerpt and last successful result survive language-triggered view rerendering.
- Compare images, panel session/image/operation choices, and results survive the language rerender.
- These states are not saved across page reloads or browser restarts.

## Feature status summary

| Feature | Current status | Notes |
|---|---|---|
| Approved Chromatic Science identity | COMPLETED AND VERIFIED | Existing design tokens retained; visual browser screenshot checked. |
| Navigation / lessons / in-lesson comparison | COMPLETED AND BROWSER-VERIFIED | Comparison is embedded in lesson workspaces; old `#/compare` links redirect to the lesson library. Compiler remains separately paused. |
| Arabic/English switching | COMPLETED FOR IN-PAGE STATE | Lesson and comparison state survive rerender; not persistent after reload. |
| Image upload and metadata | COMPLETED AND BROWSER/API-VERIFIED | Up to five previews per lesson/Compare library; API validates uploaded content and reports source metadata. |
| Original / processed output | COMPLETED AND BROWSER/API-VERIFIED | Images or plots are displayed with metadata. |
| Session 04 processing | COMPLETED AND API/BROWSER-VERIFIED | Seven source-backed operations plus constrained, parameterized workspace tools. |
| Session 05 processing | COMPLETED AND API/BROWSER-VERIFIED | Eight operations; manual loops preserved. |
| Session 06 processing | COMPLETED AND API/BROWSER-VERIFIED | Four operations; original `rgb_to_cmyk` function retained. |
| Source excerpt / progressive display | COMPLETED AT OPERATION LEVEL | Exact snippet and line range display in the code editor and source reference; not a full reviewed line-by-line lesson. |
| Bilingual operation explanations | OPERATION-LEVEL STEPS IMPLEMENTED | Every built-in operation now has a bilingual summary and ordered explanation steps; exhaustive reviewed notes beside every important source line remain missing. |
| Session 04 experiment copy | IMPLEMENTED IN SESSION WORKSPACE | Parameter changes and the Experiment copy control create constrained code; the official excerpt remains unchanged. This copy is in-memory, not saved across reloads. |
| Constrained OpenCV workspace tools | COMPLETED | Brightness, contrast, flip, blur and edge detection expose bounded parameters and use the AST-validated image processor. |
| Arbitrary student Python execution | NOT IMPLEMENTED | No unrestricted `exec`, shell or general-purpose Python sandbox is enabled. |
| Four-panel in-lesson comparison | COMPLETED AND BROWSER-HARNESS-VERIFIED | Four independent panels; three sessions processed independently in E2E test. |
| Comparison drag-and-drop | COMPLETED AND BROWSER-HARNESS-VERIFIED | Panel identity and state move together; results remain after reorder. |
| Source management | REMOVED | Legacy uploaded-source records and files are purged during database initialization; the built-in lesson catalogue remains. |
| Compiler Online | PAUSED | No general-purpose code execution is exposed. |
| OS-isolated local Python sandbox | NOT IMPLEMENTED / BLOCKED | Docker CLI/daemon are unavailable; worker files are scaffold only and must not run untrusted code. |
| Linux setup/start | IMPLEMENTED AND LINUX-ENV-TESTED | Scripts parse and local launcher smoke test is part of release validation. |
| Windows setup/start | IMPLEMENTED AND CURRENT-ENVIRONMENT-TESTED | Launcher, test suite, and localhost image processing succeeded; clean-machine verification remains. |
| Documentation / CHANGELOG | UPDATED FOR v0.6.0 | Current local operation and academic source integration are documented. |
| Automated tests | COMPLETED AND PASSING | 105 pytest tests; source excerpt equality and bilingual explanation-step coverage are included. |

## Outstanding work — do not mark complete

1. Full reviewed bilingual line-by-line explanations for the source excerpts.
2. Persistent, independent student experiment workspace; the Session 04 experiment copy currently lasts only for the open page.
3. OS-level isolated local Compiler Online runtime; Docker is unavailable here, so Compiler stays disabled until it can be validated.
4. Clean-machine Windows setup and owner-side browser verification.
5. Owner-side manual confirmation on the user's computer/browser using the exact printed URL and build badge.

## Current release acceptance notes

Use the exact URL printed by the launcher; the API badge displays `v0.6.0` when this release is being served. If port 8000 is occupied, the launcher selects another free port from its configured scan range. Old browser tabs/server windows may continue displaying an older release; stop old servers and open the newly printed URL. Do not open `index.html`, run Streamlit, or use a static HTTP server.
