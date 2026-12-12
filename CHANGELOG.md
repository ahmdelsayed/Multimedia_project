# Changelog

## v0.20.0

- One image, and it lives in the Original panel. The "Add an image" card at the top of the operations column is gone, and so is the image dropdown under it: an empty Original panel is the upload target (click it or drop a file on it), and once a photo is loaded, clicking the image or the **Change image** button in its header replaces it. The thumbnail strip above the panels is gone too.
- A single image instead of five: the multi-file picker, the five-image cap, the selection list and the per-image remove buttons are removed, along with their strings and styles. A new file replaces the loaded one in place.
- The image is the same in every session. Sessions 04, 05, 06 and 07 all use the one loaded photo, and it survives a reload: the file is kept in the browser's IndexedDB (a photo is far larger than localStorage holds) under a single key, next to the layout preferences that were already remembered. Loading a different image clears any output that belonged to the old one.
- No Python change: `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` stay byte-identical, and every operation and its output is unchanged.
- Repository layout: the instructor's five files now live in `sources/`, out of the repository root. They are the same bytes, the hashes are unchanged, and the API resolves them from the new folder. Nothing else at the root moved.
- Dead code from the removed multi-image flow is gone: the `#image-preview-area` block, its grid and metadata styles, the unused upload-zone styles, the `.select-field` rule, the thumbnail-strip styles and animations, and the strings only those surfaces used.
- The layout rules are unchanged: Original above Output at every width, resizable and collapsible columns, full viewport height, nothing sticky but the top bar, narrow screens stacked.

## v0.19.6

- The expanded image now fits inside its overlay instead of overflowing it: the view is one row of `minmax(0, 1fr)` so `max-height: 100%` resolves against the overlay, and the whole photo is visible at any window size. Esc and the backdrop still close it.
- The session page no longer carries a phantom 14px scroll. The content area under the session shell drops its bottom padding, so the page ends exactly at the viewport on a 1920x1080, 1536x864 or 1440x900 screen.
- Measured live: document scrollHeight equals innerHeight at 1920x1080, 1536x864 and 1440x900. At 1366x768 the operations column is 30px taller than the space left, so the page scrolls 30px; nothing is clipped.

## v0.19.5

- The session shell fills the viewport: `.lesson-shell` takes `calc(100dvh - topbar - 35px)`, `.shell-grid` grows with `flex: 1` and no fixed `calc(100vh - 250px)`, and the main shell and content area drop their bottom padding when a session is open. The dead band under the panels on a tall screen is gone, and the grid keeps a 420px floor (dropped below 820px wide).

## v0.19.4

- Original and Output are stacked in one column at every width, in a single column of the workspace, with the height divider between them. Dragging it up or down splits the two panels, arrow keys move it, the ratio is remembered in localStorage, and Reset layout restores the even split. The editor stays in its own column with its own output split, and the column dividers and collapse buttons are unchanged.

## v0.19.3

## v0.19.0

- The editor output was capped at 84px with a 56px body, so a returned image appeared as a sliver behind its own scrollbar. The output now takes 46% of the editor panel with a 150px floor and a 72% ceiling, scrolls inside itself, and has a drag handle above it so the code and the output can be split where the student wants; the chosen height is remembered.
- The workspace columns are resizable. A divider sits between the operations column, the image panels and the editor, each with a collapse button, clamped so a panel cannot be dragged to nothing, and a Reset layout button sits in the session bar. The Original and Output panels have their own divider inside the stage. Widths are remembered in localStorage, drag direction flips in RTL, and below 1240px the layout falls back to its stacked form.
- Each image panel has an Expand control beside Zoom: it opens the image in a view that fills the workspace, with a fullscreen toggle, Esc and backdrop close, and focus returns to the button it was opened from.
- No workspace column is sticky or fixed, so the page scrolls normally.
- sec4.py, sec5.py, sec6.py, sec7.py and app.py stay byte-identical; the operations and their outputs are unchanged.


## v0.18.2

