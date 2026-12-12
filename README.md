<div align="center">

<img src="frontend/assets/img/icon-192.png" width="76" alt="Multimedia Lab">

# Multimedia Lab

**Understand the image, one pixel at a time.**

An interactive lab for the Multimedia course: every session of the course's own Python material runs on your own image, in the browser, with the instructor's code right beside the result.

[![Live Demo](https://img.shields.io/badge/%E2%96%B6%20Live%20Demo-Open%20the%20site-2ea44f?style=for-the-badge)](https://multimediaproject-production.up.railway.app/)
[![Documentation](https://img.shields.io/badge/Documentation-Read%20the%20PDF-2563eb?style=for-the-badge&logo=readthedocs&logoColor=white)](docs/Multimedia-Lab-Documentation.pdf)

<br>

[![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white)](#tech-stack)
[![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)](#tech-stack)
[![OpenCV](https://img.shields.io/badge/OpenCV-image%20processing-5C3EE8?logo=opencv&logoColor=white)](#tech-stack)
[![NumPy](https://img.shields.io/badge/NumPy-arrays-013243?logo=numpy&logoColor=white)](#tech-stack)
[![Railway](https://img.shields.io/badge/Deployed%20on-Railway-0B0D0E?logo=railway&logoColor=white)](#deployment)

</div>

![The Multimedia Lab landing page](docs/screenshots/home.jpg)

## What it is

The course material for Multimedia sessions 04 to 07 is a set of Python scripts: OpenCV and NumPy code that turns an image into a grayscale copy, a histogram, a CMYK separation, a quantized version of itself. Reading that code in a file and running it somewhere else makes it hard to see which line produced which result.

Multimedia Lab closes that gap. Each session gets one screen: the session's operations on the left, your image and the real output in the middle, the instructor's code and a runnable editor on the right. Pick an operation, and the exact excerpt that implements it loads beside the image it is about to change. Press **Run** and you see the real output from that code, on your own photo.

Nothing on the site simulates a result. Every output is produced by the course's own code, executed on the server.

## The idea

- **The operation list comes from the source file.** Each card carries the excerpt's line range from that session's script (`sec6.py:36-54`), and the code panel shows those lines verbatim.
- **Two images, one truth.** Original on top, output underneath. The output is the image the code actually returned, plus its shape and channel count.
- **The code is editable.** Change a value, press Run, and the editor's version runs instead. **Reset** puts the instructor's excerpt back. The editor marks the difference between the two.
- **One image for the whole lab.** Load a photo once in the Original panel and it follows you into every session, and it is still there after a reload.

## The labs

| Session | Title | Source | Operations |
| :--- | :--- | :--- | :---: |
| **04** | Digital Images with OpenCV & Matplotlib | `sec4.py` | 7 |
| **05** | Image Histogram with Python & OpenCV | `sec5.py` | 8 |
| **06** | Color Models: CMY & CMYK with Python & OpenCV | `sec6.py` | 4 |
| **07** | Image Quantization with Python, NumPy & OpenCV | `sec7.py` | 8 |

### Session 04 — Digital images

How an image is stored as an array: shape, channels, colour order, and what the basic operations do to those numbers — grayscale conversion, binary thresholding, resizing and rotation.

**Operations:** Grayscale · Binary Threshold (127) · Resize (300 × 300) · Rotate 90° clockwise · Student Task: Threshold (100) · Student Task: Resize (150 × 150) · Student Task: Rotate 180°

![Session 04 running grayscale conversion on the live site](docs/screenshots/lab-04.jpg)

### Session 05 — Image histograms

What a histogram says about an image: pixel intensity distributions, counting intensities by hand, the OpenCV histogram functions, and reading a histogram of a masked region only.

**Operations:** Matplotlib Grayscale Histogram · Manual Histogram Counting · OpenCV Grayscale Histogram · Color Histogram (BGR Channels) · Masked Region Histogram (50:150) · Student Task: 16-bin Histogram · Student Task: Histogram Total Verification · Student Task: Top-half Histogram Mask

![Session 05 running a grayscale histogram on the live site](docs/screenshots/lab-05.jpg)

### Session 06 — Color models: CMY and CMYK

Subtractive colour: why cyan, magenta and yellow are the complement of red, green and blue, how the black plate is separated out for printing, and how the original image can be reconstructed from the CMYK channels.

**Operations:** CMY Conversion · CMYK Conversion & Ink Separations · RGB Reconstruction from CMYK · Single-pixel RGB → CMYK

![Session 06 running CMY conversion on the live site](docs/screenshots/lab-06.jpg)

### Session 07 — Image quantization

Reducing bit depth: building bin edges with `linspace`, indexing them with `digitize`, and watching an image drop from 256 levels to 32, 16, 8 and 4 — then the same operation applied to a raw NumPy array instead of a photo.

**Operations:** BGR to RGB and image properties · 5-bit quantization (32 levels) · 4-bit quantization (16 levels) · 3-bit quantization (8 levels) · 2-bit quantization (4 levels) · Quantization comparison figure · Student task: 2-bit on a NumPy array · Student task: 1-bit on a NumPy array

![Session 07 running the quantization comparison on the live site](docs/screenshots/lab-07.jpg)

## How it was built

### The site

The site itself — the interface, the editor, the API, the runner, the layout, the deployment — was built by **Ahmed Elsayed** with **vibe coding**: prompt-driven, AI-assisted development, where he set the design and the behaviour, reviewed every screen, and kept pushing until it looked and worked the way he wanted. The result is this repository.

Some of the decisions that shaped it:

- **One screen per session, no scrolling.** Operations, images and code share one viewport. Columns are resizable and collapsible, the two image panels are stacked and draggable, and the layout is remembered in the browser.
- **A real editor, not a textarea.** `frontend/assets/js/code_editor.js` is a small VS Code-style editor written from scratch: file tab, line gutter, Python syntax highlighting, status bar, run/reset toolbar, and a terminal panel for the output.
- **Bilingual by design.** The whole interface switches between English and Arabic, including right-to-left layout and mirrored drag direction.
- **No build step.** Plain HTML, CSS and ES modules. No framework, no bundler, no `node_modules`: the browser loads the files the server serves.

### The lab code

The Python that does the actual image processing is the **course's own session code**, supplied by the instructor and kept together in [`sources/`](sources/): `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py`, plus the original `app.py`. It is not ours, and the project treats it as read-only material:

- The files are never edited. `.gitattributes` stops Git from rewriting their line endings.
- Each file's SHA-256 is pinned in `tests/test_source_integrity.py` and checked again at runtime; an operation is refused if the file no longer matches.
- Every operation is a real excerpt of those files, and the site shows the excerpt with its line numbers rather than a rewritten version.

### The API and the runner

A FastAPI service does three jobs:

1. **Catalogue.** `GET /api/lessons` and `GET /api/sessions/{nn}/operations` describe the sessions and the excerpts, each with its source file, line range and explanation.
2. **Run the excerpt as written.** `POST /api/sessions/{nn}/process` sends the image through the session adapter, which executes the instructor's excerpt unchanged and returns the real output, its shape and channels.
3. **Run the edited code.** `POST /api/sessions/{n}/execute` runs whatever is in the editor — inside a sandbox, never in the API process: a separate child process with a restricted builtin set, an allowlisted set of imports and names, no filesystem or network access, CPU and address-space limits, a 12-second wall clock, a 20,000-character cap, and a per-browser rate limit of 10 runs a minute.

Uploads are capped at 12 MB and 20 megapixels, and the memory-hungry colour maths is computed on a copy scaled to 1600 px on the long side, so a phone photo cannot take the service down. The page says so when it happens.

## Tech stack

| Layer | What is used |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, vanilla JavaScript (ES modules) — no framework, no build step |
| **Editor** | Hand-written VS Code-style editor: `frontend/assets/js/code_editor.js` |
| **Design** | Hand-written CSS design system with design tokens (`frontend/assets/css/variables.css`), inline SVG artwork, dark theme, RTL support |
| **Backend** | Python 3, FastAPI, Uvicorn, `python-multipart` |
| **Image and plotting** | OpenCV (headless), NumPy, Pillow, Matplotlib |
| **Sandbox** | Custom AST allowlist plus a child process with resource limits (`backend/services/code_sandbox.py`, `sandbox_runner.py`) |
| **Tests** | pytest, with FastAPI's TestClient (`httpx`) for the API |
| **Hosting** | Railway — Uvicorn behind the `Procfile` |
| **Repository** | GitHub |

## Deployment

The live site runs on [Railway](https://railway.com/) from this repository's `main` branch:

- `Procfile` is the whole server configuration: `web: uvicorn backend.main:app --host 0.0.0.0 --port 8080`.
- Railway builds the Python service from `requirements.txt`, and the app serves both the API and the static frontend from the same origin.
- Auto-deploy is off on this service, so a push is followed by **Settings → Source → Check for updates → Update** in the Railway dashboard, which pulls the new commit and restarts the container.
- `GET /api/health` returns the running version, which is how a deploy is confirmed.

## Run it locally

You need Python 3.10 or newer. The launcher picks a free port, prints the exact address to open, and starts the API and the frontend together.

**Linux / macOS**

```bash
git clone https://github.com/ahmdelsayed/Multimedia_project.git
cd Multimedia_project
./scripts/setup_linux.sh     # first time only: virtualenv + dependencies
./scripts/start_linux.sh
```

**Windows**

```bat
git clone https://github.com/ahmdelsayed/Multimedia_project.git
cd Multimedia_project
scripts\setup_windows.bat    :: first time only
scripts\start_windows.bat
```

Open the **Open this exact address** line the launcher prints. It tries port 8000 and moves to a free port if that one is taken, so never assume 8000.

`scripts/start_local.py` is the launcher behind both scripts. Do not run `python sources/app.py` (that is the original Streamlit interface, kept for reference), do not open `frontend/index.html` directly, and do not serve the folder with `python -m http.server`: the API is not part of either.

To run the tests:

```bash
.venv/bin/python -m pytest -q            # Linux / macOS
.venv\Scripts\python.exe -m pytest -q    # Windows
```

## Repo layout

```
.
├── frontend/                  # the site: HTML, CSS and ES modules
│   ├── index.html
│   └── assets/
│       ├── css/               # design tokens, components, motion, responsive
│       ├── js/                # lessons, editor, lightbox, router, localisation
│       └── img/               # icons and the social card
├── backend/
│   ├── main.py                # FastAPI app: lessons, operations, process, execute
│   └── services/
│       ├── session04_adapter.py … session07_adapter.py
│       ├── code_sandbox.py    # AST checks, limits, child process
│       └── sandbox_runner.py  # the process that runs edited code
├── sources/                   # the course's own files, untouched
│   ├── sec4.py … sec7.py      # one per practical session
│   └── app.py                 # the original Streamlit interface, kept for reference
├── scripts/                   # setup and start scripts, browser verification
├── tests/                     # API, sandbox, source-integrity and frontend tests
│   └── fixtures/              # the sample photo the tests run on
├── docs/
│   ├── Multimedia-Lab-Documentation.pdf   # the whole project, written up
│   ├── architecture/          # how the pieces fit together, source-integrity record
│   ├── project/               # specification, status, audits, future ideas
│   ├── guides/                # local setup troubleshooting
│   └── screenshots/           # the images used in this README, older captures in legacy/
├── data/                      # created on the first run: the SQLite catalogue, not committed
├── requirements.txt           # runtime dependencies
└── CHANGELOG.md               # what changed, version by version
```

## Tests

119 tests cover the API, the sandbox rules, the source-file hashes and the frontend contract (which elements and behaviours the pages must keep).

```bash
.venv/bin/python -m pytest -q
```

## Documentation

- **[Multimedia Lab — Documentation (PDF)](docs/Multimedia-Lab-Documentation.pdf)** — what the site does, how a session works, the tools behind it, and how to run it yourself.
- [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md) — how the pieces fit together.
- [`docs/architecture/SOURCE_CODE_INTEGRITY.md`](docs/architecture/SOURCE_CODE_INTEGRITY.md) — how the course files are protected.
- [`docs/guides/UPLOAD_TROUBLESHOOTING.md`](docs/guides/UPLOAD_TROUBLESHOOTING.md) — the launcher address, port conflicts, a blank page, and what to check when an upload fails.
- [`docs/project/PROJECT_SPECIFICATION.md`](docs/project/PROJECT_SPECIFICATION.md) — the project as it was specified.
- [`docs/`](docs/README.md) — the index of everything in that folder.
- [`CHANGELOG.md`](CHANGELOG.md) — the full change history.

## Team

- Anas Abdelmoaty Ibrahim Abdelmoaty Omar
- Gamal Esam Gamal Elsayd
- Ahmed Elsayed Ali Abdelall
- Shenouda Romany Zakrey Bakhet

Multimedia · 2026
