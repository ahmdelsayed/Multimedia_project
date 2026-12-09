"""Sandboxed execution of student-edited lab code.

The instructor files stay untouched: submitted code runs in its own process with a
restricted builtin set, a whitelisted import list, no filesystem or network access,
CPU/address-space limits and a hard wall-clock timeout. The API process never runs
student code in-process, so a runaway loop or a crash cannot take the service down.
"""
from __future__ import annotations

import ast
import json
import os
import signal
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

RUNNER_PATH = Path(__file__).with_name("sandbox_runner.py")

# One persistent matplotlib config directory for the whole container. Each run
# used a fresh temporary directory before, so every run rebuilt the font cache;
# on a cold container that pushed the first run past the wall-clock limit.
MPL_CACHE_DIR = Path(tempfile.gettempdir()) / "multimedia-lab-mpl"
try:
    MPL_CACHE_DIR.mkdir(parents=True, exist_ok=True)
except OSError:  # pragma: no cover - fall back to matplotlib's default
    pass

MAX_CODE_CHARS = 20_000
MAX_AST_NODES = 4_000
WALL_TIMEOUT_SECONDS = 12.0
MAX_IMAGE_BYTES = 12_000_000

ALLOWED_IMPORTS = {
    "cv2",
    "numpy",
    "math",
    "statistics",
    "random",
    "matplotlib",
    "matplotlib.pyplot",
    "os",
}

FORBIDDEN_NAMES = {
    "eval",
    "exec",
    "compile",
    "open",
    "input",
    "globals",
    "locals",
    "vars",
    "dir",
    "getattr",
    "setattr",
    "delattr",
    "breakpoint",
    "help",
    "memoryview",
    "exit",
    "quit",
    "__import__",
    "__builtins__",
    "__loader__",
    "__spec__",
    "sys",
    "subprocess",
    "socket",
    "shutil",
    "importlib",
    "pickle",
    "ctypes",
    "builtins",
    "pathlib",
}

ALLOWED_DUNDER_NAMES = {"__name__", "__getitem__"}


class CodeRejected(ValueError):
    """Raised when the submitted code fails the static safety checks."""


def normalize_code(code: str) -> str:
    """Remove the common leading indentation an excerpt inherits from its source file."""
    lines = code.splitlines()
    first = next((line for line in lines if line.strip()), "")
    indent = len(first) - len(first.lstrip())
    if indent == 0:
        return code
    prefix = first[:indent]
    dedented = [line[len(prefix):] if line.startswith(prefix) else line for line in lines]
    return "\n".join(dedented)


def validate_code(code: str) -> ast.Module:
    """Parse and statically vet submitted code. Raises :class:`CodeRejected`."""
    if not code or not code.strip():
        raise CodeRejected("Write some code in the editor before running it.")
    if len(code) > MAX_CODE_CHARS:
        raise CodeRejected(f"The editor holds at most {MAX_CODE_CHARS} characters of code.")
    try:
        tree = ast.parse(code, filename="<student-code>", mode="exec")
    except SyntaxError as exc:
        raise CodeRejected(f"SyntaxError: {exc.msg} (line {exc.lineno})") from exc

    nodes = list(ast.walk(tree))
    if len(nodes) > MAX_AST_NODES:
        raise CodeRejected("The script is too large to run in the lab editor.")

    for node in nodes:
        if isinstance(node, ast.Import):
            for alias in node.names:
                root = alias.name.split(".")[0]
                if alias.name not in ALLOWED_IMPORTS or root not in {item.split(".")[0] for item in ALLOWED_IMPORTS}:
                    raise CodeRejected(
                        f"import of '{alias.name}' is not allowed in the lab editor. "
                        "Only cv2, numpy, math, statistics, random, matplotlib and the read-only os.path helper are available."
                    )
        elif isinstance(node, ast.ImportFrom):
            module = node.module or ""
            if module not in ALLOWED_IMPORTS:
                raise CodeRejected(
                    f"import from '{module}' is not allowed in the lab editor. "
                    "Only cv2, numpy, math, statistics, random, matplotlib and the read-only os.path helper are available."
                )
        elif isinstance(node, ast.Attribute):
            attr = node.attr
            if attr.startswith("__") and attr.endswith("__") and attr not in ALLOWED_DUNDER_NAMES:
                raise CodeRejected("Access to internal Python attributes is not allowed in the lab editor.")
        elif isinstance(node, ast.Name):
            if node.id in FORBIDDEN_NAMES:
                raise CodeRejected(f"'{node.id}' is not available in the lab editor.")
            if node.id.startswith("__") and node.id.endswith("__") and node.id not in ALLOWED_DUNDER_NAMES:
                raise CodeRejected("Access to internal Python attributes is not allowed in the lab editor.")
    return tree


