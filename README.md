# Multimedia Lab

**Version:** 0.12.0 (2026-12-09)
**Frontend:** HTML5, CSS3, vanilla JavaScript
**Backend:** Python, FastAPI, OpenCV, NumPy, Matplotlib

Multimedia Lab is a hands-on study space for the **Multimedia** course. You upload an image, pick an operation that exists in the instructor's session file, and the local FastAPI backend runs it. The app shows the original image, the real output, and the exact source excerpt behind the operation. Each session is one screen: operations on the left, images in the middle, the editable code and its result on the right.

## What is in the app

Four sessions, all built on the course source files:

- **Session 04 — Digital Images** (`sec4.py`): grayscale, binary threshold, resize, rotation, and the student tasks. Seven operations.
- **Session 05 — Image Histogram** (`sec5.py`): Matplotlib, manual nested-loop, OpenCV and colour histograms, masked region, 16-bin task, total-pixel check, top-half mask. Eight operations.
- **Session 06 — CMY and CMYK** (`sec6.py`): CMY conversion, CMYK ink separation, RGB reconstruction, and single-pixel RGB to CMYK. Four operations.
- **Session 07 — Image Quantization** (`sec7.py`): bit-depth reduction with linspace bin edges and digitize indexing, 5/4/3/2-bit images, and the 2-bit and 1-bit array tasks. Eight operations.

The operation list, the line range of each operation, and the code excerpt all come from the instructor's file. Nothing is invented for the site.

## Running locally

### Linux

```bash
./scripts/setup_linux.sh     # first time only
./scripts/start_linux.sh
```

### Windows

```bat
scripts\setup_windows.bat    :: first time only
scripts\start_windows.bat
```

The launcher prints an **Open this exact address** line. Open that address. The app tries port 8000, and if it is busy it picks a free port and prints the address it actually uses, so never assume 8000.

`scripts/start_local.py` is the launcher behind both scripts. Do not run `python app.py` or `streamlit run app.py`; `app.py` is the old Streamlit interface kept for reference. Do not open `frontend/index.html` directly, and do not serve the folder with `python -m http.server`, because the API is not part of that.

Stop the app with `Ctrl+C` in the terminal that is running it.

## Using a session

1. Pick a session from the top bar (04 to 07).
2. Load an image: PNG, JPG, JPEG or WEBP, up to 12 MB and 20 megapixels. Click the Original panel (or drop a file on it) to choose one; once it is loaded, click the image or the **Change image** button to replace it. One image is used for the whole lab and stays loaded in every session, including after a reload.
3. Choose an operation. The instructor's code excerpt loads into the editor.
4. Press **Run code** to run exactly what is in the editor. Editing a value changes the output; **Reset** brings back the instructor's exact excerpt.

Run without edits goes through the hash-verified adapter for that excerpt. An edited run executes in the sandbox and returns the image the code produces.

## Protected source files

`sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` are the academic originals and are never modified. The backend refuses an operation when the file hash no longer matches the approved copy, and `.gitattributes` stops Git from rewriting their line endings.

## Language

The interface switches between Arabic and English from the top bar. The chosen operation and the last successful result survive a language switch inside the same page session. The loaded image and the panel layout are kept in the browser, so the same photo is there in every session and after a reload.

## Tests

```bash
.venv/bin/python -m pytest -q          # Linux
.venv\Scripts\python.exe -m pytest -q  # Windows
```

## Layout

- `frontend/` — HTML, CSS and JavaScript.
- `scripts/` — the launchers (`start_local.py`, the start and setup scripts) and the browser verification script.
- `assets/` — shared sample images used by the tests and the verification script.
- `backend/` — FastAPI app and the per-session adapters.
- `backend/services/session04_adapter.py` … `session07_adapter.py` — one adapter per session, each tied to the instructor's line ranges.
- `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` — the protected instructor files.
- `data/` — local SQLite lesson catalogue.
- `tests/` — API, sandbox and front-end contract tests.
- `docs/` — architecture, integration map, reports, the specification and screenshots.
- `CHANGELOG.md` — change history.

## Troubleshooting

See `docs/UPLOAD_TROUBLESHOOTING.md` for the launcher address, port conflicts, a blank page, and what to check when an upload fails.
