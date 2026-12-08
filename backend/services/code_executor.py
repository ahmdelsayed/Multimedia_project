"""Safe, constrained AST-based code executor for Multimedia Lab.

Parses student-edited Python code strictly using AST.
Permits only approved operations and validated parameters.
NEVER uses eval(), exec(), or unrestricted subprocesses.
Executes trusted image processing handlers with validated parameters.
"""
from __future__ import annotations

import ast
import base64
import math
from typing import Any

import cv2
import numpy as np

from backend.services.session04_adapter import _decode_bgr, _pixel_summary

ALLOWED_FUNCTIONS = {
    "cv2.cvtColor",
    "cv2.threshold",
    "cv2.resize",
    "cv2.rotate",
    "cv2.GaussianBlur",
    "cv2.Canny",
    "cv2.convertScaleAbs",
    "cv2.flip",
}

ALLOWED_CONSTANTS = {
    "cv2.COLOR_BGR2GRAY": cv2.COLOR_BGR2GRAY,
    "cv2.COLOR_BGR2RGB": cv2.COLOR_BGR2RGB,
    "cv2.COLOR_GRAY2BGR": cv2.COLOR_GRAY2BGR,
    "cv2.COLOR_BGRA2BGR": cv2.COLOR_BGRA2BGR,
    "cv2.THRESH_BINARY": cv2.THRESH_BINARY,
    "cv2.THRESH_BINARY_INV": cv2.THRESH_BINARY_INV,
    "cv2.THRESH_TRUNC": cv2.THRESH_TRUNC,
    "cv2.THRESH_TOZERO": cv2.THRESH_TOZERO,
    "cv2.THRESH_TOZERO_INV": cv2.THRESH_TOZERO_INV,
    "cv2.ROTATE_90_CLOCKWISE": cv2.ROTATE_90_CLOCKWISE,
    "cv2.ROTATE_180": cv2.ROTATE_180,
    "cv2.ROTATE_90_COUNTERCLOCKWISE": cv2.ROTATE_90_COUNTERCLOCKWISE,
}


def _get_call_name(node: ast.Call) -> str | None:
    func = node.func
    if isinstance(func, ast.Attribute) and isinstance(func.value, ast.Name):
        return f"{func.value.id}.{func.attr}"
    if isinstance(func, ast.Name):
        return func.id
    return None


def _get_constant_val(node: ast.AST) -> Any:
    if isinstance(node, ast.Constant):
        return node.value
    if isinstance(node, ast.Attribute) and isinstance(node.value, ast.Name):
        name = f"{node.value.id}.{node.attr}"
        if name in ALLOWED_CONSTANTS:
            return ALLOWED_CONSTANTS[name]
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub) and isinstance(node.operand, ast.Constant):
        return -node.operand.value
    return None