- The editor rate limit now counts the browser, not the network path. Neither a per-IP nor a header-based key can work on this host: the platform edge replaces `X-Forwarded-For` with its own internal address and changes that address on every request (100.64.0.1, 100.64.0.2, ... in the deploy log), so the first cut, which keyed on the right-most header entry, never saw the same caller twice and the 429 never fired in production. The answer now hands the browser a first-party `lab_client` cookie (httpOnly, SameSite=Lax, one year) and counts runs under it, so ten runs from one browser are ten runs.
- A cookie-less script could still mint a new identity per request, so the endpoint also caps all editor runs together at 120 a minute, which is above a full class and below what a runaway loop can do.
- Everything else is unchanged: 10 runs a minute per browser, the same `Retry-After` header, the same allowlists and process limits, and `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` stay byte-identical.
- Tests: 114 -> 116. The rate-limit cases now cover the identity the answer hands out, one browser through rotating edge hops, and two browsers not locking each other out.


## v0.18.0

- The lab editor's numpy, cv2 and matplotlib/plt names are now allowlists instead of blocklists. Only the names the four sessions and their student tasks use, plus a curated set of ordinary array maths, image operations and plotting calls, reach the real modules; anything else raises a clear "not available in the lab editor" error. This closes the `numpy.ctypeslib` route to ctypes, and with it the way out of the sandbox that did not need a forbidden import.
- matplotlib and pyplot are wrapped the same way, so `matplotlib.cbook`, `matplotlib.image` and friends are no longer reachable, and `plt.show` and `plt.imread` are answered by the wrapper rather than by patching the real module.
- The child process now sets `RLIMIT_NPROC` (64) and `RLIMIT_CORE` (0) on top of the existing address-space, CPU, file-size and descriptor ceilings.
- The execute endpoint allows 10 editor runs per caller per minute and answers 429 with a `Retry-After` header beyond that, so the metered container cannot be turned into a free compute service.
- Every operation, output and instructor file is unchanged; `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` stay byte-identical.
- Tests: 111 -> 114. Added allowlist escape cases (ctypeslib, f2py, memmap, numpy.lib, matplotlib.cbook, cv2.FileStorage), a case that keeps every course call working, and the rate-limit contract.


## v0.17.0

- A phone photo no longer takes the site down. The Session 06 colour maths is the instructor's float64 code and needs about 135 MB per megapixel, so a 12 MP photo asked for 1.8 GB inside a 1 GB container and the service was killed mid-request (HTTP 502, then a restart). Uploads are now capped to 1600 px on the longest side before the maths runs: the same 12 MP photo peaks at 551 MB and finishes in 1.1 s. The formulas, the four operations and their results are untouched, and a normal image is never resized.
- When an upload is scaled, the processed panel says so quietly ("Scaled to 1200 × 1600 from 3000 × 4000 for processing; the result is computed on the scaled copy") in both languages, and the editor prints the same line under its output.
- The lab editor now runs the RGB reconstruction excerpt on its own. That block builds on `cmyk_image` from the CMYK block, so editing and running it alone failed with `NameError`. The sandbox seeds the array from the uploaded image, computed exactly as `sec6.py:77-100` computes it, and only when the script does not define it itself.
- The editor's limits now fit a real photo: the CPU ceiling goes from 4 s to 8 s and the wall clock from 8 s to 12 s, because the CMYK excerpt's four ink-separation panels need several seconds on a small container. A runaway loop still stops.
- The sandbox uses one persistent matplotlib config directory instead of a fresh one per run, and the API warms the sandbox once at startup. A cold run of the CMYK block took 6 to 8 s and hit the 8 s wall-clock limit; the first run now takes about 2.6 s and later runs about 0.5 s.
- The editor image is capped the same way, at 1200 px, so a phone photo fits inside the sandbox's 900 MB address-space ceiling instead of failing with `MemoryError`. The lower cap is for the CMYK excerpt, whose four matplotlib panels at 1600 px ran past the 8 s wall-clock limit on the deployed CPU.
- A photo's EXIF orientation is reported in the payload and applied if a decoder ever leaves the pixels unrotated. Current OpenCV already rotates on decode, so a portrait phone photo was and stays upright; the site now states which orientation it used instead of leaving it implicit.
- The upload area names its formats plainly: JPG, PNG, WEBP only. HEIC photos from an iPhone are refused with a clear message rather than a mystery.
- `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` stay byte-identical, and Sessions 04, 05 and 07 are untouched.
- Tests: 105 -> 111. Added Session 06 scaling, unscaled-pass-through and EXIF-orientation cases, plus editor cases for the standalone reconstruction excerpt and the scaled image.