def _timeout_result(seconds: float) -> dict[str, Any]:
    return {
        "ok": False,
        "stdout": "",
        "stderr": "",
        "stdout_truncated": False,
        "error": {
            "type": "TimeoutError",
            "message": "Execution stopped at the time limit. Check for an infinite loop or a very heavy operation.",
            "line": None,
        },
        "image_base64": None,
        "image_source": None,
        "image": None,
        "duration_ms": int(seconds * 1000),
        "timed_out": True,
    }


def warm_sandbox() -> None:
    """Pay the cold-start cost once, at API startup, so the first run is not a timeout."""
    try:
        run_student_code("import matplotlib.pyplot as plt\nfig = plt.figure()\nprint('ready')")
    except Exception:  # pragma: no cover - warming must never break startup
        pass


def run_student_code(
    code: str,
    image_bytes: bytes | None = None,
    image_filename: str | None = None,
    timeout: float = WALL_TIMEOUT_SECONDS,
) -> dict[str, Any]:
    """Execute ``code`` in an isolated child process and return its result."""
    code = normalize_code(code)
    try:
        validate_code(code)
    except CodeRejected as exc:
        return {
            "ok": False,
            "stdout": "",
            "stderr": "",
            "stdout_truncated": False,
            "error": {"type": "CodeRejected", "message": str(exc), "line": None},
            "image_base64": None,
            "image_source": None,
            "image": None,
            "duration_ms": 0,
            "timed_out": False,
        }

    if image_bytes is not None and len(image_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image exceeds the 12 MB upload limit.")

    import base64

    payload = {
        "code": code,
        "image_base64": base64.b64encode(image_bytes).decode("ascii") if image_bytes else "",
        "image_filename": image_filename or "image_name.jpg",
    }

    with tempfile.TemporaryDirectory(prefix="lab-editor-") as workdir:
        work_path = Path(workdir)
        result_path = work_path / "result.json"
        env = {
            "PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"),
            "HOME": workdir,
            "TMPDIR": workdir,
            "MPLBACKEND": "Agg",
            "MPLCONFIGDIR": str(MPL_CACHE_DIR),
            "OMP_NUM_THREADS": "1",
            "OPENBLAS_NUM_THREADS": "1",
            "MKL_NUM_THREADS": "1",
            "PYTHONIOENCODING": "utf-8",
            "PYTHONDONTWRITEBYTECODE": "1",
            # Keep the installed scientific stack importable when HOME is isolated.
            "PYTHONPATH": os.pathsep.join(
                path for path in sys.path if path and os.path.isdir(path) and path != str(work_path)
            ),
        }
        payload["cache_dir"] = workdir
        process = subprocess.Popen(
            [sys.executable, str(RUNNER_PATH), str(result_path)],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            cwd=workdir,
            env=env,
            text=True,
            start_new_session=True,
        )
        try:
            process.communicate(json.dumps(payload), timeout=timeout)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(os.getpgid(process.pid), signal.SIGKILL)
            except Exception:  # pragma: no cover - process may already be gone
                process.kill()
            try:
                process.communicate(timeout=5)
            except Exception:  # pragma: no cover
                pass
            return _timeout_result(timeout)

        if not result_path.exists():
            killed_by_signal = process.returncode is not None and process.returncode < 0
            if killed_by_signal:
                return _timeout_result(timeout)
            return {
                "ok": False,
                "stdout": "",
                "stderr": "",
                "stdout_truncated": False,
                "error": {
                    "type": "ExecutionError",
                    "message": "The lab editor could not complete this run. Try a shorter script.",
                    "line": None,
                },
                "image_base64": None,
                "image_source": None,
                "image": None,
                "duration_ms": 0,
                "timed_out": False,
            }

        try:
            result = json.loads(result_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError:  # pragma: no cover - defensive
            return _timeout_result(timeout)
        result.setdefault("timed_out", False)
        return result
