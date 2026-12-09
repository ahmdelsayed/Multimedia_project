"""Child process that executes student-edited lab code in a locked-down sandbox.

This module is started as a separate process by :mod:`backend.services.code_sandbox`
so that a runaway script can be killed without touching the API process. It reads a
JSON payload from stdin, runs the submitted code with a restricted set of builtins
and imports, and writes a JSON result file.

Nothing here imports the protected instructor files. The uploaded image is provided
to the script as ``img`` / ``bgr_image`` / ``image`` (OpenCV BGR order) and
``cv2.imread`` is answered from that same image, so the instructor's own lines run
unchanged without touching the filesystem.
"""
from __future__ import annotations

import base64
import builtins
import io
import json
import os
import sys
import time
import traceback
from pathlib import Path

builtins_import = builtins.__import__

ALLOWED_IMPORT_NAMES = {
    "os",
    "cv2",
    "numpy",
    "math",
    "statistics",
    "random",
    "matplotlib",
    "matplotlib.pyplot",
}
ALLOWED_IMPORT_ROOTS = {"cv2", "numpy", "math", "statistics", "random", "matplotlib", "os"}

MAX_STDOUT_CHARS = 20_000
MAX_IMAGE_BYTES = 4_000_000
STUDENT_FILENAME = "<student-code>"

# Memory and CPU ceilings applied after the heavy libraries are imported.
ADDRESS_SPACE_LIMIT = 900 * 1024 * 1024
# The instructor's colour maths is float64 and needs about 135 MB per megapixel.
# The uploaded image is capped to this longest side so a phone photo fits inside
# the address-space ceiling above. The editor caps lower than the operation path
# because the CMYK excerpt renders four matplotlib panels, and at 1600 px that
# rendering alone ran past the wall-clock limit on a small container.
MAX_EDITOR_SIDE = 1200
# A phone photo through the CMYK excerpt needs several seconds of CPU for its
# four ink-separation panels; 4 s killed it before the wall-clock limit could.
CPU_SECONDS = 8
FILE_SIZE_LIMIT = 8 * 1024 * 1024
# A student script has no reason to fork, and a fork bomb has no way to reach a
# shell because os and subprocess are stubs. This ceiling is the backstop.
PROCESS_LIMIT = 64


def _apply_limits() -> None:
    try:
        import resource

        resource.setrlimit(resource.RLIMIT_AS, (ADDRESS_SPACE_LIMIT, ADDRESS_SPACE_LIMIT))
        resource.setrlimit(resource.RLIMIT_CPU, (CPU_SECONDS, CPU_SECONDS + 1))
        resource.setrlimit(resource.RLIMIT_NOFILE, (64, 64))
        resource.setrlimit(resource.RLIMIT_FSIZE, (FILE_SIZE_LIMIT, FILE_SIZE_LIMIT))
        resource.setrlimit(resource.RLIMIT_NPROC, (PROCESS_LIMIT, PROCESS_LIMIT))
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    except Exception:  # pragma: no cover - best effort on non-POSIX platforms
        pass


class CapturedOutput(io.StringIO):
    """stdout replacement that keeps the first ``MAX_STDOUT_CHARS`` characters."""

    def __init__(self) -> None:
        super().__init__()
        self.truncated = False
        self._kept = 0

    def write(self, text: str) -> int:  # type: ignore[override]
        if not isinstance(text, str):
            text = str(text)
        room = MAX_STDOUT_CHARS - self._kept
        if room <= 0:
            self.truncated = True
            return len(text)
        if len(text) > room:
            text = text[:room]
            self.truncated = True
        self._kept += len(text)
        return super().write(text)