## v0.10.0

- The lesson page is laid out as three steps instead of three squeezed columns. A single header band opens the session with the title, the source file and its status chips, then Step 1 (image workspace) and Step 2 (operations and their source spans) sit side by side, and Step 3 (the code editor) takes the full width of the page underneath, so the editor is about 1,100 px wide on a desktop instead of a narrow strip.
- Panel headers now read Step 1, Step 2 and Step 3 in both languages, and the page keeps the same palette, typography, radii and brand marks.
- Below 1100 px the steps stack in one column; on a phone the header band stacks and the editor keeps the full width with its own horizontal scroll. The layout mirrors correctly in Arabic.
- Removed the sidebar runtime pill ("Local FastAPI backend"), the sidebar profile card ("ML · Multimedia Lab · Learn & practice"), the footer line with the copyright, and the "Supervised by Eng. Mohamed Ali Abdul Kareem" credit. The API state is still shown in the top bar, and the page now ends with its content.
- Sessions 04, 05, 06 and 07, their operations, their outputs and the protected source files are untouched.
- Tests: 104 passing, unchanged in count, because the layout and chrome changes are visual and the existing frontend contract tests still pass.

## v0.9.0

- Session 07, Image Quantization with Python, NumPy & OpenCV, is now a fourth practical session next to 04, 05 and 06, built the same way: lesson card in the library, sidebar entry (L4), the same three-panel page, operation cards taken from the instructor source with their line spans, and the VS Code style editable editor with Run and Reset.
- `sec7.py` is stored exactly as served by the course site, 4,591 bytes, SHA-256 `67fa4a402b55ccf55f32b4ec15044cb187256c9bd4ef066e47991efbe043b376`. It is added to the locked hash table, the source-integrity tests and the source-span map, and the session API refuses to run if the file changes.
- Eight Session 07 operations: BGR to RGB and image properties, 5-bit (32 levels), 4-bit (16 levels), 3-bit (8 levels) and 2-bit (4 levels) quantization, the 2x3 comparison figure, and the two student tasks on the fixed `[[0, 50, 100, 150, 200, 255]]` array at 2 bits and 1 bit.
- Every quantization result uses the source's own pipeline: `np.linspace(0, image.max(), 2**bits)`, `np.digitize`, then `np.vectorize(bins.tolist().__getitem__)(index - 1)`.
- The lesson catalogue, `/api/lessons`, the sidebar count and both languages now carry four sessions; the value-table renderer also handles plain numeric arrays for the two student tasks.
- Sessions 04, 05 and 06 and their seven, eight and four operations are untouched, and `sec4.py`, `sec5.py`, `sec6.py` and `app.py` stay byte-identical.
- Tests: 95 -> 103. Added Session 07 source-excerpt, quantization-formula, comparison-figure, student-task, rejection, source-guard and catalogue cases.

## v0.8.0

- Panel C is now a Visual Studio Code style editor over the instructor excerpt: title bar, active file tab, breadcrumbs, line-number gutter, Python syntax highlighting, status bar, run/reset toolbar and an output terminal.
- The code is editable. Edits are a copy in the browser; `sec4.py`, `sec5.py`, `sec6.py` stay byte-identical on disk and in the repository, and Reset restores the exact original excerpt.
- Run executes what is written in the editor through a new sandboxed endpoint, `POST /api/sessions/{session}/execute`, and shows printed output, matplotlib/cv2 images and Python errors with line numbers.
- The sandbox runs each submission in a separate process with a restricted builtin set, an import whitelist (cv2, numpy, math, statistics, random, matplotlib), no filesystem or network access, address-space and CPU limits, a wall-clock timeout, capped output and at most two concurrent runs.
- The seven Session 04, eight Session 05 and four Session 06 operations and their outputs are unchanged; an unedited editor still runs the original operation path.
- Tests: sandbox coverage for timeout, blocked imports, blocked file reads and internal-attribute access, plus the execute endpoint contract.

## 2026-12-09 — v0.7.0 — the site now serves only the course lab operations

