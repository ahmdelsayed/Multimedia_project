"""Session 07 image-quantization adapter for the protected instructor source.

sec7.py is retained byte-for-byte. The formulas below mirror its module-level
expressions exactly: np.linspace builds 2**bits bin edges from 0 to the image
maximum, np.digitize assigns each pixel its bin index, and np.vectorize maps
that index back to the bin edge value. No module-level statement from sec7.py
is executed here.
"""
from __future__ import annotations

import base64
from io import BytesIO
from typing import Any

import cv2
import numpy as np
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_PIXELS = 20_000_000

OPERATIONS: dict[str, dict[str, Any]] = {
    "rgb_conversion": {
        "label": "BGR to RGB and image properties",
        "label_ar": "تحويل BGR إلى RGB وخصائص الصورة",
        "academic_source": "sec7.py:27-29",
        "explanation_en": "Convert the OpenCV BGR array to the RGB order Matplotlib expects, then report the image shape and its maximum pixel value.",
        "explanation_ar": "حوّل مصفوفة BGR من OpenCV إلى ترتيب RGB الذي يتوقعه Matplotlib، ثم اطبع أبعاد الصورة وأعلى قيمة بكسل فيها.",
        "explanation_steps_en": ["cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB) reorders the three colour channels for Matplotlib.", "image.shape reports height, width, and channel count.", "image.max() is the top intensity in the array, and it becomes the upper edge of every quantization range."],
        "explanation_steps_ar": ["تعيد cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB) ترتيب قنوات اللون الثلاث لتناسب Matplotlib.", "يعرض image.shape الارتفاع والعرض وعدد القنوات.", "image.max() هي أعلى شدة في المصفوفة، وتصبح الحد الأعلى لكل مدى تكميم."],
    },
    "quantize_5bit": {
        "label": "5-bit quantization (32 levels)",
        "label_ar": "تكميم 5 بت (32 مستوى)",
        "academic_source": "sec7.py:39-42",
        "explanation_en": "Build 2**5 = 32 evenly spaced bin edges up to the image maximum, digitize every pixel, then map each bin index back to its edge value.",
        "explanation_ar": "أنشئ 2**5 = 32 حدًا متساوي التباعد حتى أعلى قيمة في الصورة، ثم وزّع كل بكسل على حزينته وأعد ربط فهرس الحزينة بقيمة الحد.",
        "explanation_steps_en": ["np.linspace(0, image.max(), 2**5) creates 32 bin edges.", "np.digitize(image, bins_5) returns a 1-based bin index for every pixel.", "np.vectorize(bins_5.tolist().__getitem__)(index - 1) replaces each index with its bin edge value."],
        "explanation_steps_ar": ["تُنشئ np.linspace(0, image.max(), 2**5) عدد 32 حدًا للحزينات.", "تُعيد np.digitize(image, bins_5) فهرس حزينة يبدأ من واحد لكل بكسل.", "تستبدل np.vectorize(bins_5.tolist().__getitem__)(index - 1) كل فهرس بقيمة حد الحزينة."],
    },
    "quantize_4bit": {
        "label": "4-bit quantization (16 levels)",
        "label_ar": "تكميم 4 بت (16 مستوى)",
        "academic_source": "sec7.py:44-47",
        "explanation_en": "The same digitize-and-map pipeline with 2**4 = 16 levels, so the image keeps only sixteen distinct intensity values.",
        "explanation_ar": "نفس خطوة التوزيع وإعادة الربط لكن بـ 2**4 = 16 مستوى، فتحتفظ الصورة بست عشرة قيمة شدة فقط.",
        "explanation_steps_en": ["np.linspace(0, image.max(), 2**4) creates 16 bin edges.", "np.digitize assigns each pixel to one of those 16 bins.", "np.vectorize maps the bin index back to the bin edge value."],
        "explanation_steps_ar": ["تُنشئ np.linspace(0, image.max(), 2**4) عدد 16 حدًا للحزينات.", "توزّع np.digitize كل بكسل على واحدة من هذه الحزينات الست عشرة.", "تعيد np.vectorize ربط فهرس الحزينة بقيمة حدها."],
    },
    "quantize_3bit": {
        "label": "3-bit quantization (8 levels)",
        "label_ar": "تكميم 3 بت (8 مستويات)",
        "academic_source": "sec7.py:49-52",
        "explanation_en": "Quantize with 2**3 = 8 levels; banding becomes visible because only eight intensities remain.",
        "explanation_ar": "تكميم بـ 2**3 = 8 مستويات؛ يصبح التدرج الحُزمي واضحًا لأن ثماني شدات فقط تبقى.",
        "explanation_steps_en": ["np.linspace(0, image.max(), 2**3) creates 8 bin edges.", "np.digitize maps every pixel into one of eight bins.", "np.vectorize writes the matching edge value back into the pixel."],
        "explanation_steps_ar": ["تُنشئ np.linspace(0, image.max(), 2**3) عدد 8 حدود للحزينات.", "توزّع np.digitize كل بكسل على واحدة من ثماني حزينات.", "تكتب np.vectorize قيمة الحد المناسبة داخل البكسل."],
    },
    "quantize_2bit": {
        "label": "2-bit quantization (4 levels)",
        "label_ar": "تكميم 2 بت (4 مستويات)",
        "academic_source": "sec7.py:54-57",
        "explanation_en": "The coarsest stage in the source: 2**2 = 4 levels, which leaves four flat intensity bands across the image.",
        "explanation_ar": "أخشن مرحلة في المصدر: 2**2 = 4 مستويات، ما يترك أربع حزم شدة مسطحة في الصورة.",
        "explanation_steps_en": ["np.linspace(0, image.max(), 2**2) creates 4 bin edges.", "np.digitize keeps only four possible bin indices.", "np.vectorize returns the four corresponding edge values."],
        "explanation_steps_ar": ["تُنشئ np.linspace(0, image.max(), 2**2) عدد 4 حدود للحزينات.", "تُبقي np.digitize أربعة فهارس ممكنة فقط.", "تعيد np.vectorize قيم الحدود الأربعة المقابلة."],
    },
    "quantization_grid": {
        "label": "Quantization comparison figure",
        "label_ar": "شكل مقارنة التكميم",
        "academic_source": "sec7.py:62-90",
        "explanation_en": "Render the source's own 2x3 Matplotlib figure: the original image plus the 5, 4, 3, and 2-bit results side by side.",
        "explanation_ar": "أنتج شكل Matplotlib الأصلي بمقاس 2×3: الصورة الأصلية مع نتائج 5 و4 و3 و2 بت جنبًا إلى جنب.",
        "explanation_steps_en": ["plt.figure(figsize=(15, 6)) opens one figure.", "Five plt.subplot calls place the original and the four quantized images.", "plt.tight_layout() and plt.show() finish the figure, which is returned here as a PNG."],
        "explanation_steps_ar": ["تفتح plt.figure(figsize=(15, 6)) شكلًا واحدًا.", "تضع خمس استدعاءات plt.subplot الصورة الأصلية والصور المكممة الأربع.", "تُكمل plt.tight_layout() وplt.show() الشكل، ويُعاد هنا كصورة PNG."],
    },
    "task_2bit_array": {
        "label": "Student task: 2-bit on a NumPy array",
        "label_ar": "مهمة الطالب: تكميم 2 بت على مصفوفة NumPy",
        "academic_source": "sec7.py:99-103",
        "explanation_en": "Run the student task exactly as written: quantize the fixed test array [0, 50, 100, 150, 200, 255] with 2**2 = 4 levels.",
        "explanation_ar": "نفّذ مهمة الطالب كما هي: كمّم مصفوفة الاختبار الثابتة [0, 50, 100, 150, 200, 255] بـ 2**2 = 4 مستويات.",
        "explanation_steps_en": ["test_image = np.array([[0, 50, 100, 150, 200, 255]]) is the fixed input.", "bins_task_2 = np.linspace(0, test_image.max(), 2**2) builds four edges from 0 to 255.", "The digitize-and-map pair returns the four-level result for each of the six values."],
        "explanation_steps_ar": ["test_image = np.array([[0, 50, 100, 150, 200, 255]]) هي المدخل الثابت.", "تبني bins_task_2 = np.linspace(0, test_image.max(), 2**2) أربعة حدود من 0 إلى 255.", "يعيد زوج التوزيع وإعادة الربط نتيجة أربعة مستويات لكل قيمة من القيم الست."],
    },
    "task_1bit_array": {
        "label": "Student task: 1-bit on a NumPy array",
        "label_ar": "مهمة الطالب: تكميم 1 بت على مصفوفة NumPy",
        "academic_source": "sec7.py:105-109",
        "explanation_en": "The last stage of the student task: 2**1 = 2 levels, which turns the test array into pure black and white.",
        "explanation_ar": "المرحلة الأخيرة من مهمة الطالب: 2**1 = 2 مستويات، فتصبح المصفوفة أبيض وأسود فقط.",
        "explanation_steps_en": ["bins_task_1 = np.linspace(0, test_image.max(), 2**1) builds two edges, 0 and 255.", "np.digitize splits the six values into the lower and upper half.", "The mapped result is the black-and-white version of the test array."],
        "explanation_steps_ar": ["تبني bins_task_1 = np.linspace(0, test_image.max(), 2**1) حدين هما 0 و255.", "تقسم np.digitize القيم الست إلى النصف الأدنى والنصف الأعلى.", "النتيجة المعاد ربطها هي نسخة أبيض وأسود من مصفوفة الاختبار."],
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
        channels, first_pixel, order = 1, int(source[0, 0]), "grayscale"
        note = "The grayscale upload is normalized to 3-channel BGR by cv2.imdecode(IMREAD_COLOR), matching cv2.imread(path) default color mode in sec7.py."
    elif source.ndim == 3 and source.shape[2] == 4:
        channels, first_pixel, order = 4, [int(v) for v in source[0, 0].tolist()], "BGRA"
        note = "The alpha channel is discarded by the input adapter, matching cv2.imread(path) default color mode in sec7.py."
    elif source.ndim == 3 and source.shape[2] == 3:
        channels, first_pixel, order = 3, [int(v) for v in source[0, 0].tolist()], "BGR"
        note = None
    else:
        raise ValueError("Supported image channels are grayscale, BGR, or BGRA.")

    info = {
        "width": int(width), "height": int(height), "shape": [int(v) for v in source.shape],
        "channels": channels, "first_pixel": first_pixel, "first_pixel_order": order,
        "total_pixels": int(width * height),
        "first_pixel_bgr": [int(v) for v in bgr[0, 0].tolist()],
        "first_pixel_rgb": [int(v) for v in bgr[0, 0][::-1].tolist()],
    }
    return bgr, info, note


def _encode_rgb(image: np.ndarray) -> str:
    buffer = BytesIO()
    Image.fromarray(np.asarray(image, dtype=np.uint8), mode="RGB").save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def _quantize(image: np.ndarray, bits: int) -> tuple[np.ndarray, int, list[int]]:
    """The exact three-line pipeline from sec7.py for one bit depth."""
    bins = np.linspace(0, image.max(), 2 ** bits)
    digitized = np.digitize(image, bins)
    mapped = np.vectorize(bins.tolist().__getitem__)(digitized - 1).astype(int)
    levels = sorted({int(value) for value in np.unique(mapped)})
    return mapped, len(bins), levels


def _quantize_array(values: np.ndarray, bits: int) -> tuple[np.ndarray, list[float]]:
    """The student-task variant that runs on the fixed 1x6 test array."""
    bins = np.linspace(0, values.max(), 2 ** bits)
    digitized = np.digitize(values, bins)
    mapped = np.vectorize(bins.tolist().__getitem__)(digitized - 1).astype(int)
    return mapped, [float(edge) for edge in bins]


def _render_quantization_grid(image: np.ndarray, results: dict[int, np.ndarray]) -> str:
    figure = Figure(figsize=(15, 6), dpi=90, constrained_layout=True)
    canvas = FigureCanvasAgg(figure)
    panels = [(1, image, "Original (8-bit / 256 levels)")]
    panels += [(2, results[5], "5-bit Quantization (32 levels)"),
               (3, results[4], "4-bit Quantization (16 levels)"),
               (4, results[3], "3-bit Quantization (8 levels)"),
               (5, results[2], "2-bit Quantization (4 levels)")]
    for position, array, title in panels:
        axis = figure.add_subplot(2, 3, position)
        axis.imshow(array)
        axis.set_title(title, fontsize=11, fontweight="bold")
        axis.axis("off")
    buffer = BytesIO()
    canvas.print_png(buffer)
    figure.clear()
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def process_session07_image(raw: bytes, operation: str) -> dict[str, Any]:
    if operation not in OPERATIONS:
        raise ValueError("Unsupported Session 07 operation.")

    bgr_image, original_info, input_note = _decode_bgr(raw)
    height, width = bgr_image.shape[:2]
    result: dict[str, Any] = {
        "session": 7,
        "operation": operation,
        "operation_label": OPERATIONS[operation]["label"],
        "academic_source": OPERATIONS[operation]["academic_source"],
        "original": original_info,
        "input_adapter_note": input_note,
        "summary": {"image_width": int(width), "image_height": int(height), "total_pixels": int(width * height)},
    }

    # sec7.py:28 — the same BGR to RGB conversion the source performs.
    image = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2RGB)
    image_max = int(image.max())

    if operation == "rgb_conversion":
        result.update({
            "result_type": "image",
            "image_base64": _encode_rgb(image),
            "mime_type": "image/png",
            "output": {"shape": [int(v) for v in image.shape], "channels": 3, "max_pixel_value": image_max},
            "summary": {**result["summary"], "shape": [int(v) for v in image.shape], "max_pixel_value": image_max, "first_pixel_rgb": [int(v) for v in image[0, 0].tolist()]},
        })

    elif operation in {"quantize_5bit", "quantize_4bit", "quantize_3bit", "quantize_2bit"}:
        bits = int(operation[-4])
        mapped, edge_count, levels = _quantize(image, bits)
        result.update({
            "result_type": "image",
            "image_base64": _encode_rgb(mapped),
            "mime_type": "image/png",
            "output": {"shape": [int(v) for v in mapped.shape], "channels": 3, "bits": bits, "levels": 2 ** bits},
            "summary": {**result["summary"], "bits": bits, "levels": 2 ** bits, "bin_edges": edge_count, "distinct_intensities": levels, "first_pixel_rgb": [int(v) for v in mapped[0, 0].tolist()]},
        })

    elif operation == "quantization_grid":
        quantized = {bits: _quantize(image, bits)[0] for bits in (5, 4, 3, 2)}
        result.update({
            "result_type": "plot",
            "plot_base64": _render_quantization_grid(image, quantized),
            "plot_mime_type": "image/png",
            "output": {"panels": 5, "bit_depths": [5, 4, 3, 2]},
            "summary": {**result["summary"], "panels": 5, "bit_depths": [5, 4, 3, 2], "max_pixel_value": image_max},
        })

    else:  # task_2bit_array / task_1bit_array — the fixed student test array.
        bits = 2 if operation == "task_2bit_array" else 1
        test_image = np.array([[0, 50, 100, 150, 200, 255]])
        mapped, edges = _quantize_array(test_image, bits)
        result.update({
            "result_type": "values",
            "output": {"shape": [1, 6]},
            "value_labels": [str(int(v)) for v in test_image[0].tolist()],
            "output_values": [int(v) for v in mapped[0].tolist()],
            "input_array": [int(v) for v in test_image[0].tolist()],
            "bin_edges": edges,
            "result_array": [int(v) for v in mapped[0].tolist()],
            "summary": {**result["summary"], "bits": bits, "levels": 2 ** bits, "input_array": [int(v) for v in test_image[0].tolist()], "result_array": [int(v) for v in mapped[0].tolist()], "bin_edges": edges},
        })

    return result
