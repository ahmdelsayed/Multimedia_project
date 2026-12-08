# Multimedia Lab — project specification snapshot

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
- The previous Streamlit `app.py` is retained as legacy material and is not the active frontend.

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

The supplied `sec4.py`, `sec5.py`, and `sec6.py` remain byte-identical to the supplied project baseline. Their hashes and exact source findings are recorded in `docs/SOURCE_CODE_INTEGRITY.md`. New/replacement sources are statically inspected and require Admin provenance review before publication.

## Current implementation scope

- Responsive HTML/CSS/Vanilla JS frontend using the approved Chromatic Science identity.
- Local FastAPI application, health route, same-origin frontend serving, local SQLite catalogue and protected Admin source workflow.
- Session 04 image processing for seven expressions found in `sec4.py`.
- Session 05 histogram processing for eight operations in `sec5.py`, preserving explicit manual loops.
- Session 06 CMY/CMYK processing for four source-grounded operations, preserving formulas and calling the original `rgb_to_cmyk` function for the single-pixel task.
- Bilingual operation labels and summaries, exact source excerpts, and in-memory lesson state across language switching.
- Compiler Online remains paused. The four-panel, multi-session comparison workflow is embedded inside each lesson workspace rather than exposed as a separate page.
- Reviewed per-line teaching explanations, student experiment editor, full reviewed line-by-line teaching explanations, the student experiment editor and isolated Compiler sandbox remain to be implemented.

See `docs/DEVELOPMENT_STATUS.md`, `docs/MISSING_FEATURE_AUDIT.md` and `docs/INTEGRATION_MAP.md` for verified scope and remaining work.
