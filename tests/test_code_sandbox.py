from __future__ import annotations

import base64
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import backend.main as api
from backend.services.code_sandbox import run_student_code

ROOT = Path(__file__).resolve().parents[1]
SAMPLE_IMAGE = ROOT / "tests" / "fixtures" / "test_sample.png"


@pytest.fixture(scope="module")
def image_bytes() -> bytes:
    return SAMPLE_IMAGE.read_bytes()


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    import shutil

    source_root = Path(api.__file__).resolve().parents[1] / "sources"
    (tmp_path / "sources").mkdir()
    for filename in ("sec4.py", "sec5.py", "sec6.py", "sec7.py"):
        shutil.copy2(source_root / filename, tmp_path / "sources" / filename)
    data_dir = tmp_path / "data"
    source_dir = data_dir / "official_sources"
    monkeypatch.setattr(api, "PROJECT_ROOT", tmp_path)
    monkeypatch.setattr(api, "DATA_DIR", data_dir)
    monkeypatch.setattr(api, "SOURCE_DIR", source_dir)
    monkeypatch.setattr(api, "DB_PATH", data_dir / "test.sqlite3")
    api.init_database()
    api._execute_rate_hits.clear()
    with TestClient(api.app) as test_client:
        yield test_client


def test_editor_runs_instructor_style_grayscale_code(image_bytes: bytes):
    code = (
        "import cv2\n"
        "gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)\n"
        "print('shape', gray.shape)\n"
        "cv2.imshow('gray', gray)\n"
        "cv2.waitKey(0)\n"
    )
    result = run_student_code(code, image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert "shape (300, 400)" in result["stdout"]
    assert result["image"]["channels"] == 1
    assert result["image_base64"]


def test_editor_runs_the_session07_vectorize_idiom(image_bytes: bytes):
    code = (
        "import cv2\n"
        "import numpy as np\n"
        "image = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)\n"
        "bins_2 = np.linspace(0, image.max(), 2**2)\n"
        "digitized = np.digitize(image, bins_2)\n"
        "quantized = np.vectorize(bins_2.tolist().__getitem__)(digitized - 1).astype(int)\n"
        "print('levels', sorted(set(quantized.flatten().tolist())))\n"
    )
    result = run_student_code(code, image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert "levels" in result["stdout"]


def test_editor_output_follows_edited_values(image_bytes: bytes):
    """The resize numbers he edits must change the image the editor returns."""
    small = "import cv2\nresized = cv2.resize(img, (300, 300))\n"
    large = "import cv2\nresized = cv2.resize(img, (700, 900))\n"
    first = run_student_code(small, image_bytes, "test_sample.png")
    second = run_student_code(large, image_bytes, "test_sample.png")
    assert first["ok"] is True, first["error"]
    assert second["ok"] is True, second["error"]
    assert (first["image"]["width"], first["image"]["height"]) == (300, 300)
    assert (second["image"]["width"], second["image"]["height"]) == (700, 900)
    assert first["image_base64"] != second["image_base64"]
    assert first["image_source"] == "variable:resized"


def test_editor_prints_matplotlib_figure(image_bytes: bytes):
    code = "import matplotlib.pyplot as plt\nplt.plot([1, 2, 3], [2, 4, 9])\nplt.show()\n"
    result = run_student_code(code, image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert result["image_source"] == "matplotlib"
    assert result["image_base64"]


def test_editor_reports_python_errors_with_line(image_bytes: bytes):
    result = run_student_code("print(1 / 0)\n", image_bytes)
    assert result["ok"] is False
    assert result["error"]["type"] == "ZeroDivisionError"
    assert result["error"]["line"] == 1


def test_editor_stops_a_runaway_loop(image_bytes: bytes):
    result = run_student_code("while True:\n    pass\n", image_bytes, timeout=12)
    assert result["ok"] is False
    assert result["timed_out"] is True
    assert "time limit" in result["error"]["message"]


def test_editor_blocks_network_and_system_imports(image_bytes: bytes):
    for code in ("import socket\n", "import subprocess\n", "import os\nos.system('id')\n"):
        result = run_student_code(code, image_bytes)
        assert result["ok"] is False
        assert result["error"]["type"] in {"CodeRejected", "AttributeError"}


def test_editor_blocks_file_access(image_bytes: bytes):
    result = run_student_code("print(open('/etc/passwd').read())\n", image_bytes)
    assert result["ok"] is False
    assert "open" in result["error"]["message"]

    numpy_read = run_student_code("import numpy as np\nprint(np.fromfile('/etc/passwd'))\n", image_bytes)
    assert numpy_read["ok"] is False
    assert "fromfile" in numpy_read["error"]["message"]


def test_editor_blocks_internal_attribute_escapes(image_bytes: bytes):
    result = run_student_code("print(().__class__.__bases__)\n", image_bytes)
    assert result["ok"] is False
    assert result["error"]["type"] == "CodeRejected"


def test_editor_cv2_imread_reads_the_uploaded_image_not_the_disk(image_bytes: bytes):
    code = "import cv2\nloaded = cv2.imread('/etc/passwd')\nprint(loaded.shape)\n"
    result = run_student_code(code, image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert result["stdout"].strip() == "(300, 400, 3)"


def test_execute_endpoint_runs_edited_code(client: TestClient, image_bytes: bytes):
    response = client.post(
        "/api/sessions/04/execute",
        data={"code": "print('hello from the editor')\nprint(img.shape)\n"},
        files={"file": ("test_sample.png", image_bytes, "image/png")},
    )
    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["ok"] is True
    assert "hello from the editor" in payload["stdout"]
    assert "(300, 400, 3)" in payload["stdout"]


def test_execute_endpoint_rejects_empty_and_unknown_requests(client: TestClient, image_bytes: bytes):
    empty = client.post("/api/sessions/05/execute", data={"code": "   "})
    assert empty.status_code == 422
    unknown = client.post("/api/sessions/08/execute", data={"code": "print(1)"})
    assert unknown.status_code == 404
    bad_file = client.post(
        "/api/sessions/04/execute",
        data={"code": "print(1)"},
        files={"file": ("notes.txt", b"not an image", "text/plain")},
    )
    assert bad_file.status_code == 415

def test_editor_runs_the_rgb_reconstruction_excerpt_on_its_own(image_bytes: bytes):
    code = (
        "reconstructed_rgb = 255.0 * (1.0 - cmyk_image[..., :3]) * (1.0 - cmyk_image[..., 3:])\n"
        "reconstructed_rgb = np.round(reconstructed_rgb).astype(np.uint8)\n"
    )
    result = run_student_code(code, image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert result["image_base64"]
    assert result["image"]["width"] == 400


def test_editor_reports_an_image_that_is_not_scaled(image_bytes: bytes):
    result = run_student_code("print('plain')", image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert result["image_scale"]["scaled"] is False


def test_editor_scales_a_large_photo_and_says_so():
    import cv2
    import numpy as np

    image = np.zeros((300, 2000, 3), dtype=np.uint8)
    image[:, :1000] = [0, 0, 255]
    image[:, 1000:] = [255, 0, 0]
    success, encoded = cv2.imencode(".png", image)
    assert success
    result = run_student_code("print(img.shape)", encoded.tobytes(), "big.png")
    assert result["ok"] is True, result["error"]
    assert result["image_scale"]["scaled"] is True
    assert result["image_scale"]["working_width"] == 1200
    assert "(180, 1200, 3)" in result["stdout"]

def test_editor_allowlist_closes_native_escapes(image_bytes: bytes):
    cases = [
        ("import numpy as np\nnp.ctypeslib.load_library('c', '.')\n", "ctypeslib"),
        ("import numpy as np\nprint(np.f2py)\n", "f2py"),
        ("import numpy as np\nnp.memmap('x')\n", "memmap"),
        ("import numpy as np\nnp.lib\n", "numpy.lib"),
        ("import matplotlib\nprint(matplotlib.cbook)\n", "cbook"),
        ("import cv2\ncv2.FileStorage('/etc/passwd', cv2.FILE_STORAGE_READ)\n", "Reading files"),
    ]
    for code, expected in cases:
        result = run_student_code(code, image_bytes)
        assert result["ok"] is False, code
        message = (result["error"] or {}).get("message", "")
        assert expected in message, (code, message)


def test_editor_allowlist_keeps_every_course_call(image_bytes: bytes):
    code = (
        "import numpy as np\n"
        "import cv2\n"
        "import matplotlib.pyplot as plt\n"
        "gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)\n"
        "bins = np.linspace(0, gray.max(), 4)\n"
        "print(gray.shape, np.digitize([10, 200], bins).tolist(), cv2.THRESH_BINARY)\n"
        "fig, ax = plt.subplots(1, 1, figsize=(4, 3))\n"
        "ax.imshow(gray, cmap='gray')\n"
        "ax.set_title('gray')\n"
        "ax.axis('off')\n"
        "plt.suptitle('test')\n"
        "plt.tight_layout()\n"
        "plt.show()\n"
    )
    result = run_student_code(code, image_bytes, "test_sample.png")
    assert result["ok"] is True, result["error"]
    assert "(300, 400)" in result["stdout"]
    assert result["image_base64"]

