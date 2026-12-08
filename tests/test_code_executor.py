import cv2
import numpy as np
import pytest
from backend.services.code_executor import parse_and_execute_code


@pytest.fixture
def test_image_raw():
    img = np.zeros((100, 100, 3), dtype=np.uint8)
    cv2.rectangle(img, (20, 20), (80, 80), (120, 150, 200), -1)
    _, encoded = cv2.imencode(".png", img)
    return encoded.tobytes()


def test_code_executor_threshold_change(test_image_raw):
    code_127 = """
gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
_, thresh = cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)
"""
    res1 = parse_and_execute_code(test_image_raw, code_127)
    assert res1["mime_type"] == "image/png"
    assert "image_base64" in res1
    assert res1["output"]["width"] == 100

    code_180 = """
gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
_, thresh = cv2.threshold(gray, 180, 255, cv2.THRESH_BINARY)
"""
    res2 = parse_and_execute_code(test_image_raw, code_180)
    assert res2["image_base64"] != res1["image_base64"], "Changing threshold must change output image"


def test_code_executor_resize(test_image_raw):
    code = "resized = cv2.resize(image, (350, 250))"
    res = parse_and_execute_code(test_image_raw, code)
    assert res["output"]["width"] == 350
    assert res["output"]["height"] == 250


def test_code_executor_rotate(test_image_raw):
    code = "rotated = cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE)"
    res = parse_and_execute_code(test_image_raw, code)
    assert res["output"]["width"] == 100


def test_code_executor_gaussian_blur(test_image_raw):
    code = "blurred = cv2.GaussianBlur(image, (5, 5), 0)"
    res = parse_and_execute_code(test_image_raw, code)
    assert res["mime_type"] == "image/png"


def test_code_executor_brightness_and_contrast_parameters_change_output(test_image_raw):
    brightness = parse_and_execute_code(
        test_image_raw,
        "adjusted = cv2.convertScaleAbs(image, alpha=1.0, beta=35)",
    )
    contrast = parse_and_execute_code(
        test_image_raw,
        "adjusted = cv2.convertScaleAbs(image, alpha=1.8, beta=0)",
    )
    assert brightness["image_base64"] != contrast["image_base64"]
    assert brightness["operation"] == "brightness"
    assert contrast["operation"] == "contrast"


def test_code_executor_flip_and_canny_edges_return_real_images(test_image_raw):
    flipped = parse_and_execute_code(test_image_raw, "result = cv2.flip(image, 1)")
    edges = parse_and_execute_code(
        test_image_raw,
        "gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)\nedges = cv2.Canny(gray, 80, 160)",
    )
    assert flipped["mime_type"] == "image/png"
    assert flipped["operation"] == "flip"
    assert edges["output"]["shape"] == [100, 100]
    assert edges["operation"] == "canny_80_160"


def test_code_executor_rejects_out_of_range_workspace_parameters(test_image_raw):
    with pytest.raises(ValueError, match="alpha must be between 0 and 4"):
        parse_and_execute_code(
            test_image_raw,
            "adjusted = cv2.convertScaleAbs(image, alpha=5, beta=0)",
        )
    with pytest.raises(ValueError, match="threshold1 < threshold2"):
        parse_and_execute_code(
            test_image_raw,
            "gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)\nedges = cv2.Canny(gray, 180, 90)",
        )


def test_code_executor_rejects_import(test_image_raw):
    code = """
import os
resized = cv2.resize(image, (100, 100))
"""
    with pytest.raises(ValueError, match="Python construct 'Import' is not supported"):
        parse_and_execute_code(test_image_raw, code)


def test_code_executor_rejects_arbitrary_call(test_image_raw):
    code = "print('hello')"
    with pytest.raises(ValueError, match="Unsupported call 'print'"):
        parse_and_execute_code(test_image_raw, code)


def test_code_executor_rejects_syntax_error(test_image_raw):
    code = "this is not python : : :"
    with pytest.raises(ValueError, match="Syntax error"):
        parse_and_execute_code(test_image_raw, code)
