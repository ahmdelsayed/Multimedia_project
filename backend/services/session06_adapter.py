"""Session 06 CMY/CMYK adapter for the protected instructor source.

The original sec6.py is retained byte-for-byte. Array formulas below mirror
its module-level expressions. The single-pixel operation compiles and calls
only the original trusted rgb_to_cmyk function definition after the protected
source SHA-256 has been verified by the API route; no module-level statements
from sec6.py are executed.
"""
from __future__ import annotations

import ast
import base64
from io import BytesIO
from pathlib import Path
from typing import Any, Callable

import cv2
import numpy as np
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure
from PIL import Image, UnidentifiedImageError

PROJECT_ROOT = Path(__file__).resolve().parents[2]
MAX_IMAGE_PIXELS = 20_000_000

OPERATIONS: dict[str, dict[str, Any]] = {
    "cmy_conversion": {
        "label": "CMY Conversion",
        "label_ar": "تحويل نموذج CMY",
        "academic_source": "sec6.py:36-54",
        "explanation_en": "Normalize BGR pixels, split B/G/R, calculate C=1-R, M=1-G, Y=1-B, merge the three channels, and round back to uint8.",
        "explanation_ar": "تطبيع قيم BGR ثم فصل القنوات وحساب C=1-R وM=1-G وY=1-B، ثم دمج القنوات وتقريب الناتج إلى uint8.",
        "explanation_steps_en": ["Divide each 8-bit BGR channel by 255 to normalize it to 0–1.", "Split the channels, then compute cyan from red, magenta from green, and yellow from blue.", "Merge C, M, and Y, scale back to 0–255, round, and convert to uint8."],
        "explanation_steps_ar": ["اقسم كل قناة BGR ذات 8 بت على 255 لتطبيعها إلى المجال 0–1.", "افصل القنوات، ثم احسب السماوي من الأحمر والأرجواني من الأخضر والأصفر من الأزرق.", "ادمج C وM وY، وأعد القياس إلى 0–255، ثم قرّب وحوّل إلى uint8."],
    },
    "cmyk_conversion": {
        "label": "CMYK Conversion & Ink Separations",
        "label_ar": "تحويل CMYK وفصل الأحبار",
        "academic_source": "sec6.py:77-116",
        "explanation_en": "Convert BGR to RGB, normalize channels, calculate K and CMY with the original epsilon safeguard, then display the four ink separations.",
        "explanation_ar": "تحويل BGR إلى RGB وتطبيع القنوات، ثم حساب K وCMY مع الحفاظ على قيمة epsilon الأصلية، وعرض فصل الأحبار الأربعة.",
        "explanation_steps_en": ["Convert the OpenCV BGR image to RGB and normalize channel values.", "Compute K as one minus the largest RGB component; compute C, M, and Y with the source epsilon in each denominator.", "Merge the four components and display C, M, Y, and K as separate ink planes."],
        "explanation_steps_ar": ["حوّل صورة OpenCV من BGR إلى RGB وطبّع قيم القنوات.", "احسب K بطرح أكبر مكوّن RGB من الواحد، واحسب C وM وY مع epsilon المصدر في المقام.", "ادمج المكوّنات الأربعة واعرض C وM وY وK كطبقات حبر منفصلة."],
    },
    "rgb_reconstruction": {
        "label": "RGB Reconstruction from CMYK",
        "label_ar": "إعادة بناء RGB من CMYK",
        "academic_source": "sec6.py:118-126",
        "explanation_en": "Reconstruct RGB from the CMYK array using the instructor's expression and round the values to uint8.",
        "explanation_ar": "إعادة بناء RGB من مصفوفة CMYK باستخدام معادلة المحاضر ثم تقريب القيم إلى uint8.",
        "explanation_steps_en": ["Use the previously calculated C, M, Y, and K channels.", "Apply the source reconstruction formula: 255 × (1 − component) × (1 − K) for each RGB component.", "Round the values and convert them to uint8 for display."],
        "explanation_steps_ar": ["استخدم قنوات C وM وY وK المحسوبة سابقًا.", "طبّق معادلة إعادة البناء في المصدر: 255 × (1 − المكوّن) × (1 − K) لكل قناة RGB.", "قرّب القيم وحوّلها إلى uint8 لعرض الصورة."],
    },
    "pixel_rgb_to_cmyk": {
        "label": "Single-pixel RGB → CMYK",
        "label_ar": "تحويل بكسل واحد من RGB إلى CMYK",
        "academic_source": "sec6.py:135-150",
        "explanation_en": "Read the top-left pixel in RGB order and pass its three channel values to the original rgb_to_cmyk function from sec6.py.",
        "explanation_ar": "قراءة البكسل العلوي الأيسر بترتيب RGB وتمرير قيم القنوات الثلاث إلى دالة rgb_to_cmyk الأصلية من sec6.py.",
        "explanation_steps_en": ["Read the top-left pixel and convert the OpenCV BGR order to RGB.", "Pass the three integer channel values to the unchanged rgb_to_cmyk function from sec6.py.", "The function normalizes the channels, computes K first, then returns C, M, Y, and K."],
        "explanation_steps_ar": ["اقرأ البكسل العلوي الأيسر وحوّل ترتيب OpenCV من BGR إلى RGB.", "مرّر قيم القنوات الصحيحة الثلاث إلى دالة rgb_to_cmyk غير المعدّلة في sec6.py.", "تطبّع الدالة القنوات، وتحسب K أولًا، ثم تعيد C وM وY وK."],
    },
}


