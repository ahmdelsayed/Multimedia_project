# Multimedia Lab — project specification snapshot

> **Current state (v0.9.0, 2026-12-09):** the site serves four practical sessions, grounded in `sec4.py`, `sec5.py`, `sec6.py` and `sec7.py`. Panel C of every lesson is a Visual Studio Code style editor whose code the student can edit and run through a sandboxed endpoint, while an unedited Run still uses the hash-verified session adapter. The generated OpenCV workspace tools, the in-lesson Compare workspace and Compiler Online (with `compiler_worker/`, `sandbox_worker.py` and `docker-compose.yml`) remain removed. Any mention of them below is a record of the earlier v0.6.0 build.

**Product:** Interactive Multimedia Learning & Programming Platform  
**Course display name:** Multimedia  
**University:** Sinai University — Faculty of Information Technology and Computer Science, Qantara Branch  
**Practical instructor:** Eng. Mohamed Ali Abdel Karim  
**Version:** 0.6.0

## Product objective

A local-first educational web application for learning multimedia programming and image processing through actual image uploads, operations grounded in instructor source files, source-code display, bilingual explanations, controlled experiments and future comparison tools.

## Approved architecture

- Frontend: HTML5, CSS3, Vanilla JavaScript ES6+, Fetch API.
- Backend: Python, FastAPI, REST API.
- Processing libraries: OpenCV, NumPy, Matplotlib, Pillow where needed.
- Local execution: browser → local FastAPI → Python adapter → response. No cloud execution in local mode.
- The previous Streamlit `sources/app.py` is retained as legacy material and is not the active frontend.

## Approved visual identity

Chromatic Science, maintained centrally in `frontend/assets/css/variables.css`:

- Background: `#111827`
- Secondary background: `#1B2535`
- Primary accent: `#F4B942`
- Secondary accent: `#EA6A85`
- Cards: `#202C3E`

Text, border, muted, success/error/warning, hover and code colors are derived in CSS variables. The approved layout and visual direction must be preserved.

## Lesson catalogue

| Learning label | Session | Display topic | Current state |
|---|---:|---|---|
| L1 | 04 | Digital Images | Seven adapter operations connected and API-tested |
| L2 | 05 | Image Histogram | Eight histogram operations connected and API-tested |
| L3 | 06 | CMY & CMYK | Four adapter operations connected and API-tested |
| L4 | 07 | Reserved | Awaiting the official source file |
| L5–L8 | 08–11 | Future | No sources or operations authored |

Session 03 Audio is excluded.

## Academic source integrity

The supplied `sec4.py`, `sec5.py`, and `sec6.py` remain byte-identical to the supplied project baseline. Their hashes and exact source findings are recorded in `docs/architecture/SOURCE_CODE_INTEGRITY.md`. New/replacement sources are statically inspected and require Admin provenance review before publication.

## Current implementation scope

- Responsive HTML/CSS/Vanilla JS frontend using the approved Chromatic Science identity.
- Local FastAPI application, health route, same-origin frontend serving, local SQLite catalogue and protected Admin source workflow.
- Session 04 image processing for seven expressions found in `sec4.py`.
- Session 05 histogram processing for eight operations in `sec5.py`, preserving explicit manual loops.
- Session 06 CMY/CMYK processing for four source-grounded operations, preserving formulas and calling the original `rgb_to_cmyk` function for the single-pixel task.
- Bilingual operation labels and summaries, exact source excerpts, and in-memory lesson state across language switching.
- The site exposes only the operations present in `sec4.py`, `sec5.py` and `sec6.py`: no comparison workspace, no compiler and no generated-tool playground.
- Reviewed per-line teaching explanations remain to be implemented. There is no student experiment editor and no code sandbox.

See `docs/project/DEVELOPMENT_STATUS.md`, `docs/project/MISSING_FEATURE_AUDIT.md` and `docs/architecture/INTEGRATION_MAP.md` for verified scope and remaining work.
