"""
backend/services/sandbox_worker.py

Worker script executed strictly inside the Bubblewrap sandbox.

Responsibilities:
1. Apply kernel resource limits (RLIMIT_AS, RLIMIT_CPU, RLIMIT_FSIZE, RLIMIT_CORE).
2. Apply PR_SET_NO_NEW_PRIVS to prevent privilege escalation.
3. Read staged input from /sandbox_input/task.json and /sandbox_input/input.png.
4. Execute the extracted multimedia operation within a constrained namespace.
5. Write the verified output strictly to /sandbox_output/result.json.
6. Terminate cleanly with zero side effects.
"""

from __future__ import annotations

import ast
import base64
import builtins
import ctypes
import io
import json
import math
import os
import resource
import sys
from pathlib import Path
from typing import Any

# Apply kernel resource limits before any heavy imports
try:
    # Disable core dumps
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    # Limit max output file size to 25 MB
    resource.setrlimit(resource.RLIMIT_FSIZE, (25 * 1024 * 1024, 25 * 1024 * 1024))
    # Limit CPU time to 10 seconds of active CPU
    resource.setrlimit(resource.RLIMIT_CPU, (10, 10))
    # Virtual address space limit (2.5 GB accommodates OpenCV+NumPy+Matplotlib native mmap)
    resource.setrlimit(resource.RLIMIT_AS, (2500 * 1024 * 1024, 2500 * 1024 * 1024))
except Exception:
    pass

# Apply PR_SET_NO_NEW_PRIVS
try:
    libc = ctypes.CDLL(None)
    PR_SET_NO_NEW_PRIVS = 38
    libc.prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0)
except Exception:
    pass

import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

SAFE_BUILTINS: dict[str, Any] = {
    k: getattr(builtins, k)
    for k in dir(builtins)
    if k not in {"eval", "exec", "open", "input", "exit", "quit"}
}
SAFE_BUILTINS["print"] = lambda *args, **kwargs: None


def _pixel_summary(image: np.ndarray) -> dict[str, Any]:
    height, width = image.shape[:2]
    channels = int(image.shape[2]) if image.ndim > 2 else 1
    first_pixel = [int(v) for v in image[0, 0].tolist()] if image.ndim > 2 else int(image[0, 0])
    return {
        "image_width": int(width),
        "image_height": int(height),
        "shape": [int(v) for v in image.shape],
        "channels": channels,
        "total_pixels": int(width * height),
        "first_pixel": first_pixel,
    }


def _encode_png(image: np.ndarray) -> str:
    success, buffer = cv2.imencode(".png", image)
    if not success:
        raise RuntimeError("Failed to encode processed image to PNG.")
    return base64.b64encode(buffer.tobytes()).decode("ascii")