def _decode_bgr(raw: bytes) -> tuple[np.ndarray, dict[str, Any], str | None]:
    try:
        with Image.open(BytesIO(raw)) as probe:
            width, height = probe.size
            if width <= 0 or height <= 0 or width * height > MAX_IMAGE_PIXELS:
                raise ValueError(f"Image dimensions exceed the safe limit of {MAX_IMAGE_PIXELS:,} pixels.")
            probe.verify()
    except ValueError:
        raise
    except (UnidentifiedImageError, OSError) as exc:
        raise ValueError("The uploaded file could not be decoded as an image.") from exc

    encoded = np.frombuffer(raw, dtype=np.uint8)
    source = cv2.imdecode(encoded, cv2.IMREAD_UNCHANGED)
    bgr = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    if source is None or bgr is None:
        raise ValueError("The uploaded file could not be decoded as a supported image.")
    height, width = bgr.shape[:2]
    if height <= 0 or width <= 0 or height * width > MAX_IMAGE_PIXELS:
        raise ValueError(f"Image dimensions exceed the safe limit of {MAX_IMAGE_PIXELS:,} pixels.")

    if source.ndim == 2:
        source_channels = 1
        first_pixel: int | list[int] = int(source[0, 0])
        first_order = "grayscale"
        note = "The grayscale upload is normalized to 3-channel BGR by cv2.imdecode(IMREAD_COLOR), matching cv2.imread(path) default color mode in sec6.py."
    elif source.ndim == 3 and source.shape[2] == 4:
        source_channels = 4
        first_pixel = [int(value) for value in source[0, 0].tolist()]
        first_order = "BGRA"
        note = "The alpha channel is discarded by the input adapter, matching cv2.imread(path) default color mode in sec6.py."
    elif source.ndim == 3 and source.shape[2] == 3:
        source_channels = 3
        first_pixel = [int(value) for value in source[0, 0].tolist()]
        first_order = "BGR"
        note = None
    else:
        raise ValueError("Supported image channels are grayscale, BGR, or BGRA.")

    info = {
        "width": int(width), "height": int(height), "shape": [int(v) for v in source.shape],
        "channels": source_channels, "first_pixel": first_pixel,
        "first_pixel_order": first_order, "total_pixels": int(width * height),
        "first_pixel_bgr": [int(v) for v in bgr[0, 0].tolist()],
        "first_pixel_rgb": [int(v) for v in bgr[0, 0][::-1].tolist()],
    }
    return bgr, info, note


def _encode_rgb(image: np.ndarray) -> str:
    buffer = BytesIO()
    Image.fromarray(np.asarray(image, dtype=np.uint8), mode="RGB").save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _render_cmyk_separations(c: np.ndarray, m: np.ndarray, y: np.ndarray, k: np.ndarray) -> str:
    figure = Figure(figsize=(12, 3.8), dpi=110, constrained_layout=True)
    canvas = FigureCanvasAgg(figure)
    channels = [("Cyan (C)", c), ("Magenta (M)", m), ("Yellow (Y)", y), ("Black (K)", k)]
    for index, (title, channel) in enumerate(channels, start=1):
        axis = figure.add_subplot(1, 4, index)
        axis.imshow(channel, cmap="gray_r")
        axis.set_title(title, fontsize=11, fontweight="bold")
        axis.axis("off")
    figure.suptitle("CMYK Individual Ink Separations (Darker = More Ink)", fontsize=13)
    buffer = BytesIO()
    canvas.print_png(buffer)
    figure.clear()
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _load_original_rgb_to_cmyk() -> Callable[[int, int, int], tuple[float, float, float, float]]:
    source_path = PROJECT_ROOT / "sec6.py"
    source = source_path.read_text(encoding="utf-8")
    tree = ast.parse(source, filename=str(source_path))
    function_node = next(
        (node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == "rgb_to_cmyk"),
        None,
    )
    if function_node is None:
        raise RuntimeError("The original rgb_to_cmyk function is not present in sec6.py.")
    module = ast.Module(body=[function_node], type_ignores=[])
    ast.fix_missing_locations(module)
    # Only the exact function definition from the hash-verified instructor file
    # is compiled. Its only builtin dependency is max; module-level source code
    # and uploaded student code are never executed here.
    namespace: dict[str, Any] = {"__builtins__": {"max": max}}
    exec(compile(module, str(source_path), "exec"), namespace, namespace)
    return namespace["rgb_to_cmyk"]