# The names the four course sessions and their student tasks use, plus a curated
# set of pure array maths a student may reasonably reach for while editing. This
# is an allowlist on purpose: anything else - ctypeslib, f2py, memmap, load,
# save, testing, distutils, lib - never reaches the real module.
NUMPY_ALLOWED = {
    # used by sec4.py - sec7.py and the operation excerpts
    "array", "digitize", "linspace", "maximum", "round", "tile", "uint8",
    "vectorize", "zeros",
    # pure array maths
    "abs", "absolute", "add", "all", "allclose", "amax", "amin", "any", "arange",
    "argmax", "argmin", "argsort", "argwhere", "array_equal", "asarray",
    "ascontiguousarray", "atleast_1d", "atleast_2d", "average", "bincount",
    "block", "bool_", "broadcast_to", "ceil", "clip", "column_stack",
    "concatenate", "copy", "cos", "count_nonzero", "cross", "cumprod", "cumsum",
    "deg2rad", "diag", "diff", "divide", "dot", "dstack", "dtype", "e", "einsum",
    "empty", "equal", "exp", "expand_dims", "eye", "fabs", "flip", "float16",
    "float32", "float64", "floor", "fmax", "fmin", "full", "gradient", "greater",
    "histogram", "histogram2d", "hstack", "hypot", "identity", "imag", "inf",
    "int8", "int16", "int32", "int64", "intp", "isclose", "isfinite", "isinf",
    "isnan", "issubdtype", "log", "log10", "log2", "logical_and", "logical_not",
    "logical_or", "matmul", "max", "mean", "median", "meshgrid", "min", "minimum",
    "mod", "moveaxis", "multiply", "nan", "nanmax", "nanmean", "nanmin",
    "ndarray", "negative", "newaxis", "nonzero", "ones", "ones_like", "outer",
    "pad", "percentile", "pi", "power", "prod", "ptp", "rad2deg", "ravel", "real",
    "repeat", "reshape", "roll", "row_stack", "searchsorted", "sign", "sin",
    "sinh", "sort", "split", "sqrt", "square", "squeeze", "stack", "std",
    "subtract", "sum", "swapaxes", "take", "tan", "tanh", "trace", "transpose",
    "tril", "triu", "uint16", "uint32", "uint64", "unique", "var", "vstack",
    "where", "zeros_like",
}

# Same rule for cv2: the course names, a curated set of image operations, and
# upper-case integer constants. File, video, window and serialisation entry
# points are handled by explicit methods below and never fall through.
CV2_ALLOWED = {
    # used by sec4.py - sec7.py
    "calcHist", "circle", "cvtColor", "imread", "merge", "resize", "rotate",
    "split", "threshold",
    # image operations a student may reach for
    "absdiff", "adaptiveThreshold", "add", "addWeighted", "applyColorMap",
    "approxPolyDP", "arcLength", "bilateralFilter", "bitwise_and", "bitwise_not",
    "bitwise_or", "bitwise_xor", "blur", "boundingRect", "boxFilter", "Canny",
    "calcBackProject", "compare", "contourArea", "convertScaleAbs", "convexHull",
    "copyMakeBorder", "cornerHarris", "countNonZero", "divide", "dilate",
    "drawContours", "ellipse", "ellipse2Poly", "equalizeHist", "erode",
    "extractChannel", "fillConvexPoly", "fillPoly", "filter2D", "findContours",
    "fitLine", "flip", "GaussianBlur", "getPerspectiveTransform",
    "getRotationMatrix2D", "getStructuringElement", "getTextSize", "hconcat",
    "HoughCircles", "HoughLines", "HoughLinesP", "HuMoments", "imdecode",
    "imencode", "inRange", "insertChannel", "isContourConvex", "kmeans",
    "Laplacian", "line", "log", "LUT", "magnitude", "matchTemplate", "matmul",
    "mean", "meanStdDev", "medianBlur", "minAreaRect", "minMaxLoc", "mixChannels",
    "morphologyEx", "multiply", "norm", "normalize", "phase", "polylines", "pow",
    "putText", "rectangle", "reduce", "repeat", "scaleAdd", "Scharr",
    "sepFilter2D", "setRNGSeed", "Sobel", "sort", "sortIdx", "sqrBoxFilter",
    "sqrt", "subtract", "transpose", "vconcat", "warpAffine", "warpPerspective",
    # windows: the real window calls never run, these answer harmlessly
    "namedWindow", "waitKey", "destroyAllWindows", "destroyWindow",
}

PYPLOT_ALLOWED = {
    # used by sec4.py - sec7.py
    "axis", "figure", "hist", "imshow", "plot", "show", "subplot", "subplots",
    "suptitle", "tight_layout", "title", "xlabel", "xlim", "ylabel",
    # ordinary plotting a student may add
    "bar", "clf", "close", "cm", "colorbar", "figtext", "gca", "gcf", "grid",
    "legend", "subplots_adjust", "text", "xticks", "yticks", "ylim",
}

