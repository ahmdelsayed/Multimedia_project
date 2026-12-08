"""Session 05 histogram operations adapted from the protected instructor source.

The instructor's sec5.py remains byte-for-byte unchanged. Its operations are
module-level statements, so this adapter mirrors the exact OpenCV/Matplotlib
calls and preserves the original manual nested loops rather than importing or
executing the side-effectful source module.
"""
from __future__ import annotations

import base64
from io import BytesIO
from typing import Any

import cv2
import numpy as np
from matplotlib.figure import Figure
from matplotlib.backends.backend_agg import FigureCanvasAgg
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_PIXELS = 20_000_000

OPERATIONS: dict[str, dict[str, Any]] = {
    "matplotlib_gray": {
        "label": "Matplotlib Grayscale Histogram",
        "label_ar": "مدرج رمادي باستخدام Matplotlib",
        "academic_source": "sec5.py:31-35",
        "explanation_en": "Use Matplotlib hist on the flattened grayscale pixel array with 256 bins over the 0–256 intensity range.",
        "explanation_ar": "استخدام Matplotlib hist على مصفوفة البكسلات الرمادية بعد فردها، مع 256 فئة ونطاق شدة من 0 إلى 256.",
        "explanation_steps_en": ["The source reads the image as grayscale, so each pixel is one intensity value.", "ravel() presents all pixels as a one-dimensional sequence.", "hist uses 256 bins across the 0–256 range to count intensities."],
        "explanation_steps_ar": ["يقرأ المصدر الصورة كتدرجات رمادية، لذلك يحمل كل بكسل قيمة شدة واحدة.", "تعرض ravel() جميع البكسلات كتسلسل أحادي البعد.", "تستخدم hist عدد 256 فئة ضمن المجال 0–256 لعدّ قيم الشدة."],
    },
    "manual_gray": {
        "label": "Manual Histogram Counting",
        "label_ar": "حساب المدرج يدويًا",
        "academic_source": "sec5.py:40-49",
        "explanation_en": "Count each grayscale intensity in 256 buckets using the instructor nested row and pixel loops.",
        "explanation_ar": "عدّ تكرار كل درجة رمادية داخل 256 خانة باستخدام حلقتي الصف والبكسل اليدويتين كما في كود المحاضر.",
        "explanation_steps_en": ["Start with 256 zero counts, one for each possible 8-bit intensity.", "Visit every row and pixel, then increment the bucket indexed by that pixel's value.", "The resulting array is the manually counted histogram."],
        "explanation_steps_ar": ["ابدأ بـ256 عدّادًا تساوي صفرًا، واحدًا لكل شدة ممكنة ضمن 8 بت.", "مرّ على كل صف وبكسل، ثم زد العداد الذي يطابق قيمة البكسل.", "المصفوفة الناتجة هي المدرج الذي حُسب يدويًا."],
    },
    "opencv_gray": {
        "label": "OpenCV Grayscale Histogram",
        "label_ar": "مدرج رمادي باستخدام OpenCV",
        "academic_source": "sec5.py:54-63",
        "explanation_en": "Calculate a 256-bin grayscale histogram with cv2.calcHist and plot the returned values.",
        "explanation_ar": "حساب مدرج رمادي من 256 فئة باستخدام cv2.calcHist ثم رسم القيم الناتجة.",
        "explanation_steps_en": ["calcHist receives the grayscale image and channel index 0.", "The arguments request 256 bins over the 0–256 intensity range.", "OpenCV returns one count per intensity bin for plotting."],
        "explanation_steps_ar": ["تستقبل calcHist الصورة الرمادية ورقم القناة 0.", "تطلب المعاملات 256 فئة ضمن مجال الشدة 0–256.", "تعيد OpenCV عدد البكسلات في كل فئة لتمثيلها بيانيًا."],
    },
    "opencv_color": {
        "label": "Color Histogram (BGR Channels)",
        "label_ar": "مدرج القنوات اللونية (BGR)",
        "academic_source": "sec5.py:68-76",
        "explanation_en": "Loop over B, G, and R channel indices and calculate one 256-bin histogram for each channel.",
        "explanation_ar": "التكرار على قنوات B وG وR وحساب مدرج من 256 فئة لكل قناة على حدة.",
        "explanation_steps_en": ["The source image uses OpenCV's BGR channel order.", "The loop selects each channel in turn and computes its 256-bin histogram.", "The plot colors identify the curves; they do not change the channel data."],
        "explanation_steps_ar": ["تستخدم الصورة ترتيب القنوات BGR الخاص بـ OpenCV.", "تختار الحلقة كل قناة بالتتابع وتحسب مدرجها ذي 256 فئة.", "تحدد ألوان الرسم المنحنيات ولا تغيّر بيانات القنوات."],
    },
    "masked_square": {
        "label": "Masked Region Histogram (50:150)",
        "label_ar": "مدرج منطقة محددة بالقناع (50:150)",
        "academic_source": "sec5.py:81-87",
        "explanation_en": "Create a mask, select the source 50:150 square slice, and calculate the histogram only for selected pixels.",
        "explanation_ar": "إنشاء قناع وتحديد المربع من 50 إلى 150 كما في المصدر، ثم حساب المدرج للبكسلات المحددة فقط.",
        "explanation_steps_en": ["Create a zero-valued mask with the same height and width as the image.", "Set rows 50:150 and columns 50:150 to 255 to select the square region.", "calcHist counts only pixels covered by the mask; image boundaries clip the slice naturally."],
        "explanation_steps_ar": ["أنشئ قناعًا أصفاره تساوي أبعاد الصورة.", "اجعل الصفوف 50:150 والأعمدة 50:150 تساوي 255 لتحديد المنطقة المربعة.", "تحسب calcHist البكسلات التي يغطيها القناع فقط، وتُقص المنطقة تلقائيًا عند حدود الصورة."],
    },
    "task_16_bins": {
        "label": "Student Task · 16-bin Histogram",
        "label_ar": "مهمة الطالب · مدرج من 16 فئة",
        "academic_source": "sec5.py:92-95",
        "explanation_en": "Calculate a grayscale histogram using 16 bins instead of 256.",
        "explanation_ar": "حساب مدرج الصورة الرمادية باستخدام 16 فئة بدلًا من 256.",
        "explanation_steps_en": ["The grayscale image is divided into 16 intensity intervals.", "calcHist returns a 16-by-1 array of counts.", "The source prints the array shape to confirm the requested bin count."],
        "explanation_steps_ar": ["تُقسّم درجات الصورة الرمادية إلى 16 مجالًا للشدة.", "تعيد calcHist مصفوفة أعداد أبعادها 16×1.", "يطبع المصدر شكل المصفوفة للتحقق من عدد الفئات المطلوب."],
    },
    "task_total_check": {
        "label": "Student Task · Histogram Total Verification",
        "label_ar": "مهمة الطالب · التحقق من إجمالي البكسلات",
        "academic_source": "sec5.py:97-99",
        "explanation_en": "Compare the sum of histogram counts with image height multiplied by image width.",
        "explanation_ar": "مقارنة مجموع تكرارات المدرج بإجمالي البكسلات، أي ارتفاع الصورة مضروبًا في عرضها.",
        "explanation_steps_en": ["Sum every histogram bin to get the number of counted pixels.", "Compute the expected total as image height times image width.", "The two totals should match when every pixel is included once."],
        "explanation_steps_ar": ["اجمع قيم جميع فئات المدرج للحصول على عدد البكسلات المحسوبة.", "احسب العدد المتوقع بضرب ارتفاع الصورة في عرضها.", "ينبغي أن يتطابق العددان عند تضمين كل بكسل مرة واحدة."],
    },
    "task_top_half": {
        "label": "Student Task · Top-half Histogram Mask",
        "label_ar": "مهمة الطالب · قناع النصف العلوي",
        "academic_source": "sec5.py:101-104",
        "explanation_en": "Create a mask for the top half using integer division, then calculate the histogram for that region.",
        "explanation_ar": "إنشاء قناع للنصف العلوي باستخدام القسمة الصحيحة، ثم حساب المدرج لهذه المنطقة.",
        "explanation_steps_en": ["Integer division by 2 finds the row where the image's top half ends.", "Set the mask to 255 above that row and leave the lower half at zero.", "calcHist counts grayscale intensities only in the selected top region."],
        "explanation_steps_ar": ["تحدد القسمة الصحيحة على 2 الصف الذي ينتهي عنده النصف العلوي.", "اجعل القناع 255 فوق ذلك الصف واترك النصف السفلي صفرًا.", "تحسب calcHist درجات الرمادي في المنطقة العلوية المحددة فقط."],
    },
}


