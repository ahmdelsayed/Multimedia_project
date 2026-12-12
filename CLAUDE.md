# AI coding instructions — Multimedia Lab

> **Current state (v0.16.0, 2026-12-09):** the site serves four practical sessions, grounded in `sec4.py`, `sec5.py`, `sec6.py` and `sec7.py`. Panel C of every lesson is a Visual Studio Code style editor whose code the student can edit and run through a sandboxed endpoint, while an unedited Run still uses the hash-verified session adapter. The generated OpenCV workspace tools, the in-lesson Compare workspace and Compiler Online (with `compiler_worker/`, `sandbox_worker.py` and `docker-compose.yml`) remain removed. Any mention of them below is a record of the earlier v0.6.0 build.

Read `docs/project/PROJECT_SPECIFICATION.md`, `docs/architecture/ARCHITECTURE.md`, `docs/architecture/INTEGRATION_MAP.md`, `docs/architecture/SOURCE_CODE_INTEGRITY.md`, `docs/project/DEVELOPMENT_STATUS.md`, and `docs/project/MISSING_FEATURE_AUDIT.md` before changing the project.

## Non-negotiable academic rules

- `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` are protected instructor source files, and they live together in `sources/`. Never edit, reformat, rename, or overwrite them.
- Re-check SHA-256 against `docs/architecture/SOURCE_CODE_INTEGRITY.md` after significant work.
- Do not invent functions. `sec4.py` and `sec5.py` contain module-level statements and no functions/classes. `sec6.py` has the original `rgb_to_cmyk(r, g, b)` function at lines 135–150.
- Preserve the Session 05 nested row/pixel loops and the Session 06 formulas, channel order, rounding and `eps = 1e-10` exactly.
- Sessions 04, 05, 06 and 07 exist, each backed by its own protected source file. There is no future-session slot in the UI. Exclude Session 03 Audio.

## Approved architecture and design

- Frontend: HTML5, CSS3, Vanilla JavaScript ES modules, Fetch API.
- Backend: Python + FastAPI.
- Keep the approved Chromatic Science CSS variables and overall visual design. No redesign or new palette.
- No Streamlit as the new frontend; no React/Angular/Vue in the initial release.
- Local-first: browser communicates with FastAPI on the same computer. Do not send student code to external execution services.

## Current implementation facts

- Built-in processing routes exist for Sessions `/04`, `/05`, and `/06`; keep the two-digit route segments.
- Session 04/05 adapters mirror actual source statements because the modules contain top-level I/O and no callable operations.
- Session 06 adapter mirrors module-level CMY/CMYK source formulas and extracts/calls only the original trusted `rgb_to_cmyk` function after the protected file hash is checked.
- Lesson workspace state for selected files, operation and last successful result survives language-triggered DOM rerendering in memory only; it is not persisted across reloads.
- Source excerpts and operation-level bilingual summaries are shown. Reviewed line-by-line teaching explanations are not complete.

## Implementation rules

- Every interactive feature must connect through a real endpoint and be tested; never use fake outputs.
- Do not mark a feature complete because a button or mockup exists.
- Add regression tests for API behavior and source integrity.
- Do not reintroduce arbitrary student Python, an editable code playground, a comparison workspace, a compiler or generated OpenCV tools: the site shows only what the course lab sources contain (v0.7.0).
- Update `CHANGELOG.md`, `docs/architecture/INTEGRATION_MAP.md`, `docs/project/MISSING_FEATURE_AUDIT.md`, and `docs/project/DEVELOPMENT_STATUS.md` after real functionality changes.
- Preserve the approved visual identity and the `Multimedia` course label shown to students.
- Do not include local database content in archives or GitHub commits.

## Developer commands

```bash
./scripts/setup_linux.sh
./scripts/start_linux.sh
python -m pytest -q
```

On Windows use `scripts\setup_windows.bat` followed by `scripts\start_windows.bat`.
