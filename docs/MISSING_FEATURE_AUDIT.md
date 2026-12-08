# Multimedia Lab — missing-feature audit (v0.6.0)

Audit basis: actual v0.6.0 project files, instructor source hashes, FastAPI routes/adapters, 105 pytest tests, the Chromium/Playwright harness, and direct live-browser runs against Uvicorn.

| # | Required feature | Status | Evidence / remaining gap |
|---:|---|---|---|
| 1 | Approved Chromatic Science frontend | COMPLETED AND VERIFIED | Palette tokens retained; lesson operations use responsive SVG-icon cards, green selection states and dynamic parameter panels. |
| 2 | Lesson navigation | COMPLETED AND BROWSER-VERIFIED | Home, lessons, Sessions 04–06, embedded lesson comparison and paused Compiler rendered. There is no standalone Compare route; legacy `#/compare` redirects to lessons. Session 07 is reserved; 08–11 future. |
| 3 | Arabic / English switching | COMPLETED FOR IN-PAGE STATE | Lesson image/result and Compare panel/image/result state survive route rerender; not saved across reload. |
| 4 | Image uploading | COMPLETED AND BROWSER/API-VERIFIED | Up to five local image previews per lesson and Compare; format, 12 MB and pixel validation. Actual upload to FastAPI occurs on Run. |
| 5 | Image metadata | COMPLETED AND API-VERIFIED | Source shape, width, height, channel count, first pixel/order, total pixels and output metadata. |
| 6 | Original / processed comparison | COMPLETED AND BROWSER/API-VERIFIED | Real source image and result PNG/plot are shown together with numeric metadata. |
| 7 | Real Session 04 integration | COMPLETED AND BROWSER/API-VERIFIED | Seven operations map to exact `sec4.py` lines. Source has no callable functions; adapter mirrors source expressions without inventing one. |
| 8 | Real Session 05 integration | COMPLETED AND BROWSER/API-VERIFIED | Eight operations map to exact `sec5.py` lines; manual nested loops preserved and cross-checked against source behavior. |
| 9 | Real Session 06 integration | COMPLETED AND BROWSER/API-VERIFIED | Four CMY/CMYK operations; exact source formulas and original `rgb_to_cmyk` function verified. |
| 10 | Official code display | COMPLETED AT SOURCE-EXCERPT LEVEL | The exact source excerpt and line range are shown by default in the lesson code editor and remain available when a Session 04 experiment copy is active. |
| 11 | Progressive source display | COMPLETED IN BROWSER HARNESS | Source excerpt shown in lesson workflow. Reduced-motion path exists. Detailed visual review on user's exact browser remains useful. |
| 12 | Bilingual source explanations | PARTIALLY IMPLEMENTED | Every built-in operation now has a bilingual summary and ordered explanation steps. Exhaustive reviewed explanation beside every important source line remains outstanding. |
| 13 | Experimental student editor | PARTIALLY IMPLEMENTED | Session 04 supports a bounded editable experiment copy and parameter-driven code; workspace tools are also editable. Copies are in-memory only, and Sessions 05/06 remain read-only. |
| 14 | Safe Run / Apply for experiments | PARTIALLY IMPLEMENTED | Fixed academic and workspace-tool IDs execute through constrained processors; arbitrary Python is disabled. |
| 15 | Four-panel Compare with independent processing | COMPLETED AND BROWSER-HARNESS-VERIFIED | Up to four panels with independent session, image, operation and real API result; three different sessions executed in the E2E run. |
| 16 | Compare drag-and-drop | COMPLETED AND BROWSER-HARNESS-VERIFIED | Playwright drag changed panel order; each panel's result stayed attached to its ID after reorder. |
| 17–19 | Uploaded source management | REMOVED | Admin upload, review and publishing routes are removed. Legacy uploaded lesson records and files are purged at startup; bundled Sessions 04–06 remain read-only. |
| 20 | Compiler Online interface | PAUSED | Navigation item is disabled; no general-purpose Run/execute interface is exposed. |
| 21 | Local execution sandbox | NOT IMPLEMENTED / BLOCKED | Docker CLI/daemon are unavailable in the current environment. Worker files are scaffold only; no untrusted Python executes in FastAPI or on the host. |
| 22 | Windows / Linux setup | PARTIALLY VERIFIED | Linux launcher checks and Windows startup/live processing are tested in their respective environments; clean-machine setup remains. |
| 23 | Documentation and release log | COMPLETED FOR v0.6.0 | README, changelog, architecture, integration map, source integrity, troubleshooting, status and audit are aligned. |
| 24 | Automated tests | COMPLETED AND PASSING | 105 pytest tests pass, including processing, exact source excerpt, bilingual explanation, removed-route and legacy-data checks. |
| 25 | Responsive operation cards and parameters | COMPLETED AND LIVE-BROWSER-VERIFIED | Course operations and five workspace tools render as cards; parameter changes update generated Python code. A 390 px viewport has no horizontal overflow. |
| 26 | Real workspace-tool processing | COMPLETED AND LIVE-BROWSER-VERIFIED | Brightness, contrast, flip, Gaussian blur and Canny edge detection return real output through the constrained API. |

## Confirmed academic source facts

- `sec4.py`: no `def` or `class`; operations are module-level statements.
- `sec5.py`: no `def` or `class`; manual histogram uses explicit nested loops.
- `sec6.py`: only function `rgb_to_cmyk(r, g, b)` at lines 135–150; CMY/CMYK image operations are module-level.
- `sec7.py` was not supplied; Session 07 stays reserved.
- Session 03 Audio is excluded.

## Protected source integrity

The application checks fixed SHA-256 hashes before exposing built-in Session 04–06 operations or processing images. Changed or missing protected source returns HTTP 409. The files remain byte-identical to the supplied baseline.

## Remaining implementation priorities

1. Reviewed bilingual explanation beside each important source line.
2. Persistent, independent student experiment copy; the current Session 04 copy is bounded and page-local.
3. OS-isolated local Compiler runtime, security tests, resource limits and no network by default; Docker is unavailable, so keep it paused until it can be validated.
4. Verify Windows setup on a clean user machine.
5. User-side manual check using the URL and version badge printed by the new launcher.
