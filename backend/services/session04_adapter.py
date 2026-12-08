"""Session 04 image operations implemented in a separate adapter.

The instructor's sec4.py remains read-only. Operations below mirror the
expressions and parameters present in that source file; this module does not
import or execute sec4.py because it contains top-level file and plotting I/O.
"""
from __future__ import annotations

import base64
from io import BytesIO
from typing import Any

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_PIXELS = 20_000_000

OPERATIONS: dict[str, dict[str, Any]] = {
    "grayscale": {"label": "Grayscale",
        "label_ar": "تدرجات الرمادي", "academic_source": "sec4.py:28", "explanation_en": "Convert the three-channel BGR image into a single grayscale channel using the exact OpenCV conversion constant in the source.", "explanation_ar": "تحويل صورة BGR ذات ثلاث قنوات إلى قناة واحدة بتدرجات الرمادي باستخدام ثابت التحويل الموجود في المصدر.",
        "explanation_steps_en": ["The input image has blue, green, and red channels in OpenCV's BGR order.", "cv2.cvtColor with COLOR_BGR2GRAY combines those channels into one intensity value per pixel."],
        "explanation_steps_ar": ["تحتوي الصورة على قنوات الأزرق والأخضر والأحمر بترتيب BGR الخاص بـ OpenCV.", "تجمع cv2.cvtColor مع COLOR_BGR2GRAY هذه القنوات في قيمة شدة واحدة لكل بكسل."]},
    "threshold_127": {"label": "Binary Threshold (127)",
        "label_ar": "عتبة ثنائية (127)", "academic_source": "sec4.py:28-31", "explanation_en": "Create the grayscale image, then apply a binary threshold of 127 with maximum value 255.", "explanation_ar": "إنشاء صورة رمادية ثم تطبيق عتبة ثنائية بقيمة 127، والقيمة القصوى للبكسل 255.",
        "explanation_steps_en": ["Convert the original BGR image to grayscale first.", "Compare every intensity with 127 using THRESH_BINARY.", "Pixels above the threshold become 255; the rest become 0."],
        "explanation_steps_ar": ["حوّل صورة BGR الأصلية إلى تدرجات الرمادي أولًا.", "قارن كل شدة بالقيمة 127 باستخدام THRESH_BINARY.", "تصبح البكسلات الأعلى من العتبة 255، وما عداها يصبح 0."]},
    "resize_300": {"label": "Resize (300 × 300)",
        "label_ar": "تغيير الحجم (300 × 300)", "academic_source": "sec4.py:36-37", "explanation_en": "Resize the BGR image to width 300 and height 300. OpenCV receives the size as (width, height).", "explanation_ar": "تغيير أبعاد صورة BGR إلى عرض 300 وارتفاع 300؛ ودالة OpenCV تستقبل الأبعاد بالترتيب (العرض، الارتفاع).",
        "explanation_steps_en": ["cv2.resize receives the source image and a target size.", "The tuple is (width, height), so the output is 300 pixels wide and 300 pixels high."],
        "explanation_steps_ar": ["تستقبل cv2.resize الصورة وحجمًا مستهدفًا.", "ترتيب القيم هو (العرض، الارتفاع)، لذلك يكون الناتج 300 بكسل عرضًا و300 بكسل ارتفاعًا."]},
    "rotate_90_cw": {"label": "Rotate 90° clockwise",
        "label_ar": "تدوير 90° مع عقارب الساعة", "academic_source": "sec4.py:39-40", "explanation_en": "Rotate the original BGR image 90 degrees clockwise using the OpenCV rotation flag from the source.", "explanation_ar": "تدوير صورة BGR الأصلية 90 درجة مع عقارب الساعة باستخدام ثابت التدوير الموجود في المصدر.",
        "explanation_steps_en": ["The rotation uses the original color image, not the grayscale result.", "ROTATE_90_CLOCKWISE turns the image by 90 degrees; width and height exchange places."],
        "explanation_steps_ar": ["يستخدم التدوير الصورة الملونة الأصلية، وليس ناتج التدرج الرمادي.", "يدوّر ROTATE_90_CLOCKWISE الصورة 90 درجة، فيتبادل العرض والارتفاع موضعيهما."]},
    "threshold_100": {"label": "Student Task · Threshold (100)",
        "label_ar": "مهمة الطالب · عتبة (100)", "academic_source": "sec4.py:69-70", "explanation_en": "Apply the student-task binary threshold of 100 to the grayscale image.", "explanation_ar": "تطبيق عتبة ثنائية بقيمة 100 على الصورة الرمادية، كما هو محدد في مهمة الطالب.",
        "explanation_steps_en": ["The source task applies this operation to the grayscale image created earlier.", "THRESH_BINARY compares each pixel with 100 and uses 255 as the maximum output value.", "The adapter recreates the source grayscale prerequisite from the uploaded image."],
        "explanation_steps_ar": ["تطبّق مهمة المصدر هذه العملية على الصورة الرمادية التي أُنشئت سابقًا.", "تقارن THRESH_BINARY كل بكسل بالقيمة 100 وتستخدم 255 كأقصى قيمة للناتج.", "يعيد المحوّل إنشاء خطوة التدرج الرمادي السابقة من الصورة المرفوعة."]},
    "resize_150": {"label": "Student Task · Resize (150 × 150)",
        "label_ar": "مهمة الطالب · تغيير الحجم (150 × 150)", "academic_source": "sec4.py:72-73", "explanation_en": "Resize the original image to 150 by 150 pixels, using the source width-height order.", "explanation_ar": "تغيير حجم الصورة الأصلية إلى 150 × 150 بكسل وفق ترتيب العرض ثم الارتفاع في المصدر.",
        "explanation_steps_en": ["The task resizes the original image rather than a previously transformed result.", "The size tuple specifies width first and height second."],
        "explanation_steps_ar": ["تغيّر المهمة حجم الصورة الأصلية، وليس ناتج عملية سابقة.", "تحدد قيم الحجم العرض أولًا ثم الارتفاع."]},
    "rotate_180": {"label": "Student Task · Rotate 180°",
        "label_ar": "مهمة الطالب · تدوير 180°", "academic_source": "sec4.py:75-76", "explanation_en": "Rotate the original image by 180 degrees using the source OpenCV rotation flag.", "explanation_ar": "تدوير الصورة الأصلية 180 درجة باستخدام ثابت التدوير الموجود في المصدر.",
        "explanation_steps_en": ["The operation starts from the original BGR image.", "ROTATE_180 turns the image upside down without changing its dimensions."],
        "explanation_steps_ar": ["تبدأ العملية من صورة BGR الأصلية.", "يقلب ROTATE_180 الصورة رأسًا على عقب دون تغيير أبعادها."]},
}