def _encode_plot_figure(fig: matplotlib.figure.Figure) -> str:
    buffer = io.BytesIO()
    fig.tight_layout()
    fig.savefig(buffer, format="png", dpi=100)
    plt.close(fig)
    buffer.seek(0)
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def run_worker() -> None:
    input_dir = Path("/sandbox_input")
    output_dir = Path("/sandbox_output")
    task_file = input_dir / "task.json"
    image_file = input_dir / "input.png"

    if not task_file.is_file():
        result = {"success": False, "error": "Task specification file missing in sandbox input."}
        (output_dir / "result.json").write_text(json.dumps(result), encoding="utf-8")
        return

    try:
        task = json.loads(task_file.read_text(encoding="utf-8"))
    except Exception as exc:
        result = {"success": False, "error": f"Failed to parse task JSON: {exc}"}
        (output_dir / "result.json").write_text(json.dumps(result), encoding="utf-8")
        return

    if not image_file.is_file():
        result = {"success": False, "error": "Input image missing in sandbox input."}
        (output_dir / "result.json").write_text(json.dumps(result), encoding="utf-8")
        return

    image_bytes = image_file.read_bytes()
    nparr = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_UNCHANGED)
    if image is None:
        result = {"success": False, "error": "Failed to decode input image into numpy array."}
        (output_dir / "result.json").write_text(json.dumps(result), encoding="utf-8")
        return

    original_info = _pixel_summary(image)
    operation_type = task.get("operation_type", "function")
    target_name = task.get("target_name", "")
    code_snippet = task.get("code_snippet", "")
    session_number = int(task.get("session_number", 0))
    operation_label = task.get("operation_label", target_name)
    operation_label_ar = task.get("operation_label_ar", target_name)
    academic_source = task.get("academic_source", "")

    exec_globals: dict[str, Any] = {
        "__builtins__": SAFE_BUILTINS,
        "cv2": cv2,
        "np": np,
        "plt": plt,
        "math": math,
        "os": os,
    }

    result_output: Any = None
    result_type: str = "image"

    try:
        if operation_type == "function":
            compiled = compile(code_snippet, "<doctor_function>", "exec")
            exec(compiled, exec_globals)
            func = exec_globals.get(target_name)
            if not callable(func):
                result = {"success": False, "error": f"Target function '{target_name}' was not callable."}
                (output_dir / "result.json").write_text(json.dumps(result), encoding="utf-8")
                return

            import inspect
            sig = inspect.signature(func)
            param_count = len(sig.parameters)
            plt.close("all")

            if param_count == 0:
                result_output = func()
            else:
                result_output = func(image.copy())

            if plt.get_fignums():
                result_type = "plot"
                result_output = plt.gcf()
        else:
            gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if image.ndim > 2 else image.copy()
            exec_globals.update({
                "img": image.copy(),
                "image": image.copy(),
                "gray": gray,
                "img_rgb": cv2.cvtColor(image, cv2.COLOR_BGR2RGB) if image.ndim > 2 else image.copy(),
            })
            plt.close("all")
            compiled = compile(code_snippet, "<doctor_block>", "exec")
            exec(compiled, exec_globals)

            if plt.get_fignums():
                result_type = "plot"
                result_output = plt.gcf()
            else:
                candidates = ["result", "res", "output", "dst", "binary", "edges", "blur", "gray", "out"]
                found = None
                for name in candidates:
                    if name in exec_globals and isinstance(exec_globals[name], np.ndarray):
                        found = exec_globals[name]
                        break
                if found is None:
                    for k, v in exec_globals.items():
                        if k not in {"img", "image", "gray", "img_rgb"} and isinstance(v, np.ndarray):
                            found = v
                            break
                result_output = found if found is not None else image

        # Format output payload identically to system contracts
        if isinstance(result_output, matplotlib.figure.Figure) or result_type == "plot":
            fig = result_output if isinstance(result_output, matplotlib.figure.Figure) else plt.gcf()
            plot_b64 = _encode_plot_figure(fig)
            result = {
                "success": True,
                "session": session_number,
                "operation_label": operation_label,
                "operation_label_ar": operation_label_ar,
                "academic_source": academic_source,
                "result_type": "plot",
                "plot_base64": plot_b64,
                "plot_mime_type": "image/png",
                "original": original_info,
                "summary": {
                    "image_width": original_info["image_width"],
                    "image_height": original_info["image_height"],
                    "total_pixels": original_info["total_pixels"],
                    "visualization_type": "Matplotlib Plot",
                },
            }
        elif isinstance(result_output, np.ndarray):
            img_b64 = _encode_png(result_output)
            out_summary = _pixel_summary(result_output)
            result = {
                "success": True,
                "session": session_number,
                "operation_label": operation_label,
                "operation_label_ar": operation_label_ar,
                "academic_source": academic_source,
                "result_type": "image",
                "image_base64": img_b64,
                "mime_type": "image/png",
                "original": original_info,
                "output": out_summary,
                "summary": out_summary,
                "output_summary": out_summary,
            }
        elif isinstance(result_output, (list, tuple)) and all(isinstance(x, (int, float)) for x in result_output):
            result = {
                "success": True,
                "session": session_number,
                "operation_label": operation_label,
                "operation_label_ar": operation_label_ar,
                "academic_source": academic_source,
                "result_type": "values",
                "cmyk_values": [float(x) for x in result_output],
                "original": original_info,
                "summary": {
                    "values": [float(x) for x in result_output],
                    "count": len(result_output),
                },
            }
        elif isinstance(result_output, dict):
            result = {
                "success": True,
                "session": session_number,
                "operation_label": operation_label,
                "operation_label_ar": operation_label_ar,
                "academic_source": academic_source,
                "result_type": "values",
                "values": result_output,
                "original": original_info,
                "summary": result_output,
            }
        else:
            result = {
                "success": True,
                "session": session_number,
                "operation_label": operation_label,
                "operation_label_ar": operation_label_ar,
                "academic_source": academic_source,
                "result_type": "values",
                "original": original_info,
                "summary": {
                    "result": str(result_output),
                },
            }
    except Exception as exc:
        result = {"success": False, "error": f"{type(exc).__name__}: {exc}"}

    (output_dir / "result.json").write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    run_worker()