def parse_and_execute_code(image_raw: bytes, code: str, operation_hint: str = "") -> dict[str, Any]:
    """Strictly parse and execute student code using AST validation."""
    if not code or not code.strip():
        raise ValueError("Code cannot be empty.")

    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        raise ValueError(f"Syntax error at line {exc.lineno}: {exc.msg}") from exc

    # Security check: inspect all AST nodes
    calls_found: list[dict[str, Any]] = []

    for stmt in tree.body:
        if isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Constant):
            # Comments/docstrings
            continue

        if isinstance(stmt, ast.Assign):
            # Must assign a function call or tuple from function call
            if isinstance(stmt.value, ast.Call):
                call_name = _get_call_name(stmt.value)
                if not call_name or call_name not in ALLOWED_FUNCTIONS:
                    raise ValueError(
                        f"Unsupported call '{call_name or 'unknown'}'. "
                        f"Allowed functions: {', '.join(sorted(ALLOWED_FUNCTIONS))}."
                    )
                calls_found.append({"name": call_name, "node": stmt.value, "line": stmt.lineno})
            elif isinstance(stmt.value, ast.Tuple):
                # E.g. _, thresh = cv2.threshold(...)
                for elt in stmt.value.elts:
                    if isinstance(elt, ast.Call):
                        call_name = _get_call_name(elt)
                        if not call_name or call_name not in ALLOWED_FUNCTIONS:
                            raise ValueError(f"Unsupported call '{call_name}'.")
                        calls_found.append({"name": call_name, "node": elt, "line": stmt.lineno})
            else:
                # Simple assignments like variable = constant are ok if safe
                val = _get_constant_val(stmt.value)
                if val is None:
                    raise ValueError(
                        f"Line {stmt.lineno}: Complex assignment is not supported in constrained mode."
                    )
        elif isinstance(stmt, ast.Expr) and isinstance(stmt.value, ast.Call):
            call_name = _get_call_name(stmt.value)
            if not call_name or call_name not in ALLOWED_FUNCTIONS:
                raise ValueError(f"Unsupported call '{call_name}'.")
            calls_found.append({"name": call_name, "node": stmt.value, "line": stmt.lineno})
        else:
            node_type = type(stmt).__name__
            raise ValueError(
                f"Line {stmt.lineno}: Python construct '{node_type}' is not supported in the educational sandbox. "
                "Only direct image processing calls are permitted."
            )

    if not calls_found:
        raise ValueError("No supported image processing operations were found in the code.")

    # Decode image
    image, input_note, original_info = _decode_bgr(image_raw)
    processing_input_info = _pixel_summary(image)
    current_image = image.copy()
    current_gray = None
    last_op_name = "custom_code"
    last_op_label = "Custom Code Execution"

    for item in calls_found:
        name = item["name"]
        node: ast.Call = item["node"]

        if name == "cv2.cvtColor":
            if len(node.args) < 2:
                raise ValueError("cv2.cvtColor requires 2 arguments: (src, code).")
            flag = _get_constant_val(node.args[1])
            if flag is None or flag not in ALLOWED_CONSTANTS.values():
                raise ValueError("cv2.cvtColor color flag is not recognized or not allowed.")
            if flag == cv2.COLOR_BGR2GRAY:
                current_gray = cv2.cvtColor(current_image, cv2.COLOR_BGR2GRAY)
                current_image = current_gray
                last_op_name = "grayscale"
                last_op_label = "Grayscale Conversion"
            elif flag == cv2.COLOR_BGR2RGB:
                current_image = cv2.cvtColor(current_image, cv2.COLOR_BGR2RGB)
                last_op_name = "bgr2rgb"
                last_op_label = "BGR to RGB Conversion"
            else:
                current_image = cv2.cvtColor(current_image, flag)

        elif name == "cv2.threshold":
            if len(node.args) < 4:
                raise ValueError("cv2.threshold requires 4 arguments: (src, thresh, maxval, type).")
            thresh_val = _get_constant_val(node.args[1])
            maxval_val = _get_constant_val(node.args[2])
            type_val = _get_constant_val(node.args[3])

            if thresh_val is None or not (0 <= thresh_val <= 255):
                raise ValueError("Threshold value must be an integer between 0 and 255.")
            if maxval_val is None or not (0 <= maxval_val <= 255):
                raise ValueError("Maxval must be an integer between 0 and 255.")
            if type_val is None or type_val not in ALLOWED_CONSTANTS.values():
                raise ValueError("Threshold type flag is not recognized or not allowed.")

            src = current_gray if current_gray is not None else cv2.cvtColor(current_image, cv2.COLOR_BGR2GRAY)
            _, thresholded = cv2.threshold(src, thresh_val, maxval_val, type_val)
            current_image = thresholded
            last_op_name = f"threshold_{thresh_val}"
            last_op_label = f"Threshold (T={thresh_val}, Max={maxval_val})"

        elif name == "cv2.resize":
            if len(node.args) < 2:
                raise ValueError("cv2.resize requires 2 arguments: (src, dsize).")
            dsize_node = node.args[1]
            if not isinstance(dsize_node, ast.Tuple) or len(dsize_node.elts) != 2:
                raise ValueError("cv2.resize second argument must be a tuple: (width, height).")
            w = _get_constant_val(dsize_node.elts[0])
            h = _get_constant_val(dsize_node.elts[1])
            if w is None or h is None or not (1 <= w <= 2000 and 1 <= h <= 2000):
                raise ValueError("Resize dimensions must be between 1 and 2000 pixels.")
            current_image = cv2.resize(current_image, (int(w), int(h)))
            last_op_name = f"resize_{w}x{h}"
            last_op_label = f"Resize ({w} × {h})"

        elif name == "cv2.rotate":
            if len(node.args) < 2:
                raise ValueError("cv2.rotate requires 2 arguments: (src, rotateCode).")
            flag = _get_constant_val(node.args[1])
            if flag is None or flag not in ALLOWED_CONSTANTS.values():
                raise ValueError("cv2.rotate rotation flag is not recognized or not allowed.")
            current_image = cv2.rotate(current_image, flag)
            angle_str = "90° CW" if flag == cv2.ROTATE_90_CLOCKWISE else ("180°" if flag == cv2.ROTATE_180 else "90° CCW")
            last_op_name = "rotate"
            last_op_label = f"Rotate {angle_str}"

        elif name == "cv2.GaussianBlur":
            if len(node.args) < 3:
                raise ValueError("cv2.GaussianBlur requires (src, ksize, sigmaX).")
            ksize_node = node.args[1]
            if not isinstance(ksize_node, ast.Tuple) or len(ksize_node.elts) != 2:
                raise ValueError("GaussianBlur ksize must be a tuple: (kwidth, kheight).")
            kw = _get_constant_val(ksize_node.elts[0])
            kh = _get_constant_val(ksize_node.elts[1])
            sigma = _get_constant_val(node.args[2])
            if kw is None or kh is None or kw <= 0 or kh <= 0 or kw % 2 == 0 or kh % 2 == 0:
                raise ValueError("GaussianBlur kernel dimensions must be positive odd integers (e.g. 3, 5, 7, 9).")
            if sigma is None or sigma < 0:
                raise ValueError("GaussianBlur sigmaX must be >= 0.")
            current_image = cv2.GaussianBlur(current_image, (int(kw), int(kh)), float(sigma))
            last_op_name = f"gaussian_blur_{kw}x{kh}"
            last_op_label = f"Gaussian Blur ({kw}×{kh}, σ={sigma})"

        elif name == "cv2.Canny":
            if len(node.args) < 3:
                raise ValueError("cv2.Canny requires (src, threshold1, threshold2).")
            t1 = _get_constant_val(node.args[1])
            t2 = _get_constant_val(node.args[2])
            if (
                not isinstance(t1, (int, float))
                or isinstance(t1, bool)
                or not isinstance(t2, (int, float))
                or isinstance(t2, bool)
                or not math.isfinite(float(t1))
                or not math.isfinite(float(t2))
                or not (0 <= t1 < t2 <= 500)
            ):
                raise ValueError("Canny thresholds must satisfy 0 <= threshold1 < threshold2 <= 500.")
            current_image = cv2.Canny(current_image, int(t1), int(t2))
            last_op_name = f"canny_{t1}_{t2}"
            last_op_label = f"Canny Edge Detection ({t1}, {t2})"

        elif name == "cv2.convertScaleAbs":
            if len(node.args) != 1 or any(keyword.arg not in {"alpha", "beta"} for keyword in node.keywords):
                raise ValueError("cv2.convertScaleAbs accepts image plus alpha and beta numeric parameters.")
            parameters = {keyword.arg: _get_constant_val(keyword.value) for keyword in node.keywords}
            alpha = parameters.get("alpha", 1.0)
            beta = parameters.get("beta", 0)
            if (
                not isinstance(alpha, (int, float))
                or isinstance(alpha, bool)
                or not math.isfinite(float(alpha))
                or not 0 <= alpha <= 4
            ):
                raise ValueError("Brightness/contrast alpha must be between 0 and 4.")
            if (
                not isinstance(beta, (int, float))
                or isinstance(beta, bool)
                or not math.isfinite(float(beta))
                or not -255 <= beta <= 255
            ):
                raise ValueError("Brightness beta must be between -255 and 255.")
            current_image = cv2.convertScaleAbs(current_image, alpha=float(alpha), beta=float(beta))
            if alpha == 1:
                last_op_name = "brightness"
                last_op_label = f"Brightness ({beta:+g})"
            elif beta == 0:
                last_op_name = "contrast"
                last_op_label = f"Contrast (×{alpha:g})"
            else:
                last_op_name = "brightness_contrast"
                last_op_label = f"Brightness / Contrast ({alpha:g}, {beta:+g})"

        elif name == "cv2.flip":
            if len(node.args) != 2 or node.keywords:
                raise ValueError("cv2.flip requires (image, flipCode).")
            flip_code = _get_constant_val(node.args[1])
            if not isinstance(flip_code, int) or isinstance(flip_code, bool) or flip_code not in {-1, 0, 1}:
                raise ValueError("Flip code must be -1 (both), 0 (vertical), or 1 (horizontal).")
            current_image = cv2.flip(current_image, flip_code)
            last_op_name = "flip"
            last_op_label = {1: "Flip Horizontal", 0: "Flip Vertical", -1: "Flip Both"}[flip_code]

    success, encoded = cv2.imencode(".png", current_image)
    if not success:
        raise RuntimeError("Could not encode processed image.")

    output_info = _pixel_summary(current_image)
    return {
        "operation": last_op_name,
        "operation_label": last_op_label,
        "academic_source": "Editable Code Sandbox",
        "original": original_info,
        "processing_input": processing_input_info,
        "output": output_info,
        "input_adapter_note": input_note,
        "mime_type": "image/png",
        "image_base64": base64.b64encode(encoded.tobytes()).decode("ascii"),
        "code_executed": code,
    }
