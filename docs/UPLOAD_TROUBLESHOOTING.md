# Multimedia Lab — running the right copy and fixing connection problems

## Why you might see an old page or a blank screen

The current app runs through FastAPI, not Streamlit and not a static file server. `app.py` and `frontend/index.html` are not launch commands: do not open `index.html` directly and do not use `python -m http.server`.

## Starting it correctly

### Linux

1. Open a terminal in the project folder that contains `start_local.py`, `backend/` and `frontend/`.
2. Stop any older copy running in another terminal with `Ctrl+C`.
3. Run `./setup_linux.sh` the first time only.
4. Run `./start_linux.sh`.
5. Copy the address printed after **Open this exact address** and open it exactly as printed.

### Windows

1. Open the project folder in File Explorer.
2. Run `setup_windows.bat` the first time only.
3. Run `start_windows.bat`.
4. Open the address printed after **Open this exact address** exactly as printed.

## Port conflicts and old copies

The launcher tries port 8000. If that port is taken it picks a free port between 8001 and 8010 and prints the correct address, so `127.0.0.1:8000` is not always the address. If `MM_PORT` is set in `.env`, that port is used and the launcher stops with a clear message instead of quietly choosing another one.

- Stop old Multimedia Lab servers in their own terminals first with `Ctrl+C`.
- Do not run `start_local.py`, `start_windows.bat` and `run_local.sh` at the same time. Use one launcher.
- Do not use `python app.py` or `streamlit run app.py`; that starts the old interface, not the FastAPI app.

## Checking the FastAPI connection

Take the address the launcher printed and add `/api/health`, for example `http://127.0.0.1:8001/api/health`. You should get JSON with `"status":"ok"`. If that address fails, the problem is the backend or the chosen port, not the image upload.

## If the interface is blank

The page shows a diagnostic panel when its JavaScript files do not load. If you see it:

1. Make sure you opened the address printed by the launcher, not an old bookmark.
2. Force a reload with `Ctrl+Shift+R`.
3. Confirm `/api/health` answers on the same port.
4. Read the first error in the terminal.
5. Keep `frontend/` and `backend/` in the same project folder; FastAPI serves both.

## Uploading an image and running an operation

1. Pick a session from the top bar (04, 05, 06 or 07).
2. Add a PNG, JPG, JPEG or WEBP image.
3. Wait for the preview and the operation list.
4. Choose an operation; the instructor's code excerpt loads into the editor on the right.
5. Press **Run code**. Choosing an operation alone does not process anything.
6. If a request fails, the error appears on the session page and the last successful result stays visible.

## Current limits

- Sessions 04 to 07 are all connected to their operations.
- Switching language keeps the session page state while the interface redraws, inside the same page session. Images and results are not stored after a reload or after the browser closes.
- The editor sandbox allows about 8 seconds of wall time and 4 seconds of CPU per run.
