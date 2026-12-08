# Multimedia Lab — architecture (v0.6.0)

## Local runtime

```text
Browser (HTML5 / CSS3 / Vanilla JavaScript)
        │ same-origin HTTP on localhost (one printed port)
        ▼
FastAPI (backend/main.py)
   ├── Session 04 processing route → session04_adapter.py
   ├── Session 05 histogram route   → session05_adapter.py
   ├── Session 06 CMY/CMYK route   → session06_adapter.py
   ├── SQLite lesson catalogue
   └── Static frontend serving
```

FastAPI serves both the frontend and API from the same local origin. Run `setup_linux.sh` then `start_linux.sh` on Linux, or `setup_windows.bat` then `start_windows.bat` on Windows. `start_local.py` tries port 8000 and scans the configured range when it is busy; it prints the exact address to open. The topbar shows the FastAPI version (for this release: `v0.6.0`) so the user can distinguish a newly started server from an older instance on another port.

Opening `frontend/index.html` directly, running `app.py`/Streamlit, or using `python -m http.server` does not start the current backend.

## Frontend

- `frontend/index.html`: application shell, navigation, JS startup fallback, and paused Compiler navigation.
- `frontend/assets/css/variables.css`: approved Chromatic Science design tokens; palette remains unchanged.
- `frontend/assets/css/*.css`: base, component and responsive styles.
- `frontend/assets/js/main.js`: lesson routes, language shell and API health/version indicator.
- `frontend/assets/js/localization.js`: Arabic/English strings and RTL/LTR direction.
- `frontend/assets/js/lessons.js`: API-backed lesson catalogue, image preview, processing, source excerpts, localized operation labels and in-memory lesson state.
- `frontend/assets/js/compare.js`: the in-lesson comparison section supports up to five images and four independent session/image/operation/result states; each panel makes real API requests; drag reorder moves panel state by ID.
- `frontend/assets/js/compiler.js`: paused-state view only; no code execution.

Lesson and in-lesson comparison state survives language-triggered DOM replacement while the page remains open. It does not survive page reload, tab close or browser restart.

## Backend

- `backend/main.py`: FastAPI lesson and processing routes, read-only SQLite catalogue, protected-source hash checks and static frontend serving.
- `backend/services/session04_adapter.py`: seven operations mirrored from `sec4.py` module statements.
- `backend/services/session05_adapter.py`: eight histogram operations mirrored from `sec5.py`, including explicit manual nested loops.
- `backend/services/session06_adapter.py`: four CMY/CMYK operations; mirrors module formulas and uses original `rgb_to_cmyk` function for single-pixel task.
- `data/`: local SQLite catalogue; local runtime data is excluded from release ZIP and Git.

## Protected academic sources

`app.py`, `sec4.py`, `sec5.py`, and `sec6.py` remain byte-identical to the supplied project baseline. Hashes and rules are in `SOURCE_CODE_INTEGRITY.md`. Session 04–06 operation-list and processing routes check the corresponding fixed hash and return HTTP 409 if source is missing or changed.

`sec4.py` and `sec5.py` have top-level statements, not callable lesson functions. The adapters do not import or run their side-effectful modules; they implement the exact cited processing expressions. Session 06's pixel exercise extracts only the original `rgb_to_cmyk` function AST node from the hash-verified source; it does not run the complete file.

## Request flow — lesson

1. The student selects up to five local image previews.
2. The student chooses an image and an operation returned by `/api/sessions/04|05|06/operations`.
3. The frontend sends the file and operation ID as multipart form data to matching `/api/sessions/04|05|06/process` only after Run is pressed.
4. FastAPI validates protected source hash, extension, upload size and image content, then invokes the corresponding adapter in a worker thread.
5. The adapter returns actual PNG/plot/value data plus metadata.
6. The frontend shows original and result, metadata and an exact source excerpt with bilingual operation summary.

The two-digit URL segments `/04`, `/05`, `/06` are intentional and must not be converted to `/4`, `/5`, `/6`.

The lesson operation picker displays verified academic operations and separately labeled OpenCV workspace tools as interactive cards. Workspace tools run through the constrained `/api/workspace/process` endpoint; their generated code is not attributed to the academic course sources.

## In-lesson comparison

- The comparison section is embedded in each lesson page; it has no separate route or navigation item.
- The image library stores up to five browser-local `File` objects and preview URLs.
- Four panels maximum; each panel object owns a stable ID, session number, selected image ID, operation metadata/selection, source excerpt, result payload, result image ID, loading state and error state.
- Each panel independently loads its operation list and submits its own multipart image request to the matching Session 04, 05 or 06 process endpoint.
- Drag events reorder the panel objects; DOM is redrawn from those objects so image/operation/result remain bound to the same panel ID.
- Language switching redraws the page but leaves module state intact.
- Browser harness verified up to four panels, three independent outputs from three different session adapters, state after drag reorder, and language rerender. A full user-side check on the target machine remains part of acceptance.

## Compiler and security boundaries

Compiler Online is paused and not connected to an execution worker. `compiler_worker/Dockerfile` and Compose profile are scaffolding only; no untrusted student code runs in the app. A future Compiler must use OS-level isolation, non-root execution, resource limits, filesystem restrictions, allowlisted packages and no network by default.

## Remote access

The server binds to `127.0.0.1` by default. It does not expose itself to LAN devices. In hosted deployment, FastAPI and any approved secure compiler worker would run on the server, not in the visitor's browser.