def _pixel_summary(image: np.ndarray) -> dict[str, Any]:
    height, width = image.shape[:2]
    channels = 1 if image.ndim == 2 else int(image.shape[2])
    first_pixel: list[int] | int
    if image.ndim == 2:
        first_pixel = int(image[0, 0])
    else:
        first_pixel = [int(value) for value in image[0, 0].tolist()]
    return {
        "width": int(width),
        "height": int(height),
        "shape": [int(value) for value in image.shape],
        "channels": channels,
        "first_pixel": first_pixel,
        "first_pixel_order": "BGR" if channels == 3 else ("BGRA" if channels == 4 else "grayscale"),
        "total_pixels": int(width * height),
    }


def _decode_bgr(raw: bytes) -> tuple[np.ndarray, str | None, dict[str, Any]]:
    # Inspect image headers before OpenCV allocates the decoded pixel array.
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
    decoded = cv2.imdecode(encoded, cv2.IMREAD_UNCHANGED)
    if decoded is None:
        raise ValueError("The uploaded file could not be decoded as an image.")
    height, width = decoded.shape[:2]
    if height <= 0 or width <= 0 or height * width > MAX_IMAGE_PIXELS:
        raise ValueError(f"Image dimensions exceed the safe limit of {MAX_IMAGE_PIXELS:,} pixels.")

    # Preserve metadata from the uploaded representation before any adapter
    # normalization, so the UI never reports a grayscale/BGRA file as BGR.
    source_info = _pixel_summary(decoded)
    if decoded.ndim == 3 and decoded.shape[2] == 3:
        source_info["first_pixel_bgr"] = [int(value) for value in decoded[0, 0].tolist()]
        source_info["first_pixel_rgb"] = [int(value) for value in decoded[0, 0][::-1].tolist()]
    elif decoded.ndim == 3 and decoded.shape[2] == 4:
        source_info["first_pixel_bgra"] = [int(value) for value in decoded[0, 0].tolist()]
        source_info["first_pixel_bgr"] = [int(value) for value in decoded[0, 0][:3].tolist()]
        source_info["first_pixel_rgb"] = [int(value) for value in decoded[0, 0][2::-1].tolist()]

    note = None
    # Input adapters normalize unusual channel formats without changing the
    # instructor's 3-channel BGR processing expressions below.
    if decoded.ndim == 2:
        decoded = cv2.cvtColor(decoded, cv2.COLOR_GRAY2BGR)
        note = "Grayscale input was adapted to 3-channel BGR for the Session 04 operations."
    elif decoded.ndim == 3 and decoded.shape[2] == 4:
        decoded = cv2.cvtColor(decoded, cv2.COLOR_BGRA2BGR)
        note = "Alpha channel was removed by the input adapter; Session 04 operations use 3-channel BGR."
    elif decoded.ndim != 3 or decoded.shape[2] != 3:
        raise ValueError("Supported image channels are grayscale, BGR, or BGRA.")
    return decoded, note, source_info


def process_session04_image(raw: bytes, operation: str) -> dict[str, Any]:
    if operation not in OPERATIONS:
        raise ValueError("Unsupported Session 04 operation.")

    image, input_note, original_info = _decode_bgr(raw)
    processing_input_info = _pixel_summary(image)
    # Session 04 also converts BGR to RGB for Matplotlib display (sec4.py:46).
    rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    processing_input_info["first_pixel_bgr"] = [int(value) for value in image[0, 0].tolist()]
    processing_input_info["first_pixel_rgb"] = [int(value) for value in rgb_image[0, 0].tolist()]

    # The mathematical calls and fixed parameters match the instructor source.
    if operation == "grayscale":
        result = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    elif operation == "threshold_127":
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        _, result = cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)
    elif operation == "resize_300":
        result = cv2.resize(image, (300, 300))
    elif operation == "rotate_90_cw":
        result = cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE)
    elif operation == "threshold_100":
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        _, result = cv2.threshold(gray, 100, 255, cv2.THRESH_BINARY)
    elif operation == "resize_150":
        result = cv2.resize(image, (150, 150))
    else:  # rotate_180
        result = cv2.rotate(image, cv2.ROTATE_180)

    success, encoded = cv2.imencode(".png", result)
    if not success:
        raise RuntimeError("Could not encode the processed image.")

    output_info = _pixel_summary(result)
    return {
        "operation": operation,
        "operation_label": OPERATIONS[operation]["label"],
        "academic_source": OPERATIONS[operation]["academic_source"],
        "original": original_info,
        "processing_input": processing_input_info,
        "output": output_info,
        "input_adapter_note": input_note,
        "mime_type": "image/png",
        "image_base64": base64.b64encode(encoded.tobytes()).decode("ascii"),
    }