def process_session06_image(raw: bytes, operation: str) -> dict[str, Any]:
    if operation not in OPERATIONS:
        raise ValueError("Unsupported Session 06 operation.")

    bgr_image, original_info, input_note = _decode_bgr(raw)
    height, width = bgr_image.shape[:2]
    result: dict[str, Any] = {
        "session": 6,
        "operation": operation,
        "operation_label": OPERATIONS[operation]["label"],
        "academic_source": OPERATIONS[operation]["academic_source"],
        "original": original_info,
        "input_adapter_note": input_note,
        "summary": {"image_width": int(width), "image_height": int(height), "total_pixels": int(width * height)},
    }

    if operation == "cmy_conversion":
        # Exact formulas from sec6.py:36-54.
        bgr_normalized = bgr_image / 255.0
        B, G, R = cv2.split(bgr_normalized)
        C = 1.0 - R
        M = 1.0 - G
        Y = 1.0 - B
        cmy_image = cv2.merge([C, M, Y])
        cmy_uint8 = np.round(cmy_image * 255.0).astype(np.uint8)
        result.update({
            "result_type": "image",
            "image_base64": _encode_rgb(cmy_uint8),
            "mime_type": "image/png",
            "output": {"shape": [int(v) for v in cmy_uint8.shape], "channels": 3, "total_pixels": int(width * height)},
            "summary": {**result["summary"], "model": "CMY", "first_pixel_cmy": [int(v) for v in cmy_uint8[0, 0].tolist()]},
        })

    elif operation in {"cmyk_conversion", "rgb_reconstruction"}:
        # Exact CMYK calculations from sec6.py:77-100, including eps = 1e-10.
        rgb_image = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB)
        rgb_normalized = rgb_image / 255.0
        r, g, b = cv2.split(rgb_normalized)
        k = 1.0 - np.maximum(np.maximum(r, g), b)
        eps = 1e-10
        c = (1.0 - r - k) / (1.0 - k + eps)
        m = (1.0 - g - k) / (1.0 - k + eps)
        y = (1.0 - b - k) / (1.0 - k + eps)
        cmyk_image = cv2.merge([c, m, y, k])
        cmyk_uint8 = np.round(cmyk_image * 255.0).astype(np.uint8)
        if operation == "cmyk_conversion":
            plot_base64 = _render_cmyk_separations(c, m, y, k)
            result.update({
                "result_type": "plot",
                "plot_base64": plot_base64,
                "plot_mime_type": "image/png",
                "output": {"shape": [int(v) for v in cmyk_uint8.shape], "channels": 4, "total_pixels": int(width * height)},
                "summary": {**result["summary"], "model": "CMYK", "first_pixel_cmyk_uint8": [int(v) for v in cmyk_uint8[0, 0].tolist()], "epsilon": eps},
            })
        else:
            # Exact reconstruction expression from sec6.py:120-121.
            reconstructed_rgb = 255.0 * (1.0 - cmyk_image[..., :3]) * (1.0 - cmyk_image[..., 3:])
            reconstructed_rgb = np.round(reconstructed_rgb).astype(np.uint8)
            result.update({
                "result_type": "image",
                "image_base64": _encode_rgb(reconstructed_rgb),
                "mime_type": "image/png",
                "output": {"shape": [int(v) for v in reconstructed_rgb.shape], "channels": 3, "total_pixels": int(width * height)},
                "summary": {**result["summary"], "model": "RGB reconstruction", "first_pixel_rgb": [int(v) for v in reconstructed_rgb[0, 0].tolist()]},
            })

    else:  # pixel_rgb_to_cmyk — calls the original function definition unchanged.
        rgb_image = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB)
        red, green, blue = [int(value) for value in rgb_image[0, 0].tolist()]
        converter = _load_original_rgb_to_cmyk()
        c_val, m_val, y_val, k_val = converter(red, green, blue)
        result.update({
            "result_type": "values",
            "pixel_rgb": [red, green, blue],
            "cmyk_values": [float(c_val), float(m_val), float(y_val), float(k_val)],
            "summary": {**result["summary"], "pixel_location": "(0, 0)", "pixel_rgb": [red, green, blue], "CMYK": [float(c_val), float(m_val), float(y_val), float(k_val)]},
        })

    return result