MATPLOTLIB_ALLOWED = {"pyplot", "use"}


class _AllowlistProxy:
    """Expose only named attributes of a real module; nothing else is reachable."""

    def __init__(self, module, allowed, label, allow_constants=False):
        object.__setattr__(self, "_module", module)
        object.__setattr__(self, "_allowed", frozenset(allowed))
        object.__setattr__(self, "_label", label)
        object.__setattr__(self, "_allow_constants", allow_constants)

    def __getattr__(self, name):
        label = object.__getattribute__(self, "_label")
        if name.startswith("_"):
            raise AttributeError(f"{label}.{name} is not available in the lab editor.")
        allowed = object.__getattribute__(self, "_allowed")
        module = object.__getattribute__(self, "_module")
        if name in allowed:
            return getattr(module, name)
        if object.__getattribute__(self, "_allow_constants"):
            value = getattr(module, name, None)
            if isinstance(value, (int, float, str, tuple)) and not callable(value):
                return value
        raise AttributeError(
            f"{label}.{name} is not available in the lab editor. "
            "Only the names the course sessions use are exposed."
        )

    def __dir__(self):
        return sorted(object.__getattribute__(self, "_allowed"))


def _build_numpy(module):
    """Wrap numpy so only the allowed array names are reachable."""
    return _AllowlistProxy(module, NUMPY_ALLOWED, "numpy")


def _build_pyplot(module, captured):
    """Wrap pyplot so only the allowed plotting names are reachable."""

    class PyplotProxy(_AllowlistProxy):
        def show(self, *_args, **_kwargs):
            figure = module.gcf()
            buffer = io.BytesIO()
            figure.savefig(buffer, format="png", bbox_inches="tight", dpi=110)
            captured["image"] = ("matplotlib", buffer.getvalue())
            module.close(figure)

        def imread(self, *_args, **_kwargs):
            raise PermissionError(
                "Reading image files is not allowed in the lab editor. The uploaded image is available as img."
            )

        def savefig(self, *_args, **_kwargs):
            raise PermissionError("Writing files is not allowed in the lab editor.")

    return PyplotProxy(module, PYPLOT_ALLOWED, "plt")


def _build_matplotlib(module, pyplot_proxy):
    """Wrap matplotlib so only pyplot (already wrapped) and use are reachable."""

    class MatplotlibProxy(_AllowlistProxy):
        def __getattr__(self, name):
            if name == "pyplot":
                return pyplot_proxy
            return super().__getattr__(name)

    return MatplotlibProxy(module, MATPLOTLIB_ALLOWED, "matplotlib")


def _build_cv2(module, image):
    """Wrap cv2 so only the allowed image names are reachable."""

    class CV2Proxy(_AllowlistProxy):
        def imread(self, *_args, **_kwargs):
            if image is None:
                raise FileNotFoundError("No image was uploaded for this run.")
            return image.copy()

        def imwrite(self, *_args, **_kwargs):
            raise PermissionError("Writing files is not allowed in the lab editor.")

        def imshow(self, _window_name, mat):
            captured["image"] = mat
            captured["source"] = "cv2.imshow"

        def FileStorage(self, *_args, **_kwargs):
            raise PermissionError("Reading files is not allowed in the lab editor.")

        def VideoCapture(self, *_args, **_kwargs):
            raise PermissionError("Reading video files is not allowed in the lab editor.")

        def namedWindow(self, *_args, **_kwargs):
            return None

        def waitKey(self, *_args, **_kwargs):
            return -1

        def destroyAllWindows(self, *_args, **_kwargs):
            return None

        def destroyWindow(self, *_args, **_kwargs):
            return None

    return CV2Proxy(module, CV2_ALLOWED, "cv2", allow_constants=True)


def _build_os_stub():
    class _Path:
        sep = "/"

        @staticmethod
        def exists(_path):
            return True

        @staticmethod
        def isfile(_path):
            return False

        @staticmethod
        def isdir(_path):
            return False

        @staticmethod
        def join(*parts):
            return "/".join(str(part).strip("/") for part in parts)

        @staticmethod
        def basename(path):
            return str(path).split("/")[-1]

    class OsStub:
        path = _Path()
        sep = "/"

        def __getattr__(self, name):
            raise AttributeError(
                f"os.{name} is not available in the lab editor. File and process access is blocked."
            )

    return OsStub()


