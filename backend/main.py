from __future__ import annotations

from contextlib import asynccontextmanager, contextmanager
import hashlib
import re
import secrets
import sqlite3
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

from backend.services.session04_adapter import OPERATIONS as SESSION04_OPERATIONS, process_session04_image
from backend.services.session05_adapter import OPERATIONS as SESSION05_OPERATIONS, process_session05_image
from backend.services.session06_adapter import OPERATIONS as SESSION06_OPERATIONS, process_session06_image
from backend.services.session07_adapter import OPERATIONS as SESSION07_OPERATIONS, process_session07_image
from backend.services.code_sandbox import MAX_CODE_CHARS, run_student_code, warm_sandbox

PROJECT_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIR = PROJECT_ROOT / "frontend"
DATA_DIR = PROJECT_ROOT / "data"
SOURCE_DIR = DATA_DIR / "official_sources"
DB_PATH = DATA_DIR / "multimedia_lab.sqlite3"


MAX_IMAGE_BYTES = 12_000_000
ALLOWED_IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp"}


def read_app_version() -> str:
    """The version the repository states, so the health check never drifts from VERSION."""
    try:
        return (PROJECT_ROOT / "VERSION").read_text(encoding="utf-8").strip() or "0.0.0"
    except OSError:  # pragma: no cover - the file ships with the app
        return "0.0.0"


APP_VERSION = read_app_version()

# Locked hashes for the instructor-approved academic source files confirmed by
# the approved baseline. Runtime seeding verifies against these values, not against
# whatever happens to be present in the project folder.
ACADEMIC_SOURCE_SHA256 = {
    "sec4.py": "c957a4dee56f9cecd5f29a42a1d4579cd1138dc3fbec8008920fb1c4e66c73a7",
    "sec5.py": "9e25fd6506109f4220dca6f0e304380832d3a74b0e4f82711828445eaa8c0b84",
    "sec6.py": "d13ca6babdeee0f254350caad758ce1d8aa5aa07ca1b5c18ac563a7dbd966a13",
    "sec7.py": "67fa4a402b55ccf55f32b4ec15044cb187256c9bd4ef066e47991efbe043b376",
}

# The instructor's originals live in one folder of their own. The dictionary keys
# stay the plain filenames, so the approved hashes above never change.
ACADEMIC_SOURCE_DIR = "sources"


def academic_source_path(filename: str) -> Path:
    """Resolve a protected course file from the folder that holds the instructor's originals."""
    return PROJECT_ROOT / ACADEMIC_SOURCE_DIR / filename


BUILTIN_SESSIONS = [
    {
        "id": "session-04",
        "number": 4,
        "label": "L1",
        "title": "Digital Images with OpenCV & Matplotlib",
        "description": "Image arrays, image properties, grayscale conversion, thresholding, resizing, rotation, and display concepts.",
        "filename": "sec4.py",
    },
    {
        "id": "session-05",
        "number": 5,
        "label": "L2",
        "title": "Image Histogram with Python & OpenCV",
        "description": "Image histograms, pixel intensity distributions, manual counting, OpenCV histogram functions, and masking.",
        "filename": "sec5.py",
    },
    {
        "id": "session-06",
        "number": 6,
        "label": "L3",
        "title": "Color Models: CMY & CMYK with Python & OpenCV",
        "description": "Subtractive color representation, CMY channels, CMYK ink separations, and RGB reconstruction.",
        "filename": "sec6.py",
    },
    {
        "id": "session-07",
        "number": 7,
        "label": "L4",
        "title": "Image Quantization with Python, NumPy & OpenCV",
        "description": "Bit-depth reduction: linspace bin edges, digitize indexing, quantized images at 5, 4, 3, and 2 bits, and 2-bit and 1-bit array tasks.",
        "filename": "sec7.py",
    },
]

@asynccontextmanager
async def lifespan(_: FastAPI):
    init_database()
    # Warm the code sandbox once so the first editor run after a deploy does not
    # spend its 8 s budget on the cold interpreter, OpenCV and matplotlib cost.
    threading.Thread(target=warm_sandbox, name="sandbox-warmup", daemon=True).start()
    yield