- Removed the five generated OpenCV workspace tools (Brightness, Contrast, Flip / Mirror, Gaussian Blur, Edge Detection) and their `POST /api/workspace/process` route, together with the generated-code playground built around them: `backend/services/code_executor.py`, the `code` form field on `POST /api/sessions/04/process`, the interactive parameter sliders, the "Experiment copy" and "Reset" controls and the "Modified" pill. Panel C of a lesson is now a read-only view of the exact instructor excerpt with Copy and Run, and Run always calls the hash-verified session adapter.
- Removed the in-lesson Compare workspace (`compare.js`, its CSS, its details block and its strings), Compiler Online (the paused nav entry, `compiler.js`, `compiler_worker/`, `backend/services/sandbox_worker.py` and `docker-compose.yml`), the reserved Session 07 card, the future-session tags and the unused app-stat strings.
- The lesson library now lists exactly Sessions 04, 05 and 06, and the sidebar is Overview and Practical lessons only.
- Lab operations unchanged: Session 04 = 7, Session 05 = 8, Session 06 = 4, all derived from the protected `sec4.py`, `sec5.py` and `sec6.py`, which stay byte-identical to the approved baseline.
- Tests: 106 -> 85. Dropped the suites and cases that only covered removed features (`test_code_executor.py`, the workspace-endpoint tests, the Compare contract and renderer tests, the experiment-editor test). Added tests that the workspace endpoint no longer exists, that Session 04 ignores an edited `code` field and still runs the source adapter, that the lesson page has no experiment editor or parameter playground, and that no Compare, Compiler or Session 07 code or strings remain. No test covering a lab operation was weakened.
- `docs/` updated so it no longer presents the removed modules as current, with a dated note on each affected page.
- Verified in headless Chrome: the lesson library shows three cards, navigation has no Compiler entry, Session 04 lists 7 course operations with no compare section, and a threshold run returns a real 300x400 single-channel image.

## 2026-11-17 — v0.6.0 — connected Compare, language-state fixes, and reliable local startup

- Connected Compare end-to-end: up to five local images and four independently configured panels, each with its own session, image, operation list, Run request, output, metadata, loading/error state and source excerpt.
- Verified that panels can run different academic sessions independently; panel drag-and-drop reorders the full state object, so the image, operation and prior result remain attached to the same panel.
- Fixed language-rerender state retention for lesson images/results, Compare panel state/results, and an Admin-selected `.py` source file. State is retained only while the current page remains open; it is not persisted across reloads.
- Added a unified local launcher used by Linux and Windows start scripts. It selects a free port if 8000 is occupied, prints the exact URL to open, and avoids Uvicorn auto-reload duplicates. The topbar now shows the backend version to distinguish an older server still running on another port.
- Removed stale Compare-preview copy and aligned README, Updates, Development Status, Integration Map, Missing Features Audit, Architecture and Frontend Foundation with the actual implementation.
- Added/updated startup and browser-contract regression checks; invalid explicitly configured Admin tokens shorter than 24 characters now stop startup with a clear correction. Compiler Online remains paused because a secure OS-level local sandbox is not implemented.
- Verified with 53 pytest tests and a Chromium/Playwright browser harness: Sessions 04–06 upload/select/source excerpt/Run/result, language-state retention, four Compare panels, independent processing, drag reorder, Admin selected-file retention, and zero browser console/page/request errors. The live launcher selected port 8001 when 8000 was deliberately occupied; root, health, and all three operation-list endpoints returned HTTP 200, and a real multipart image-processing request for each active session returned a valid PNG.
- Source-fidelity follow-up: the lesson editor now shows the exact source excerpt by default for Sessions 04–06, with bilingual step explanations. Session 04 parameter changes create a separate constrained experiment copy; reset restores the original excerpt. The protected source files remain unchanged.
- Follow-up verification: 105 pytest tests pass. A live browser run confirmed exact editor/source equality, parameter-driven Session 04 threshold execution, real Session 05 histogram and Session 06 CMY outputs, and Arabic state retention. Compiler Online remains paused because Docker is unavailable and no OS-isolated runtime can be verified.
- Verification limits: clean-machine Windows setup and owner-side verification on the user's own device remain outstanding.

## 2026-11-17 — v0.5.2 — lesson interaction bug fixes and interface corrections