def _image_to_png(mat) -> bytes | None:
    """Convert an OpenCV/numpy image to PNG bytes."""
    import cv2
    import numpy as np

    if mat is None:
        return None
    array = np.asarray(mat)
    if array.size == 0:
        return None
    if array.dtype != np.uint8:
        array = np.clip(array, 0, 255)
        if array.max() <= 1.0:
            array = array * 255.0
        array = array.astype(np.uint8)
    if array.ndim == 2:
        pass
    elif array.ndim == 3 and array.shape[2] == 1:
        array = array[:, :, 0]
    elif array.ndim == 3 and array.shape[2] == 4:
        array = cv2.cvtColor(array, cv2.COLOR_BGRA2BGR)
    elif array.ndim == 3 and array.shape[2] == 3:
        pass
    else:
        raise ValueError(f"Unsupported image shape for display: {array.shape}")
    ok, buffer = cv2.imencode(".png", array)
    if not ok:
        return None
    return buffer.tobytes()


def _cap_working_size(image, cv2_module):
    """Cap the editor image to MAX_EDITOR_SIDE on its longest side."""
    height, width = image.shape[:2]
    scale = {
        "source_width": int(width),
        "source_height": int(height),
        "working_width": int(width),
        "working_height": int(height),
        "scaled": False,
    }
    longest = max(height, width)
    if longest <= MAX_EDITOR_SIDE:
        return image, scale
    factor = MAX_EDITOR_SIDE / float(longest)
    new_width = max(1, int(round(width * factor)))
    new_height = max(1, int(round(height * factor)))
    resized = cv2_module.resize(image, (new_width, new_height), interpolation=cv2_module.INTER_AREA)
    scale.update({"working_width": new_width, "working_height": new_height, "scaled": True})
    return resized, scale


def _module_level_names(code: str) -> tuple[set, set]:
    """Return the names a script assigns at module level and the names it reads."""
    import ast as _ast

    assigned: set[str] = set()
    loaded: set[str] = set()
    try:
        tree = _ast.parse(code)
    except SyntaxError:
        return assigned, loaded
    for node in tree.body:
        targets = []
        if isinstance(node, _ast.Assign):
            targets = list(node.targets)
        elif isinstance(node, (_ast.AnnAssign, _ast.AugAssign)):
            targets = [node.target]
        elif isinstance(node, (_ast.For, _ast.AsyncFor)):
            targets = [node.target]
        elif isinstance(node, _ast.With):
            targets = [item.optional_vars for item in node.items if item.optional_vars]
        elif isinstance(node, (_ast.FunctionDef, _ast.AsyncFunctionDef, _ast.ClassDef)):
            assigned.add(node.name)
        elif isinstance(node, (_ast.Import, _ast.ImportFrom)):
            for alias in node.names:
                assigned.add((alias.asname or alias.name).split(".")[0])
        for target in targets:
            if isinstance(target, _ast.Name):
                assigned.add(target.id)
            elif isinstance(target, _ast.Tuple):
                assigned.update(element.id for element in target.elts if isinstance(element, _ast.Name))
    for node in _ast.walk(tree):
        if isinstance(node, _ast.Name) and isinstance(node.ctx, _ast.Load):
            loaded.add(node.id)
    return assigned, loaded


def _session06_cmyk_image(image, cv2_module, np_module):
    """The CMYK array sec6.py:77-100 builds at module level, from the uploaded image."""
    rgb_image = cv2_module.cvtColor(image, cv2_module.COLOR_BGR2RGB)
    rgb_normalized = rgb_image / 255.0
    r, g, b = cv2_module.split(rgb_normalized)
    k = 1.0 - np_module.maximum(np_module.maximum(r, g), b)
    eps = 1e-10
    c = (1.0 - r - k) / (1.0 - k + eps)
    m = (1.0 - g - k) / (1.0 - k + eps)
    y = (1.0 - b - k) / (1.0 - k + eps)
    return cv2_module.merge([c, m, y, k])


