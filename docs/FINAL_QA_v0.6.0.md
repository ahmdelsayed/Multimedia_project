# Multimedia Lab — final QA record (v0.6.0)

> **Current state (v0.7.0, 2026-12-09):** this is the QA record for the v0.6.0 build. The generated OpenCV workspace tools, the editable-code playground, the in-lesson Compare workspace, Compiler Online and the reserved Session 07 placeholder were removed in v0.7.0; the site now serves only the operations in `sec4.py`, `sec5.py` and `sec6.py`.

Date: 2026-11-17

## Follow-up verification — 2026-11-24

- Current pytest suite: **103 passed**.
- Live Windows browser testing against Uvicorn verified parameter updates and real outputs for the five workspace tools, a source-backed grayscale operation, separate original/processed images, clipboard copy/reset, and one in-lesson comparison upload/run.
- The lesson view had no horizontal overflow at 390 px; Arabic/English switching updated RTL direction.
- The dated results below describe the earlier 2026-11-17 QA run; its test count and environment-specific limitations are historical.

## Results

- Pytest: **53 passed**.
- Browser E2E: **passed** using Chromium/Playwright against the real frontend modules and FastAPI TestClient routes.
- Local server launcher: **passed** using an isolated copy of the project and a live Uvicorn process.
- Protected instructor files: **all four match** the original supplied bundle byte-for-byte.
- ZIP integrity and clean-extract test: see release packaging result in the conversation delivery report.

## Browser workflow coverage

| Scenario | Result |
|---|---|
| Overview starts and API status becomes connected with build label `v0.6.0` | PASS |
| Session 04 image upload, operation list, source excerpt, Run and output | PASS |
| Session 05 image upload, operation list, histogram Run and output | PASS |
| Session 06 image upload, operation list, CMY Run and output | PASS |
| Lesson image/result retained when changing to Arabic/English | PASS |
| Compare accepts image and creates four panels | PASS |
| Three panels independently process Sessions 04, 05 and 06 | PASS |
| Adding a fifth panel is blocked | PASS |
| Drag reorder moves panel identities and their result state together | PASS |
| Compare state/results retained during language rerender | PASS |
| Admin sign-in, `.py` selection and selected file retained through language rerender | PASS |
| Browser console errors, uncaught page errors and intercepted request errors | NONE |

The original 2026-11-17 harness used the real `frontend/index.html`, CSS and JavaScript modules. Requests to the same-origin API were routed to the real FastAPI `TestClient`; the browser environment uses a `sessionStorage` shim because its `page.set_content()` document is opaque-origin. This tested in-page preservation logic; the follow-up live browser check is recorded above.

## Live launcher coverage

The launcher was tested from an isolated project copy with the preferred port 8000 deliberately held by another process. It printed `http://127.0.0.1:8001` and the following live checks returned HTTP 200:

- `/` — frontend HTML served.
- `/api/health` — reports version `0.6.0` and Admin configured.
- `/api/sessions/04/operations` — seven operations.
- `/api/sessions/05/operations` — eight operations.
- `/api/sessions/06/operations` — four operations.
- `/api/sessions/04/process` with a multipart PNG upload and `grayscale` — PNG output.
- `/api/sessions/05/process` with a multipart PNG upload and `manual_gray` — PNG histogram output.
- `/api/sessions/06/process` with a multipart PNG upload and `cmy_conversion` — PNG output.

This directly validates the issue where an old server may still occupy port 8000: the new launcher chooses another available port and prints the exact URL. The topbar build label confirms which backend version answered.

## Automated and source-integrity coverage

The 53 pytest tests in the 2026-11-17 run covered API route behavior, all 19 operation IDs, expected shapes/plots, image validation, invalid/unknown operation handling, source-hash enforcement, Admin authentication and source lifecycle, launcher port conflict behavior, short-token validation, same-origin URL construction, Compare integration contracts, language-state implementation contracts and source-file preservation contracts. The current suite count is recorded in the follow-up section above.

Protected SHA-256 values:

| File | SHA-256 |
|---|---|
| `app.py` | `018e2ae34a55c136e75a41458fa81f6326fcbd0e19382834f1c337ca00c44892` |
| `sec4.py` | `c957a4dee56f9cecd5f29a42a1d4579cd1138dc3fbec8008920fb1c4e66c73a7` |
| `sec5.py` | `9e25fd6506109f4220dca6f0e304380832d3a74b0e4f82711828445eaa8c0b84` |
| `sec6.py` | `d13ca6babdeee0f254350caad758ce1d8aa5aa07ca1b5c18ac563a7dbd966a13` |

## Explicit limitations

- Full reviewed line-by-line bilingual teaching explanations remain incomplete; operation-level summaries and source excerpts are available.
- An independent student experimental editor and student-owned code copies remain unimplemented. The five workspace tools have bounded parameter controls; only fixed allowlisted operations run.
- Compiler Online is disabled. No student-provided Python executes; Docker worker files are not a tested sandbox.
- At the original QA run, Windows batch scripts and direct Chromium navigation to localhost were unavailable. The follow-up section records current Windows live-browser verification; clean-machine acceptance remains.
- Lesson, Compare and Admin selected-file state is in-memory only and is lost on full browser reload/close.