- Fixed the lesson operation-list and processing URLs to preserve `/04`, `/05`, and `/06`; browser requests now target the exact FastAPI routes.
- Kept uploaded `File` objects, image previews, selected operations, source excerpts, and the last successful result in session-keyed workspace state during the Arabic/English view rerender.
- Ensured operation selection displays the exact source excerpt and enables the Run button only when a supported operation and selected image are available.
- Confirmed live HTTP processing on generated image input for the first available operation in each of Sessions 04, 05, and 06; all three routes returned real image/plot payloads.
- Corrected homepage wording so it describes reviewing the processed result rather than implying that the student experiment editor is already available.
- Kept the approved Chromatic Science palette and overall layout. The course is shown as `Multimedia`; the Project Owner field is absent; the Team page lists the four names without job assignments; Compiler Online is paused; Compare remains a preview.
- Added frontend contract regression tests for route padding, workspace state preservation, source-code display, Team / course copy, paused Compiler, and Updates release metadata.
- Updated status, missing-feature audit, integration map, Updates page, and version metadata.
- Validation: 43 pytest tests pass; live FastAPI smoke tests passed for health, operation metadata and one image-processing request per active session; Python compilation, JavaScript syntax, and Linux shell syntax pass. Browser visual click-through and Windows OS execution remain unverified.

## 2026-11-17 — v0.5.1 — operation routing, language-state preservation, and Session 06 integration

- Fixed the frontend session URL builder to preserve the two-digit route segments `/04`, `/05`, and `/06`; the old integer conversion caused operation-list requests to return 404.
- Connected Session 06 through `session06_adapter.py` and the `/api/sessions/06/operations` and `/api/sessions/06/process` endpoints. Added CMY conversion, CMYK ink separations, RGB reconstruction, and the single-pixel task using the original `rgb_to_cmyk` function from the hash-verified `sec6.py`.
- Added exact source excerpts and line spans for all operations in Sessions 04–06. Added concise bilingual explanations and Arabic operation labels while keeping Python source unchanged and left-to-right.
- Moved lesson workspace state into a session-keyed in-memory map so selected image files, object URLs, operation choice, and the last successful output survive language-triggered view rerendering. This state does not persist across browser reloads.
- Improved image file-type validation to accept supported extensions when browsers provide an empty MIME type; browser decode and server image validation remain required.
- Disabled Compiler Online navigation and execution presentation until a real local OS-isolated sandbox is ready. Compare remains labelled as a preview.
- Updated About and Team views: the course name is displayed as `Multimedia`, the Project Owner label is absent, team names are listed without role assignments, and the reserved Session 07 tile no longer names an assigned member. Removed the previous “Explore” wording from the UI.
- Preserved the approved Chromatic Science design tokens and layout direction; no full redesign was made.
- Updated README, development status, integration map, architecture, source-integrity record, feature audit, Updates page, and version metadata.
- Validation at release preparation: 38 automated tests pass; JavaScript syntax and Python compilation pass; Session 04/05/06 API routes and real image outputs are exercised in tests. Full target-browser verification and Windows OS execution remain outstanding.

## 2026-11-17 — v0.5.0 — Session 05 histogram integration

- Added `backend/services/session05_adapter.py` for the eight histogram operations actually present in `sec5.py`, without importing or modifying the top-level source file.
- Preserved the explicit 256-bucket manual histogram and its nested row/pixel loops exactly in the adapter.
- Added `/api/sessions/05/operations` and `/api/sessions/05/process`; the routes check the protected Session 05 SHA-256 before exposing/processing operations.
- Connected the existing lesson upload workspace to Session 05; the browser loads operations from FastAPI and displays the original image, a real histogram PNG, and numeric summaries.
- Added API tests for all eight operations, PNG decodability, manual-vs-OpenCV histogram equality, BGR channel counts, masks, 16-bin totals, odd-height top-half masks, invalid input, source-hash rejection, and original-script count cross-check.
- Updated the integration map, 23-feature audit, status report, architecture, README, troubleshooting guide, project specification, in-app Updates page, and version metadata.
- Validation: 28 tests pass; the original `sec5.py` executed in an isolated temporary test directory with a test image and its printed histogram totals matched the adapter. Browser visual click-through remains unverified because Chromium navigation to localhost is blocked in this environment.

## 2026-11-16 — v0.4.1 — source-baseline enforcement and accurate image metadata