def _last_assigned_image(code: str, namespace: dict):
    """Return the last image array the student assigned.

    The instructor excerpts compute a result (``resized = cv2.resize(img, ...)``)
    without calling ``cv2.imshow`` or ``plt.show``, so nothing would reach the
    output panel. The most recent top-level image assignment is shown instead, so
    editing a number in the editor visibly changes the result.
    """
    import ast as _ast
    import numpy as np

    try:
        tree = _ast.parse(code)
    except SyntaxError:
        return None, None
    names = []
    for node in tree.body:
        targets = []
        if isinstance(node, _ast.Assign):
            targets = node.targets
        elif isinstance(node, (_ast.AnnAssign, _ast.AugAssign)):
            targets = [node.target]
        for target in targets:
            if isinstance(target, _ast.Name):
                names.append(target.id)
    for name in reversed(names):
        if name in {"img", "bgr_image", "image_path"}:
            continue
        value = namespace.get(name)
        if not isinstance(value, np.ndarray) or value.size == 0 or value.ndim not in (2, 3):
            continue
        if value.ndim == 3 and value.shape[2] not in (1, 3, 4):
            continue
        if value.dtype.kind not in ("u", "i", "f"):
            continue
        if min(value.shape[:2]) < 2:
            continue
        return name, value
    return None, None


def _image_summary(mat) -> dict:
    import numpy as np

    array = np.asarray(mat)
    height, width = array.shape[:2]
    channels = 1 if array.ndim == 2 else int(array.shape[2])
    return {
        "width": int(width),
        "height": int(height),
        "channels": int(channels),
        "dtype": str(array.dtype),
    }


captured: dict = {}


def _error_details(exc: BaseException) -> dict:
    line = None
    for frame in traceback.extract_tb(exc.__traceback__):
        if frame.filename == STUDENT_FILENAME:
            line = frame.lineno
    return {
        "type": type(exc).__name__,
        "message": str(exc) or type(exc).__name__,
        "line": line,
    }


