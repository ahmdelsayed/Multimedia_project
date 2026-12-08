# Multimedia Lab — missing-feature audit (v0.6.0)

> **Current state (v0.7.0, 2026-12-09):** the site serves only the operations that exist in `sec4.py`, `sec5.py` and `sec6.py`. The generated OpenCV workspace tools, the editable-code playground, the in-lesson Compare workspace, Compiler Online (with `compiler_worker/`, `sandbox_worker.py` and `docker-compose.yml`) and the reserved Session 07 placeholder were removed. Any mention of them below is a record of the earlier v0.6.0 build.

Audit basis: actual v0.6.0 project files, instructor source hashes, FastAPI routes/adapters, 105 pytest tests, the Chromium/Playwright harness, and direct live-browser runs against Uvicorn.

| # | Required feature | Status | Evidence / remaining gap |
|---:|---|---|---|
| 1 | Approved Chromatic Science frontend | COMPLETED AND VERIFIED | Palette tokens retained; lesson operations use responsive SVG-icon cards, green selection states and dynamic parameter panels. |
| 2 | Lesson navigation | COMPLETED AND BROWSER-VERIFIED | Home, lessons and Sessions 04-06. No comparison, compiler or reserved-session entry. |
| 3 | Arabic / English switching | COMPLETED FOR IN-PAGE STATE | Lesson image/result state survives route rerender; not saved across reload. |
| 4 | Image uploading | COMPLETED AND BROWSER/API-VERIFIED | Up to five local image previews per lesson; format, 12 MB and pixel validation. Actual upload to FastAPI occurs on Run. |
| 5 | Image metadata | COMPLETED AND API-VERIFIED | Source shape, width, height, channel count, first pixel/order, total pixels and output metadata. |
| 6 | Original / processed comparison | COMPLETED AND BROWSER/API-VERIFIED | Real source image and result PNG/plot are shown together with numeric metadata. |
| 7 | Real Session 04 integration | COMPLETED AND BROWSER/API-VERIFIED | Seven operations map to exact `sec4.py` lines. Source has no callable functions; adapter mirrors source expressions without inventing one. |
| 8 | Real Session 05 integration | COMPLETED AND BROWSER/API-VERIFIED | Eight operations map to exact `sec5.py` lines; manual nested loops preserved and cross-checked against source behavior. |
| 9 | Real Session 06 integration | COMPLETED AND BROWSER/API-VERIFIED | Four CMY/CMYK operations; exact source formulas and original `rgb_to_cmyk` function verified. |
| 10 | Official code display | COMPLETED AT SOURCE-EXCERPT LEVEL | The exact source excerpt and line range are shown by default in the lesson code editor and remain available when a Session 04 experiment copy is active. |
| 11 | Progressive source display | COMPLETED IN BROWSER HARNESS | Source excerpt shown in lesson workflow. Reduced-motion path exists. Detailed visual review on user's exact browser remains useful. |
| 12 | Bilingual source explanations | PARTIALLY IMPLEMENTED | Every built-in operation now has a bilingual summary and ordered explanation steps. Exhaustive reviewed explanation beside every important source line remains outstanding. |
| 13 | Experimental student editor | NOT PRESENT | Removed in v0.7.0: the code panel is a read-only view of the instructor excerpt. |
| 14 | Safe Run / Apply for experiments | PARTIALLY IMPLEMENTED | Fixed academic and workspace-tool IDs execute through constrained processors; arbitrary Python is disabled. |
| 17–19 | Uploaded source management | REMOVED | Admin upload, review and publishing routes are removed. Legacy uploaded lesson records and files are purged at startup; bundled Sessions 04–06 remain read-only. |
| 22 | Windows / Linux setup | PARTIALLY VERIFIED | Linux launcher checks and Windows startup/live processing are tested in their respective environments; clean-machine setup remains. |
| 23 | Documentation and release log | COMPLETED FOR v0.6.0 | README, changelog, architecture, integration map, source integrity, troubleshooting, status and audit are aligned. |
| 24 | Automated tests | COMPLETED AND PASSING | 105 pytest tests pass, including processing, exact source excerpt, bilingual explanation, removed-route and legacy-data checks. |
| 25 | Responsive operation cards | COMPLETED AND LIVE-BROWSER-VERIFIED | Course operations render as cards at 390 px and up. |

## Confirmed academic source facts

- `sec4.py`: no `def` or `class`; operations are module-level statements.
- `sec5.py`: no `def` or `class`; manual histogram uses explicit nested loops.
- `sec6.py`: only function `rgb_to_cmyk(r, g, b)` at lines 135–150; CMY/CMYK image operations are module-level.
- Session 03 Audio is excluded.

## Protected source integrity

The application checks fixed SHA-256 hashes before exposing built-in Session 04–06 operations or processing images. Changed or missing protected source returns HTTP 409. The files remain byte-identical to the supplied baseline.

## Remaining implementation priorities

1. Reviewed bilingual explanation beside each important source line.
2. Persistent, independent student experiment copy; the current Session 04 copy is bounded and page-local.
4. Verify Windows setup on a clean user machine.
5. User-side manual check using the URL and version badge printed by the new launcher.