- Locked the three owner-confirmed academic source SHA-256 values into the runtime seed check. Built-in sessions are published as verified only when their files match those exact hashes; a modified protected source is hidden and marked unverified.
- Added a safe one-time migration for untouched protected catalogue rows created by v0.3.x, only when the source still matches the approved hash.
- Improved Session 04 metadata so the uploaded source representation is reported accurately for grayscale, BGR, and BGRA files. Adapter-normalized BGR metadata is reported separately.
- Added tests for grayscale and BGRA metadata, verified built-in seeding, legacy row migration, and rejection/hiding of a modified protected source.
- Validation: 18 backend tests pass; all seven Session 04 operations returned decodable PNGs from the attached image through FastAPI. The served root page and lesson JS module return HTTP 200. JavaScript syntax, Python compilation, shell syntax, and Compose YAML checks pass. Browser automation remains unverified because the environment blocks Chromium navigation to localhost.

## 2026-11-16 — v0.4.0 — audit, local setup, and Admin verification gate

- Audited the actual v0.3.1 project tree, academic sources, frontend modules, backend routes, tests, and CSS tokens.
- Added a detailed 23-feature status audit and a source-to-adapter/API integration map for Sessions 04–06.
- Documented that `sec4.py` and `sec5.py` contain no callable functions; their operations are module-level statements. Documented the sole `sec6.py` function `rgb_to_cmyk`.
- Added architecture, project specification, AI coding instructions, and future-addons documentation.
- Added Linux and Windows setup/start scripts and included Matplotlib because the supplied academic sources import it.
- Added an optional locked-down Compiler worker image/Compose scaffold. It is not wired to the app and Compiler execution remains disabled.
- Required Admin source verification to be saved before a draft can be published; the backend enforces this even if a client bypasses the UI.
- Updated the lesson navigation count to follow the current API lesson catalogue.
- Kept all protected academic source files byte-identical to the supplied project ZIP baseline.
- Validation: 11 backend tests pass; JS syntax and Python compile checks pass; all seven Session 04 operations returned decodable outputs when exercised via FastAPI with the attached image. Browser automation was blocked by the environment's Chromium local-navigation policy and is not claimed as verified.

## 2026-11-16 — v0.3.1 — Updates centre and clearer connection status

- Added a visible Updates page to the sidebar with a bilingual release history and a working-versus-pending summary.
- Added route and breadcrumb handling for the Updates page.
- Corrected stale lesson-upload copy: local browser preview is distinguished from the FastAPI processing request, which sends the selected image only when the student runs a supported operation.
- Clarified that Session 04 image processing is connected while Session 05 and Session 06 still need their own verified adapters.
- Kept Compiler Online explicitly pending until the isolated Python sandbox exists.

## 2026-11-16 — v0.3.0 — Session 04 processing integration

- Added a FastAPI image-processing endpoint for the seven operations explicitly present in `sec4.py`.
- Added a separate Session 04 adapter; protected instructor source files remain unchanged and are not imported or executed.
- Added selectable uploaded image + operation controls and an original/output preview with shape/channel metadata.
- Improved the Admin upload workflow by opening and scrolling to the newly created source-analysis draft.
- Documented that static-only hosting is preview-only; full upload/processing requires FastAPI.
- Added backend tests for supported operations and real image processing.

## 2026-11-16 — v0.2.0 — Admin lesson management and static source inspection

- Added a FastAPI backend with health and public lesson-catalogue endpoints.
- Added token-protected Admin API routes for lesson listing, metadata editing, publishing, hiding, restoring, and archiving.
- Added `.py` upload with generated storage filenames, SHA-256 recording, syntax validation, and Python AST static analysis; uploaded code is never executed.
- Added the bilingual Admin page with local token entry, upload/drop area, detected-source report, lesson metadata editing, and publish/hide/archive/restore controls.
- Seeded Session 04–06 source records as protected and flagged provenance as unverified pending owner review.
- Archive operations remove a lesson from the active catalogue while preserving the original source file.

## 2026-11-16 — v0.1.0 — Frontend foundation (Chromatic Science)

- Added the standalone HTML5, CSS3, and Vanilla JavaScript frontend under `frontend/`.
- Applied the approved Chromatic Science palette.
- Added responsive navigation and Overview, Practical Lessons, lesson workspace, Compare Workspace, Compiler placeholder, and About views.
- Added English / Arabic switching and RTL support.
- Added local-only image previews and comparison panel layout interactions.
- Preserved the legacy Streamlit prototype and all academic session files.