def _pixel_summary(image: np.ndarray) -> dict[str, Any]:
    height, width = image.shape[:2]
    channels = 1 if image.ndim == 2 else int(image.shape[2])
    pixel: list[int] | int
    if image.ndim == 2:
        pixel = int(image[0, 0])
        order = "grayscale"
    else:
        pixel = [int(value) for value in image[0, 0].tolist()]
        order = "BGRA" if channels == 4 else "BGR"
    result: dict[str, Any] = {
        "width": int(width),
        "height": int(height),
        "shape": [int(value) for value in image.shape],
        "channels": channels,
        "first_pixel": pixel,
        "first_pixel_order": order,
        "total_pixels": int(width * height),
    }
    if channels == 3:
        result["first_pixel_bgr"] = pixel
        result["first_pixel_rgb"] = [int(value) for value in image[0, 0][::-1].tolist()]
    elif channels == 4:
        result["first_pixel_bgra"] = pixel
        result["first_pixel_bgr"] = [int(value) for value in image[0, 0][:3].tolist()]
        result["first_pixel_rgb"] = [int(value) for value in image[0, 0][2::-1].tolist()]
    return result


def _decode_session05_images(raw: bytes) -> tuple[np.ndarray, np.ndarray, dict[str, Any], str | None]:
    """Mirror cv2.imread(path, 0) and cv2.imread(path) using uploaded bytes."""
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
    gray = cv2.imdecode(encoded, cv2.IMREAD_GRAYSCALE)
    bgr = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    if source is None or gray is None or bgr is None:
        raise ValueError("The uploaded file could not be decoded as a supported image.")
    height, width = gray.shape[:2]
    if height <= 0 or width <= 0 or height * width > MAX_IMAGE_PIXELS:
        raise ValueError(f"Image dimensions exceed the safe limit of {MAX_IMAGE_PIXELS:,} pixels.")

    source_info = _pixel_summary(source)
    note = None
    if source.ndim == 2:
        note = "The uploaded grayscale image is read as grayscale and color by the same two OpenCV modes used in sec5.py."
    elif source.ndim == 3 and source.shape[2] == 4:
        note = "The uploaded alpha channel is discarded by cv2.imread(path) default color mode, matching the Session 05 source behavior."
    elif source.ndim == 3 and source.shape[2] == 3:
        source_info["first_pixel_bgr"] = [int(value) for value in source[0, 0].tolist()]
        source_info["first_pixel_rgb"] = [int(value) for value in source[0, 0][::-1].tolist()]
    else:
        raise ValueError("Supported image channels are grayscale, BGR, or BGRA.")
    return gray, bgr, source_info, note