app = FastAPI(
    title="Multimedia Lab API",
    version=APP_VERSION,
    description="Local-first Multimedia learning platform with source-backed Session 04, 05, 06, and 07 processing.",
    lifespan=lifespan,
)


@app.middleware("http")
async def prevent_stale_frontend_cache(request: Request, call_next):
    response = await call_next(request)
    if request.url.path == "/" or request.url.path.startswith("/assets/"):
        response.headers["Cache-Control"] = "no-cache, must-revalidate"
    return response


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


@contextmanager
def get_db():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def source_hash(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def require_approved_academic_source(filename: str) -> None:
    """Block built-in lesson APIs if a protected instructor file is missing or changed."""
    expected = ACADEMIC_SOURCE_SHA256.get(filename)
    path = academic_source_path(filename)
    if not expected or not path.is_file():
        raise HTTPException(status_code=409, detail=f"The protected academic source {filename} is unavailable.")
    try:
        actual = source_hash(path.read_bytes())
    except OSError as exc:
        raise HTTPException(status_code=409, detail=f"The protected academic source {filename} cannot be read.") from exc
    if actual != expected:
        raise HTTPException(status_code=409, detail=f"The protected academic source {filename} differs from the approved baseline. The lesson is disabled pending review.")


def init_database() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with get_db() as connection:
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(lessons)").fetchall()
        }
        legacy_columns = {
            "is_protected", "source_verified", "version_number", "manifest_json",
            "source_path", "sha256",
        }
        if columns.intersection(legacy_columns):
            if "source_path" in columns:
                uploaded_rows = connection.execute(
                    "SELECT id, source_path FROM lessons WHERE id LIKE 'upload-%'"
                ).fetchall()
                for row in uploaded_rows:
                    stored_path = (PROJECT_ROOT / row["source_path"]).resolve()
                    try:
                        stored_path.relative_to(SOURCE_DIR.resolve())
                    except ValueError:
                        pass
                    else:
                        if stored_path.is_file():
                            stored_path.unlink()
                    if re.fullmatch(r"upload-[0-9a-f]{32}", row["id"]):
                        adapter_file = DATA_DIR / "adapters" / f"adapter-{row['id']}.json"
                        if adapter_file.is_file():
                            adapter_file.unlink()
            connection.execute("DROP TABLE lessons")
        connection.execute(
            """CREATE TABLE IF NOT EXISTS lessons (
                id TEXT PRIMARY KEY,
                session_number INTEGER,
                learning_label TEXT,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                source_filename TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'draft',
                is_visible INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )"""
        )
        connection.commit()

    for legacy_file in (SOURCE_DIR.glob("upload-*.py") if SOURCE_DIR.is_dir() else ()):
        legacy_file.unlink()
    adapter_dir = DATA_DIR / "adapters"
    for legacy_file in (adapter_dir.glob("adapter-upload-*.json") if adapter_dir.is_dir() else ()):
        legacy_file.unlink()

    # Seed the bundled Session 04–06 catalogue for the read-only lesson API.
    for item in BUILTIN_SESSIONS:
        path = academic_source_path(item["filename"])
        if not path.is_file():
            continue
        raw = path.read_bytes()
        now = utc_now()
        with get_db() as connection:
            baseline_hash = source_hash(raw)
            source_matches_approved_baseline = baseline_hash == ACADEMIC_SOURCE_SHA256.get(item["filename"])
            initial_status = "published" if source_matches_approved_baseline else "draft"
            initial_visibility = 1 if source_matches_approved_baseline else 0
            connection.execute(
                """INSERT OR IGNORE INTO lessons (
                    id, session_number, learning_label, title, description,
                    source_filename, status, is_visible, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    item["id"], item["number"], item["label"], item["title"],
                    item["description"], item["filename"], initial_status, initial_visibility, now, now,
                ),
            )
            if not source_matches_approved_baseline:
                connection.execute(
                    "UPDATE lessons SET status = 'hidden', is_visible = 0 WHERE id = ?",
                    (item["id"],),
                )
            connection.commit()


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "service": "multimedia-lab-api", "version": APP_VERSION}


SOURCE_SPANS: dict[int, dict[str, tuple[int, int]]] = {
    4: {
        "grayscale": (28, 29), "threshold_127": (28, 31), "resize_300": (36, 37),
        "rotate_90_cw": (39, 40), "threshold_100": (69, 70),
        "resize_150": (72, 73), "rotate_180": (75, 76),
    },
    5: {
        "matplotlib_gray": (31, 35), "manual_gray": (40, 49), "opencv_gray": (54, 63),
        "opencv_color": (68, 76), "masked_square": (81, 87), "task_16_bins": (92, 95),
        "task_total_check": (97, 99), "task_top_half": (101, 104),
    },
    6: {
        "cmy_conversion": (34, 54), "cmyk_conversion": (77, 116),
        "rgb_reconstruction": (118, 126), "pixel_rgb_to_cmyk": (135, 150),
    },
    7: {
        "rgb_conversion": (27, 29), "quantize_5bit": (39, 42), "quantize_4bit": (44, 47),
        "quantize_3bit": (49, 52), "quantize_2bit": (54, 57), "quantization_grid": (62, 90),
        "task_2bit_array": (96, 103), "task_1bit_array": (105, 109),
    },
}


def operations_with_source(session_number: int, filename: str, operations: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
    """Return operation metadata plus exact source excerpts from a verified file."""
    source_path = academic_source_path(filename)
    lines = source_path.read_text(encoding="utf-8").splitlines()
    spans = SOURCE_SPANS[session_number]
    payload: list[dict[str, Any]] = []
    for operation_id, metadata in operations.items():
        start, end = spans[operation_id]
        entry: dict[str, Any] = {
            "id": operation_id,
            **metadata,
            "source_start_line": start,
            "source_end_line": end,
            "source_code": "\n".join(lines[start - 1:end]),
        }
        payload.append(entry)
    return payload


@app.get("/api/sessions/04/operations")
def session04_operations() -> dict[str, Any]:
    """Expose only the operations present in the inspected Session 04 source."""
    require_approved_academic_source("sec4.py")
    return {"session": 4, "operations": operations_with_source(4, "sec4.py", SESSION04_OPERATIONS)}


@app.post("/api/sessions/04/process")
async def process_session04(
    file: UploadFile = File(...),
    operation: str = Form(...),
) -> dict[str, Any]:
    """Run one source-backed Session 04 operation through its verified adapter."""
    require_approved_academic_source("sec4.py")
    original_name = Path(file.filename or "").name
    if not original_name or Path(original_name).suffix.lower() not in ALLOWED_IMAGE_SUFFIXES:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPG, JPEG, or WEBP image.")
    raw = await file.read(MAX_IMAGE_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 12 MB upload limit.")
    try:
        return await run_in_threadpool(process_session04_image, raw, operation)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        # Keep internal paths and tracebacks out of the student response.
        raise HTTPException(status_code=500, detail="Image processing failed. Check the image and try again.") from exc


@app.get("/api/sessions/05/operations")
def session05_operations() -> dict[str, Any]:
    """Expose only the histogram operations found in the protected Session 05 source."""
    require_approved_academic_source("sec5.py")
    return {"session": 5, "operations": operations_with_source(5, "sec5.py", SESSION05_OPERATIONS)}


@app.post("/api/sessions/05/process")
async def process_session05(
    file: UploadFile = File(...),
    operation: str = Form(...),
) -> dict[str, Any]:
    """Run one source-backed Session 05 histogram through its isolated adapter."""
    require_approved_academic_source("sec5.py")
    original_name = Path(file.filename or "").name
    if not original_name or Path(original_name).suffix.lower() not in ALLOWED_IMAGE_SUFFIXES:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPG, JPEG, or WEBP image.")
    raw = await file.read(MAX_IMAGE_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 12 MB upload limit.")
    try:
        return await run_in_threadpool(process_session05_image, raw, operation)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Histogram processing failed. Check the image and try again.") from exc


@app.get("/api/sessions/06/operations")
def session06_operations() -> dict[str, Any]:
    """Expose operations grounded in the protected Session 06 source file."""
    require_approved_academic_source("sec6.py")
    return {"session": 6, "operations": operations_with_source(6, "sec6.py", SESSION06_OPERATIONS)}


@app.post("/api/sessions/06/process")
async def process_session06(
    file: UploadFile = File(...),
    operation: str = Form(...),
) -> dict[str, Any]:
    """Run a source-backed Session 06 color-model operation through its adapter."""
    require_approved_academic_source("sec6.py")
    original_name = Path(file.filename or "").name
    if not original_name or Path(original_name).suffix.lower() not in ALLOWED_IMAGE_SUFFIXES:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPG, JPEG, or WEBP image.")
    raw = await file.read(MAX_IMAGE_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 12 MB upload limit.")
    try:
        return await run_in_threadpool(process_session06_image, raw, operation)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Session 06 color processing failed. Check the image and try again.") from exc


@app.get("/api/sessions/07/operations")
def session07_operations() -> dict[str, Any]:
    """Expose only the quantization operations found in the protected Session 07 source."""
    require_approved_academic_source("sec7.py")
    return {"session": 7, "operations": operations_with_source(7, "sec7.py", SESSION07_OPERATIONS)}


@app.post("/api/sessions/07/process")
async def process_session07(
    file: UploadFile = File(...),
    operation: str = Form(...),
) -> dict[str, Any]:
    """Run one source-backed Session 07 quantization operation through its adapter."""
    require_approved_academic_source("sec7.py")
    original_name = Path(file.filename or "").name
    if not original_name or Path(original_name).suffix.lower() not in ALLOWED_IMAGE_SUFFIXES:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPG, JPEG, or WEBP image.")
    raw = await file.read(MAX_IMAGE_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 12 MB upload limit.")
    try:
        return await run_in_threadpool(process_session07_image, raw, operation)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Quantization failed. Check the image and try again.") from exc


SESSION_SOURCE_FILES = {4: "sec4.py", 5: "sec5.py", 6: "sec6.py", 7: "sec7.py"}
EXECUTION_SLOTS = threading.BoundedSemaphore(2)
EXECUTION_TIMEOUT_SECONDS = 12.0
# A student cannot usefully run the editor more than a few times a minute, and the
# endpoint spends real CPU on a metered container, so each caller gets a small
# allowance instead of an unlimited one.
EXECUTE_RATE_LIMIT = 10
EXECUTE_RATE_WINDOW_SECONDS = 60.0
_execute_rate_lock = threading.Lock()
_execute_rate_hits: dict[str, list[float]] = {}


EXECUTE_CLIENT_COOKIE = "lab_client"
EXECUTE_CLIENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365
EXECUTE_GLOBAL_LIMIT = 120


def _caller_key(request: Request) -> tuple[str, str | None]:
    """Identify the browser that is asking, and mint an identity for a new one.

    The platform edge replaces X-Forwarded-For with its own internal address and
    changes that address on every request, so neither the connection peer nor the
    header names a caller. A first-party cookie does: the editor page always sends
    it back, so ten runs from one browser count as ten.
    """
    token = request.cookies.get(EXECUTE_CLIENT_COOKIE, "").strip()
    if 0 < len(token) <= 64 and all(character.isalnum() or character in "-_" for character in token):
        return f"client:{token}", None
    minted = secrets.token_urlsafe(16)
    return f"client:{minted}", minted


def check_execute_rate_limit(request: Request) -> str | None:
    """Allow EXECUTE_RATE_LIMIT editor runs per caller per minute.

    Returns a cookie value when the caller arrived without one, so the answer can
    hand the browser the identity its next run will be counted under.
    """
    now = time.monotonic()
    key, minted = _caller_key(request)
    with _execute_rate_lock:
        if len(_execute_rate_hits) > 512:
            for stale in [name for name, hits in _execute_rate_hits.items() if not hits or now - hits[-1] > EXECUTE_RATE_WINDOW_SECONDS]:
                _execute_rate_hits.pop(stale, None)
        every = [moment for moment in _execute_rate_hits.get("__all__", []) if now - moment < EXECUTE_RATE_WINDOW_SECONDS]
        if len(every) >= EXECUTE_GLOBAL_LIMIT:
            raise HTTPException(
                status_code=429,
                detail="The lab editor is handling a lot of runs right now. Try again in a minute.",
                headers={"Retry-After": "60"},
            )
        hits = [moment for moment in _execute_rate_hits.get(key, []) if now - moment < EXECUTE_RATE_WINDOW_SECONDS]
        if len(hits) >= EXECUTE_RATE_LIMIT:
            wait = max(1, int(EXECUTE_RATE_WINDOW_SECONDS - (now - hits[0])) + 1)
            raise HTTPException(
                status_code=429,
                detail=f"The lab editor allows {EXECUTE_RATE_LIMIT} runs a minute. Try again in {wait} s.",
                headers={"Retry-After": str(wait)},
            )
        hits.append(now)
        every.append(now)
        _execute_rate_hits[key] = hits
        _execute_rate_hits["__all__"] = every
    return minted


@app.post("/api/sessions/{session_number}/execute")
async def execute_session_code(
    request: Request,
    session_number: int,
    code: str = Form(...),
    file: UploadFile | None = File(default=None),
) -> dict[str, Any]:
    """Run whatever the student has written in the lab editor for one session."""
    client_token = check_execute_rate_limit(request)
    if session_number not in SESSION_SOURCE_FILES:
        raise HTTPException(status_code=404, detail="Unknown session.")
    require_approved_academic_source(SESSION_SOURCE_FILES[session_number])
    if not code.strip():
        raise HTTPException(status_code=422, detail="Write some code in the editor before running it.")
    if len(code) > MAX_CODE_CHARS:
        raise HTTPException(status_code=413, detail=f"The editor holds at most {MAX_CODE_CHARS} characters of code.")

    raw: bytes | None = None
    upload_name: str | None = None
    if file is not None and file.filename:
        upload_name = Path(file.filename).name
        if Path(upload_name).suffix.lower() not in ALLOWED_IMAGE_SUFFIXES:
            raise HTTPException(status_code=415, detail="Upload a PNG, JPG, JPEG, or WEBP image.")
        raw = await file.read(MAX_IMAGE_BYTES + 1)
        if not raw:
            raise HTTPException(status_code=400, detail="The uploaded image is empty.")
        if len(raw) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=413, detail="Image exceeds the 12 MB upload limit.")

    if not EXECUTION_SLOTS.acquire(timeout=12):
        raise HTTPException(status_code=503, detail="The lab editor is busy. Try again in a moment.")
    try:
        result = await run_in_threadpool(run_student_code, code, raw, upload_name, EXECUTION_TIMEOUT_SECONDS)
        response = JSONResponse(result)
        if client_token:
            response.set_cookie(
                EXECUTE_CLIENT_COOKIE,
                client_token,
                max_age=EXECUTE_CLIENT_COOKIE_MAX_AGE,
                httponly=True,
                samesite="lax",
                secure=True,
            )
        return response
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    finally:
        EXECUTION_SLOTS.release()


@app.get("/api/lessons")
def public_lessons() -> list[dict[str, Any]]:
    with get_db() as connection:
        rows = connection.execute(
            """SELECT id, session_number, learning_label, title, description,
                      source_filename, status
               FROM lessons
               WHERE id IN ('session-04', 'session-05', 'session-06', 'session-07')
                 AND status = 'published' AND is_visible = 1
               ORDER BY session_number"""
        ).fetchall()
    return [dict(row) for row in rows]


# Serve the browser application from the same local FastAPI process. API routes
# are registered first, so the static mount cannot shadow them.
app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