def main() -> int:
    result_path = Path(sys.argv[1])
    payload = json.loads(sys.stdin.read() or "{}")
    code = str(payload.get("code") or "")
    image_b64 = payload.get("image_base64") or ""

    started = time.perf_counter()

    # Heavy imports happen before the memory ceiling is applied so that OpenCV and
    # matplotlib can map their shared libraries.
    import numpy as np
    import cv2 as _cv2
    os.environ.setdefault("MPLBACKEND", "Agg")
    os.environ.setdefault("MPLCONFIGDIR", str(Path(payload.get("cache_dir") or "/tmp") / "mpl"))

    import matplotlib

    matplotlib.use("Agg", force=True)
    import matplotlib.pyplot as plt

    _apply_limits()

    image = None
    image_scale = None
    if image_b64:
        raw = base64.b64decode(image_b64)
        buffer = np.frombuffer(raw, dtype=np.uint8)
        image = _cv2.imdecode(buffer, _cv2.IMREAD_COLOR)
        if image is not None:
            image, image_scale = _cap_working_size(image, _cv2)

    cv2 = _build_cv2(_cv2, image)
    np_sandboxed = _build_numpy(np)
    os_stub = _build_os_stub()
    plt_sandboxed = _build_pyplot(plt, captured)
    matplotlib_sandboxed = _build_matplotlib(matplotlib, plt_sandboxed)

    def _restricted_import(name, _globals=None, _locals=None, fromlist=(), level=0):
        root = name.split(".")[0]
        if level != 0 or not (name in ALLOWED_IMPORT_NAMES or root in ALLOWED_IMPORT_ROOTS):
            raise ImportError(f"import of '{name}' is not allowed in the lab editor.")
        if root == "os":
            return os_stub
        if root == "cv2":
            return cv2
        if root == "numpy":
            return np_sandboxed
        if root == "matplotlib":
            if name not in {"matplotlib", "matplotlib.pyplot"}:
                raise ImportError(f"import of '{name}' is not allowed in the lab editor.")
            if name == "matplotlib":
                return matplotlib_sandboxed
            # `import matplotlib.pyplot as plt` asks for the parent module and then
            # reads `.pyplot` from it; `from matplotlib.pyplot import x` wants the leaf.
            return plt_sandboxed if fromlist else matplotlib_sandboxed
        return builtins_import(name, _globals, _locals, fromlist, level)

    safe_builtins = {
        "print": print,
        "len": len,
        "range": range,
        "enumerate": enumerate,
        "zip": zip,
        "map": map,
        "filter": filter,
        "sum": sum,
        "min": min,
        "max": max,
        "abs": abs,
        "round": round,
        "sorted": sorted,
        "reversed": reversed,
        "list": list,
        "dict": dict,
        "set": set,
        "tuple": tuple,
        "str": str,
        "int": int,
        "float": float,
        "bool": bool,
        "bytes": bytes,
        "bytearray": bytearray,
        "isinstance": isinstance,
        "issubclass": issubclass,
        "type": type,
        "any": any,
        "all": all,
        "divmod": divmod,
        "pow": pow,
        "format": format,
        "repr": repr,
        "chr": chr,
        "ord": ord,
        "slice": slice,
        "object": object,
        "Exception": Exception,
        "ValueError": ValueError,
        "TypeError": TypeError,
        "KeyError": KeyError,
        "IndexError": IndexError,
        "ZeroDivisionError": ZeroDivisionError,
        "RuntimeError": RuntimeError,
        "ArithmeticError": ArithmeticError,
        "StopIteration": StopIteration,
        "NotImplementedError": NotImplementedError,
        "AssertionError": AssertionError,
        "True": True,
        "False": False,
        "None": None,
        "__import__": _restricted_import,
    }

    globals_dict = {
        "__builtins__": safe_builtins,
        "__name__": "__main__",
        "cv2": cv2,
        "np": np_sandboxed,
        "numpy": np_sandboxed,
        "plt": plt_sandboxed,
        "matplotlib": matplotlib_sandboxed,
        "os": os_stub,
    }
    if image is not None:
        globals_dict["img"] = image
        globals_dict["bgr_image"] = image
        globals_dict["image"] = image
        globals_dict["image_path"] = payload.get("image_filename") or "image_name.jpg"

    stdout = CapturedOutput()
    stderr = CapturedOutput()
    error = None
    ok = True
    old_stdout, old_stderr = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = stdout, stderr
    try:
        if image is not None:
            assigned_names, loaded_names = _module_level_names(code)
            if "cmyk_image" in loaded_names and "cmyk_image" not in assigned_names:
                # The RGB reconstruction excerpt builds on the CMYK array from the
                # previous block. Seed it from the uploaded image so that excerpt
                # also runs on its own, computed exactly as sec6.py:77-100 does.
                try:
                    globals_dict["cmyk_image"] = _session06_cmyk_image(image, _cv2, np)
                except Exception:  # noqa: BLE001 - leave the name unset; the script reports it
                    pass
        compiled = compile(code, STUDENT_FILENAME, "exec")
        exec(compiled, globals_dict)
        if "image" not in captured:
            for figure_number in plt.get_fignums():
                figure = plt.figure(figure_number)
                buffer = io.BytesIO()
                figure.savefig(buffer, format="png", bbox_inches="tight", dpi=110)
                captured["image"] = ("matplotlib", buffer.getvalue())
        if "image" not in captured:
            variable_name, variable_value = _last_assigned_image(code, globals_dict)
            if variable_value is not None:
                captured["image"] = variable_value
                captured["source"] = f"variable:{variable_name}"
    except BaseException as exc:  # noqa: BLE001 - report every failure to the student
        ok = False
        error = _error_details(exc)
    finally:
        sys.stdout, sys.stderr = old_stdout, old_stderr

    image_b64_out = None
    image_summary = None
    image_source = None
    if captured.get("image") is not None:
        try:
            if isinstance(captured["image"], tuple):
                image_source, png_bytes = captured["image"]
            else:
                image_source = captured.get("source") or "cv2"
                png_bytes = _image_to_png(captured["image"])
                image_summary = _image_summary(captured["image"])
            if png_bytes and len(png_bytes) <= MAX_IMAGE_BYTES:
                image_b64_out = base64.b64encode(png_bytes).decode("ascii")
        except Exception as exc:  # noqa: BLE001
            error = error or _error_details(exc)

    duration_ms = int((time.perf_counter() - started) * 1000)
    result = {
        "ok": ok,
        "stdout": stdout.getvalue(),
        "stderr": stderr.getvalue(),
        "stdout_truncated": stdout.truncated,
        "error": error,
        "image_base64": image_b64_out,
        "image_source": image_source,
        "image": image_summary,
        "image_scale": image_scale,
        "duration_ms": duration_ms,
    }
    result_path.write_text(json.dumps(result), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