def _render_plot(
    operation: str,
    *,
    gray: np.ndarray,
    histogram: np.ndarray | None = None,
    color_series: list[dict[str, Any]] | None = None,
) -> str:
    """Render the source plot expression to PNG without using pyplot globals."""
    figure = Figure(figsize=(8.4, 4.6), dpi=110, constrained_layout=True)
    canvas = FigureCanvasAgg(figure)
    axis = figure.add_subplot(1, 1, 1)

    if operation == "matplotlib_gray":
        # Same plotting call and arguments as sec5.py:31.
        axis.hist(gray.ravel(), bins=256, range=(0, 256))
        axis.set_title("plt.hist")
        axis.set_xlabel("Pixel intensity (0-255)")
        axis.set_ylabel("Number of pixels")
    elif operation == "manual_gray":
        axis.plot(histogram)
        axis.set_title("Manual Counting Histogram")
        axis.set_xlabel("Pixel intensity")
        axis.set_ylabel("Number of pixels")
    elif operation == "opencv_gray":
        axis.plot(histogram)
        axis.set_xlim([0, 256])
        axis.set_title("calcHist (gray)")
        axis.set_xlabel("Pixel intensity")
        axis.set_ylabel("Number of pixels")
    elif operation == "opencv_color":
        # Preserve the source channel order and matplotlib color identifiers.
        for series in color_series or []:
            axis.plot(series["values"], color=series["plot_color"])
        axis.set_xlim([0, 256])
        axis.set_title("calcHist (color)")
        axis.set_xlabel("Pixel intensity")
        axis.set_ylabel("Number of pixels")
    elif operation == "masked_square":
        axis.plot(histogram)
        axis.set_title("Masked Region Histogram")
    elif operation == "task_16_bins":
        # sec5.py computes and prints the 16-bin histogram but does not plot it.
        # This plot is a presentation-only view of that exact cv2.calcHist output.
        values = np.asarray(histogram).reshape(-1)
        axis.bar(np.arange(values.size), values, width=0.88)
        axis.set_title("16-bin Histogram · result visualization")
        axis.set_xlabel("Bin index")
        axis.set_ylabel("Number of pixels")
    elif operation == "task_total_check":
        axis.plot(histogram)
        axis.set_xlim([0, 256])
        axis.set_title("Histogram Count Verification")
        axis.set_xlabel("Pixel intensity")
        axis.set_ylabel("Number of pixels")
    elif operation == "task_top_half":
        axis.plot(histogram)
        axis.set_xlim([0, 256])
        axis.set_title("Top-half Mask Histogram")
        axis.set_xlabel("Pixel intensity")
        axis.set_ylabel("Number of pixels")

    buffer = BytesIO()
    canvas.print_png(buffer)
    figure.clear()
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def process_session05_image(raw: bytes, operation: str) -> dict[str, Any]:
    if operation not in OPERATIONS:
        raise ValueError("Unsupported Session 05 operation.")

    gray, img, original_info, input_note = _decode_session05_images(raw)
    height, width = gray.shape
    histogram: np.ndarray
    series: list[dict[str, Any]]
    summary: dict[str, Any] = {
        "image_width": int(width),
        "image_height": int(height),
        "total_pixels": int(height * width),
    }
    color_series: list[dict[str, Any]] | None = None

    if operation == "matplotlib_gray":
        # Source: plt.hist(gray.ravel(), bins=256, range=(0, 256))
        figure = Figure(figsize=(8.4, 4.6), dpi=110, constrained_layout=True)
        canvas = FigureCanvasAgg(figure)
        axis = figure.add_subplot(1, 1, 1)
        counts, bin_edges, _ = axis.hist(gray.ravel(), bins=256, range=(0, 256))
        buffer = BytesIO()
        canvas.print_png(buffer)
        plot_base64 = base64.b64encode(buffer.getvalue()).decode("ascii")
        figure.clear()
        histogram = np.asarray(counts, dtype=np.int64)
        series = [{"name": "Grayscale", "channel": "gray", "values": histogram.tolist()}]
        summary.update({"bin_count": 256, "count_sum": int(histogram.sum()), "bin_edge_count": int(len(bin_edges))})
    elif operation == "manual_gray":
        # Keep the instructor's explicit 256 buckets and nested pixel loops.
        hist_manual = np.zeros(256, dtype=int)
        for row in gray:
            for pixel in row:
                hist_manual[pixel] += 1
        histogram = hist_manual
        series = [{"name": "Manual grayscale", "channel": "gray", "values": histogram.tolist()}]
        plot_base64 = _render_plot(operation, gray=gray, histogram=histogram)
        summary.update({"bin_count": 256, "count_sum": int(histogram.sum())})
    elif operation == "opencv_gray":
        hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
        histogram = hist
        series = [{"name": "Grayscale", "channel": "gray", "values": hist.reshape(-1).astype(float).tolist()}]
        plot_base64 = _render_plot(operation, gray=gray, histogram=hist)
        summary.update({"bin_count": 256, "count_sum": int(round(float(hist.sum()))), "zero_intensity_pixels": int(hist[0, 0])})
    elif operation == "opencv_color":
        color_series = []
        # Preserve the instructor loop: enumerate(('b', 'g', 'r')).
        for i, col in enumerate(("b", "g", "r")):
            channel_histogram = cv2.calcHist([img], [i], None, [256], [0, 256])
            color_series.append({
                "name": {"b": "Blue", "g": "Green", "r": "Red"}[col],
                "channel": col.upper(),
                "plot_color": col,
                "values": channel_histogram.reshape(-1).astype(float).tolist(),
                "count_sum": int(round(float(channel_histogram.sum()))),
            })
        histogram = np.asarray([item["values"] for item in color_series], dtype=np.float64)
        series = [{key: value for key, value in item.items() if key != "plot_color"} for item in color_series]
        plot_base64 = _render_plot(operation, gray=gray, color_series=color_series)
        summary.update({"bin_count": 256, "channel_order": ["B", "G", "R"], "count_sum_per_channel": [item["count_sum"] for item in color_series]})
    elif operation == "masked_square":
        mask = np.zeros(gray.shape, np.uint8)
        mask[50:150, 50:150] = 255
        hist_masked = cv2.calcHist([gray], [0], mask, [256], [0, 256])
        histogram = hist_masked
        series = [{"name": "Masked region", "channel": "gray", "values": hist_masked.reshape(-1).astype(float).tolist()}]
        plot_base64 = _render_plot(operation, gray=gray, histogram=hist_masked)
        selected_pixels = int(cv2.countNonZero(mask))
        summary.update({"bin_count": 256, "selected_pixels": selected_pixels, "count_sum": int(round(float(hist_masked.sum())))})
    elif operation == "task_16_bins":
        hist16 = cv2.calcHist([gray], [0], None, [16], [0, 256])
        histogram = hist16
        series = [{"name": "16-bin grayscale", "channel": "gray", "values": hist16.reshape(-1).astype(float).tolist()}]
        plot_base64 = _render_plot(operation, gray=gray, histogram=hist16)
        summary.update({"bin_count": 16, "histogram_shape": list(hist16.shape), "count_sum": int(round(float(hist16.sum())))})
    elif operation == "task_total_check":
        hist_all = cv2.calcHist([gray], [0], None, [256], [0, 256])
        histogram = hist_all
        series = [{"name": "All grayscale pixels", "channel": "gray", "values": hist_all.reshape(-1).astype(float).tolist()}]
        plot_base64 = _render_plot(operation, gray=gray, histogram=hist_all)
        histogram_total = float(hist_all.sum())
        expected_total = int(gray.shape[0] * gray.shape[1])
        summary.update({
            "bin_count": 256,
            "histogram_total": int(round(histogram_total)),
            "expected_total_pixels": expected_total,
            "matches_total_pixels": int(round(histogram_total)) == expected_total,
        })
    else:  # task_top_half — source lines 101–104
        mask_top = np.zeros(gray.shape, np.uint8)
        mask_top[:gray.shape[0] // 2, :] = 255
        top_hist = cv2.calcHist([gray], [0], mask_top, [256], [0, 256])
        histogram = top_hist
        series = [{"name": "Top half", "channel": "gray", "values": top_hist.reshape(-1).astype(float).tolist()}]
        plot_base64 = _render_plot(operation, gray=gray, histogram=top_hist)
        summary.update({
            "bin_count": 256,
            "selected_pixels": int(cv2.countNonZero(mask_top)),
            "top_half_histogram_total": int(round(float(top_hist.sum()))),
        })

    return {
        "session": 5,
        "operation": operation,
        "operation_label": OPERATIONS[operation]["label"],
        "academic_source": OPERATIONS[operation]["academic_source"],
        "original": original_info,
        "processing_input": {
            "gray_shape": [int(value) for value in gray.shape],
            "bgr_shape": [int(value) for value in img.shape],
            "gray_first_pixel": int(gray[0, 0]),
            "first_pixel_bgr": [int(value) for value in img[0, 0].tolist()],
            "first_pixel_rgb": [int(value) for value in img[0, 0][::-1].tolist()],
        },
        "summary": summary,
        "histogram": {
            "shape": list(histogram.shape),
            "series": series,
        },
        "plot_mime_type": "image/png",
        "plot_base64": plot_base64,
        "input_adapter_note": input_note,
    }
