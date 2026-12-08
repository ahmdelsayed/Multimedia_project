from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import backend.main as api


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    import shutil

    source_root = Path(api.__file__).resolve().parents[1]
    for filename in ("sec4.py", "sec5.py", "sec6.py"):
        shutil.copy2(source_root / filename, tmp_path / filename)
    data_dir = tmp_path / "data"
    source_dir = data_dir / "official_sources"
    monkeypatch.setattr(api, "PROJECT_ROOT", tmp_path)
    monkeypatch.setattr(api, "DATA_DIR", data_dir)
    monkeypatch.setattr(api, "SOURCE_DIR", source_dir)
    monkeypatch.setattr(api, "DB_PATH", data_dir / "test.sqlite3")
    api.init_database()
    with TestClient(api.app) as test_client:
        yield test_client


def test_removed_project_features_have_no_routes_or_assets(client: TestClient):
    page = client.get("/")
    health = client.get("/api/health")
    assert page.status_code == 200
    for removed_route in ("updates", "about", "team", "admin"):
        assert f"#/{removed_route}" not in page.text
    assert health.status_code == 200
    assert health.json()["version"] == "0.6.0"
    assert "admin_configured" not in health.json()
    for removed_path in (
        "/api/admin/lessons",
        "/api/admin/sources",
        "/assets/js/admin.js",
        "/assets/js/updates.js",
    ):
        assert client.get(removed_path).status_code == 404
    assert [item["id"] for item in client.get("/api/lessons").json()] == [
        "session-04", "session-05", "session-06"
    ]


def test_frontend_resources_are_revalidated(client: TestClient):
    for path in ("/", "/assets/js/lessons.js", "/assets/css/components.css"):
        response = client.get(path)
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-cache, must-revalidate"
    assert "operation-card-groups" in client.get("/assets/js/lessons.js").text


def test_legacy_admin_upload_data_is_removed_on_database_initialization(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
):
    import shutil
    import sqlite3

    project_root = Path(api.__file__).resolve().parents[1]
    for filename in ("sec4.py", "sec5.py", "sec6.py"):
        shutil.copy2(project_root / filename, tmp_path / filename)
    data_dir = tmp_path / "data"
    source_dir = data_dir / "official_sources"
    source_dir.mkdir(parents=True)
    monkeypatch.setattr(api, "PROJECT_ROOT", tmp_path)
    monkeypatch.setattr(api, "DATA_DIR", data_dir)
    monkeypatch.setattr(api, "SOURCE_DIR", source_dir)
    monkeypatch.setattr(api, "DB_PATH", data_dir / "test.sqlite3")

    upload_id = "upload-" + "a" * 32
    upload_path = source_dir / f"{upload_id}.py"
    adapter_dir = data_dir / "adapters"
    adapter_dir.mkdir()
    adapter_path = adapter_dir / f"adapter-{upload_id}.json"
    upload_path.write_text("# legacy uploaded source", encoding="utf-8")
    adapter_path.write_text("{}", encoding="utf-8")
    with sqlite3.connect(api.DB_PATH) as connection:
        connection.execute(
            "CREATE TABLE lessons (id TEXT PRIMARY KEY, title TEXT NOT NULL, source_path TEXT NOT NULL)"
        )
        connection.execute(
            "INSERT INTO lessons (id, title, source_path) VALUES (?, ?, ?)",
            (upload_id, "Legacy upload", str(upload_path.relative_to(tmp_path))),
        )

    api.init_database()

    with api.get_db() as connection:
        remaining_upload = connection.execute(
            "SELECT id FROM lessons WHERE id = ?", (upload_id,)
        ).fetchone()
        builtin_count = connection.execute(
            "SELECT COUNT(*) FROM lessons WHERE id LIKE 'session-%'"
        ).fetchone()[0]
    assert remaining_upload is None
    assert builtin_count == 3
    assert not upload_path.exists()
    assert not adapter_path.exists()


def test_session04_operations_are_source_backed(client: TestClient):
    response = client.get("/api/sessions/04/operations")
    assert response.status_code == 200
    operation_items = {item["id"]: item for item in response.json()["operations"]}
    assert set(operation_items) == {
        "grayscale", "threshold_127", "resize_300", "rotate_90_cw",
        "threshold_100", "resize_150", "rotate_180",
    }
    assert "cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)" in operation_items["grayscale"]["source_code"]
    assert operation_items["threshold_127"]["source_start_line"] == 28
    assert operation_items["threshold_127"]["explanation_ar"]


def test_session04_image_processing_returns_real_png_output(client: TestClient):
    import cv2
    import numpy as np

    source_image = np.zeros((2, 3, 3), dtype=np.uint8)
    source_image[0, 0] = [0, 0, 255]
    source_image[0, 1] = [255, 255, 255]
    success, encoded = cv2.imencode(".png", source_image)
    assert success

    response = client.post(
        "/api/sessions/04/process",
        files={"file": ("test.png", encoded.tobytes(), "image/png")},
        data={"operation": "grayscale"},
    )
    assert response.status_code == 200
    result = response.json()
    assert result["academic_source"] == "sec4.py:28"
    assert result["original"]["shape"] == [2, 3, 3]
    assert result["output"]["shape"] == [2, 3]
    assert result["output"]["channels"] == 1
    assert result["image_base64"]


@pytest.mark.parametrize(
    ("operation", "code", "expected_operation"),
    [
        ("brightness", "adjusted = cv2.convertScaleAbs(image, alpha=1.0, beta=35)", "brightness"),
        ("contrast", "adjusted = cv2.convertScaleAbs(image, alpha=1.6, beta=0)", "contrast"),
        ("flip", "flipped = cv2.flip(image, 1)", "flip"),
        ("gaussian_blur", "blurred = cv2.GaussianBlur(image, (5, 5), 0)", "gaussian_blur_5x5"),
        (
            "canny_edge",
            "gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)\nedges = cv2.Canny(gray, 80, 160)",
            "canny_80_160",
        ),
    ],
)
def test_workspace_operation_endpoint_executes_real_opencv_code(
    client: TestClient, operation: str, code: str, expected_operation: str
):
    import cv2
    import numpy as np

    image = np.zeros((12, 16, 3), dtype=np.uint8)
    image[2:10, 4:12] = (70, 120, 200)
    success, encoded = cv2.imencode(".png", image)
    assert success
    response = client.post(
        "/api/workspace/process",
        files={"file": ("workspace.png", encoded.tobytes(), "image/png")},
        data={"operation": operation, "code": code},
    )
    assert response.status_code == 200
    result = response.json()
    assert result["operation"] == expected_operation
    assert result["academic_source"] == "OpenCV workspace tool"
    assert result["code_executed"] == code
    assert result["image_base64"]


def test_workspace_operation_endpoint_rejects_unknown_tools_and_unsafe_code(client: TestClient):
    import cv2
    import numpy as np

    success, encoded = cv2.imencode(".png", np.zeros((2, 2, 3), dtype=np.uint8))
    assert success
    file = {"file": ("test.png", encoded.tobytes(), "image/png")}
    unknown = client.post(
        "/api/workspace/process",
        files=file,
        data={"operation": "not-a-tool", "code": "result = cv2.flip(image, 1)"},
    )
    unsafe = client.post(
        "/api/workspace/process",
        files=file,
        data={"operation": "brightness", "code": "import os"},
    )
    assert unknown.status_code == 422
    assert unsafe.status_code == 422


def test_session04_rejects_unknown_operation_and_invalid_image(client: TestClient):
    response = client.post(
        "/api/sessions/04/process",
        files={"file": ("test.png", b"not-an-image", "image/png")},
        data={"operation": "unknown"},
    )
    assert response.status_code == 422


def test_all_session04_operations_produce_expected_shapes(client: TestClient):
    import cv2
    import numpy as np

    source_image = np.full((20, 30, 3), 180, dtype=np.uint8)
    success, encoded = cv2.imencode(".png", source_image)
    assert success
    source = encoded.tobytes()
    expected_shapes = {
        "grayscale": [20, 30],
        "threshold_127": [20, 30],
        "resize_300": [300, 300, 3],
        "rotate_90_cw": [30, 20, 3],
        "threshold_100": [20, 30],
        "resize_150": [150, 150, 3],
        "rotate_180": [20, 30, 3],
    }
    for operation, shape in expected_shapes.items():
        response = client.post(
            "/api/sessions/04/process",
            files={"file": ("test.png", source, "image/png")},
            data={"operation": operation},
        )
        assert response.status_code == 200, (operation, response.text)
        assert response.json()["output"]["shape"] == shape


def test_session04_preserves_uploaded_grayscale_metadata(client: TestClient):
    import cv2
    import numpy as np

    gray = np.array([[10, 20], [30, 40]], dtype=np.uint8)
    success, encoded = cv2.imencode(".png", gray)
    assert success
    response = client.post(
        "/api/sessions/04/process",
        files={"file": ("gray.png", encoded.tobytes(), "image/png")},
        data={"operation": "grayscale"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["original"]["shape"] == [2, 2]
    assert payload["original"]["channels"] == 1
    assert payload["original"]["first_pixel_order"] == "grayscale"
    assert payload["processing_input"]["shape"] == [2, 2, 3]
    assert payload["input_adapter_note"]


def test_session04_preserves_uploaded_bgra_metadata(client: TestClient):
    import cv2
    import numpy as np

    bgra = np.zeros((2, 3, 4), dtype=np.uint8)
    bgra[0, 0] = [10, 20, 30, 40]
    success, encoded = cv2.imencode(".png", bgra)
    assert success
    response = client.post(
        "/api/sessions/04/process",
        files={"file": ("alpha.png", encoded.tobytes(), "image/png")},
        data={"operation": "grayscale"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["original"]["shape"] == [2, 3, 4]
    assert payload["original"]["channels"] == 4
    assert payload["original"]["first_pixel_bgra"] == [10, 20, 30, 40]
    assert payload["processing_input"]["shape"] == [2, 3, 3]
    assert payload["input_adapter_note"]


def test_builtin_sessions_are_seeded_as_read_only_catalogue_entries(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    import shutil

    source_root = Path(api.__file__).resolve().parents[1]
    for filename in ("sec4.py", "sec5.py", "sec6.py"):
        shutil.copy2(source_root / filename, tmp_path / filename)

    data_dir = tmp_path / "data"
    monkeypatch.setattr(api, "PROJECT_ROOT", tmp_path)
    monkeypatch.setattr(api, "DATA_DIR", data_dir)
    monkeypatch.setattr(api, "SOURCE_DIR", data_dir / "official_sources")
    monkeypatch.setattr(api, "DB_PATH", data_dir / "test.sqlite3")

    api.init_database()
    with api.get_db() as connection:
        rows = connection.execute(
            "SELECT id, status, is_visible FROM lessons ORDER BY session_number"
        ).fetchall()
    assert [row["id"] for row in rows] == ["session-04", "session-05", "session-06"]
    assert all(row["status"] == "published" and row["is_visible"] == 1 for row in rows)


def test_modified_builtin_source_is_not_auto_published(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    source_root = Path(api.__file__).resolve().parents[1]
    changed = (source_root / "sec4.py").read_text(encoding="utf-8") + "\n# unexpected edit\n"
    (tmp_path / "sec4.py").write_text(changed, encoding="utf-8")
    data_dir = tmp_path / "data"
    monkeypatch.setattr(api, "PROJECT_ROOT", tmp_path)
    monkeypatch.setattr(api, "DATA_DIR", data_dir)
    monkeypatch.setattr(api, "SOURCE_DIR", data_dir / "official_sources")
    monkeypatch.setattr(api, "DB_PATH", data_dir / "test.sqlite3")

    api.init_database()
    with api.get_db() as connection:
        row = connection.execute(
            "SELECT status, is_visible FROM lessons WHERE id = 'session-04'"
        ).fetchone()
    assert row["status"] == "hidden"
    assert row["is_visible"] == 0
    with TestClient(api.app) as test_client:
        assert test_client.get("/api/sessions/04/operations").status_code == 409


# Session 05 — source-backed histogram processing integration tests.
def _session05_test_image(height: int = 220, width: int = 240):
    import cv2
    import numpy as np

    image = np.zeros((height, width, 3), dtype=np.uint8)
    image[:, :, 0] = np.arange(width, dtype=np.uint8)[None, :]
    image[:, :, 1] = np.arange(height, dtype=np.uint8)[:, None]
    image[:, :, 2] = 127
    success, encoded = cv2.imencode(".png", image)
    assert success
    return encoded.tobytes()


def _run_session05(client: TestClient, source: bytes, operation: str):
    return client.post(
        "/api/sessions/05/process",
        files={"file": ("histogram-test.png", source, "image/png")},
        data={"operation": operation},
    )


def test_session05_operations_are_source_backed(client: TestClient):
    response = client.get("/api/sessions/05/operations")
    assert response.status_code == 200
    items = {item["id"]: item for item in response.json()["operations"]}
    assert set(items) == {
        "matplotlib_gray", "manual_gray", "opencv_gray", "opencv_color",
        "masked_square", "task_16_bins", "task_total_check", "task_top_half",
    }
    assert items["manual_gray"]["academic_source"] == "sec5.py:40-49"
    assert items["opencv_color"]["academic_source"] == "sec5.py:68-76"
    assert items["task_top_half"]["academic_source"] == "sec5.py:101-104"


def test_all_session05_operations_return_real_plot_pngs(client: TestClient):
    import base64
    import cv2
    import numpy as np

    source = _session05_test_image()
    expected_shapes = {
        "matplotlib_gray": [256],
        "manual_gray": [256],
        "opencv_gray": [256, 1],
        "opencv_color": [3, 256],
        "masked_square": [256, 1],
        "task_16_bins": [16, 1],
        "task_total_check": [256, 1],
        "task_top_half": [256, 1],
    }
    for operation, expected_shape in expected_shapes.items():
        response = _run_session05(client, source, operation)
        assert response.status_code == 200, (operation, response.text)
        payload = response.json()
        assert payload["session"] == 5
        assert payload["academic_source"].startswith("sec5.py:")
        assert payload["histogram"]["shape"] == expected_shape
        plot = base64.b64decode(payload["plot_base64"], validate=True)
        decoded = cv2.imdecode(np.frombuffer(plot, dtype=np.uint8), cv2.IMREAD_COLOR)
        assert decoded is not None and decoded.size > 0
        assert payload["plot_mime_type"] == "image/png"


def test_session05_manual_nested_loop_matches_opencv_histogram(client: TestClient):
    source = _session05_test_image(37, 53)
    manual = _run_session05(client, source, "manual_gray")
    opencv = _run_session05(client, source, "opencv_gray")
    assert manual.status_code == opencv.status_code == 200
    manual_values = manual.json()["histogram"]["series"][0]["values"]
    opencv_values = opencv.json()["histogram"]["series"][0]["values"]
    assert manual_values == [int(round(value)) for value in opencv_values]
    assert sum(manual_values) == 37 * 53


def test_session05_masked_square_matches_original_slice(client: TestClient):
    source = _session05_test_image(220, 240)
    response = _run_session05(client, source, "masked_square")
    assert response.status_code == 200
    summary = response.json()["summary"]
    values = response.json()["histogram"]["series"][0]["values"]
    assert summary["selected_pixels"] == 100 * 100
    assert summary["count_sum"] == 100 * 100
    assert sum(int(round(value)) for value in values) == 100 * 100


def test_session05_top_half_mask_uses_original_integer_slice(client: TestClient):
    source = _session05_test_image(7, 5)
    response = _run_session05(client, source, "task_top_half")
    assert response.status_code == 200
    summary = response.json()["summary"]
    assert summary["selected_pixels"] == (7 // 2) * 5
    assert summary["top_half_histogram_total"] == (7 // 2) * 5


def test_session05_16_bins_and_total_verification(client: TestClient):
    source = _session05_test_image(19, 23)
    sixteen = _run_session05(client, source, "task_16_bins")
    total = _run_session05(client, source, "task_total_check")
    assert sixteen.status_code == total.status_code == 200
    assert sixteen.json()["summary"]["histogram_shape"] == [16, 1]
    assert sixteen.json()["summary"]["count_sum"] == 19 * 23
    assert total.json()["summary"]["histogram_total"] == 19 * 23
    assert total.json()["summary"]["expected_total_pixels"] == 19 * 23
    assert total.json()["summary"]["matches_total_pixels"] is True


def test_session05_reports_source_metadata_for_grayscale_and_alpha(client: TestClient):
    import cv2
    import numpy as np

    gray = np.full((6, 8), 90, dtype=np.uint8)
    success, gray_encoded = cv2.imencode(".png", gray)
    assert success
    gray_response = _run_session05(client, gray_encoded.tobytes(), "opencv_gray")
    assert gray_response.status_code == 200
    assert gray_response.json()["original"]["shape"] == [6, 8]
    assert gray_response.json()["original"]["channels"] == 1
    assert gray_response.json()["processing_input"]["bgr_shape"] == [6, 8, 3]

    bgra = np.zeros((6, 8, 4), dtype=np.uint8)
    bgra[0, 0] = [10, 20, 30, 40]
    success, bgra_encoded = cv2.imencode(".png", bgra)
    assert success
    alpha_response = _run_session05(client, bgra_encoded.tobytes(), "opencv_color")
    assert alpha_response.status_code == 200
    assert alpha_response.json()["original"]["first_pixel_bgra"] == [10, 20, 30, 40]
    assert alpha_response.json()["input_adapter_note"]


def test_session05_rejects_invalid_image_and_unknown_operation(client: TestClient):
    invalid = _run_session05(client, b"not an image", "manual_gray")
    unknown = _run_session05(client, _session05_test_image(), "invented_histogram")
    assert invalid.status_code == 422
    assert unknown.status_code == 422


def test_session05_processing_is_disabled_when_protected_source_changes(client: TestClient, monkeypatch: pytest.MonkeyPatch):
    project_root = api.PROJECT_ROOT
    source_path = project_root / "sec5.py"
    original = source_path.read_bytes()
    try:
        source_path.write_bytes(original + b"\n# unauthorized change\n")
        response = client.get("/api/sessions/05/operations")
        assert response.status_code == 409
    finally:
        source_path.write_bytes(original)


def test_session05_adapter_results_match_original_source_script_totals(client: TestClient, tmp_path: Path):
    """Run the trusted supplied script in a throwaway working directory and compare counts."""
    import os
    import subprocess
    import sys
    import cv2
    import numpy as np

    image = np.zeros((17, 23, 3), dtype=np.uint8)
    image[:, :, 0] = np.arange(23, dtype=np.uint8)[None, :]
    image[:, :, 1] = np.arange(17, dtype=np.uint8)[:, None]
    image[:, :, 2] = 127
    image_path = tmp_path / "image_name.jpg"
    assert cv2.imwrite(str(image_path), image)

    env = os.environ.copy()
    env["MPLBACKEND"] = "Agg"
    source_path = Path(api.__file__).resolve().parents[1] / "sec5.py"
    completed = subprocess.run(
        [sys.executable, str(source_path)],
        cwd=tmp_path,
        env=env,
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert completed.returncode == 0, completed.stderr
    assert "Task 2 - hist.sum() vs H*W: 391.0 391" in completed.stdout
    assert "Task 3 - Top half pixels: 184.0" in completed.stdout

    with image_path.open("rb") as handle:
        adapter = client.post(
            "/api/sessions/05/process",
            files={"file": ("image_name.jpg", handle.read(), "image/jpeg")},
            data={"operation": "task_total_check"},
        )
    assert adapter.status_code == 200
    assert adapter.json()["summary"]["histogram_total"] == 391
    assert adapter.json()["summary"]["expected_total_pixels"] == 391



def _session06_test_image():
    import cv2
    import numpy as np

    image = np.zeros((12, 18, 3), dtype=np.uint8)
    image[:, :6] = [0, 0, 255]       # BGR red
    image[:, 6:12] = [0, 255, 0]     # BGR green
    image[:, 12:] = [255, 0, 0]     # BGR blue
    image[0, 0] = [0, 0, 0]
    success, encoded = cv2.imencode(".png", image)
    assert success
    return image, encoded.tobytes()


def _run_session06(client: TestClient, source: bytes, operation: str):
    return client.post(
        "/api/sessions/06/process",
        files={"file": ("color-test.png", source, "image/png")},
        data={"operation": operation},
    )


@pytest.mark.parametrize(
    ("endpoint", "expected_count"),
    [
        ("/api/sessions/04/operations", 7),
        ("/api/sessions/05/operations", 8),
        ("/api/sessions/06/operations", 4),
    ],
)
def test_all_session_operation_lists_have_bilingual_labels_and_exact_source(endpoint: str, expected_count: int, client: TestClient):
    response = client.get(endpoint)
    assert response.status_code == 200
    operations = response.json()["operations"]
    assert len(operations) == expected_count
    assert all(item.get("label_ar") for item in operations)
    assert all(item.get("source_code") and item.get("source_start_line") for item in operations)
    assert all(item.get("explanation_steps_en") and item.get("explanation_steps_ar") for item in operations)
    session_number = int(endpoint.split("/")[3])
    source_lines = (api.PROJECT_ROOT / f"sec{session_number}.py").read_text(encoding="utf-8").splitlines()
    for item in operations:
        start, end = api.SOURCE_SPANS[session_number][item["id"]]
        assert item["source_code"] == "\n".join(source_lines[start - 1:end])
        assert item["source_start_line"] == start
        assert item["source_end_line"] == end


def test_session06_operations_include_exact_instructor_code(client: TestClient):
    response = client.get("/api/sessions/06/operations")
    assert response.status_code == 200
    items = {item["id"]: item for item in response.json()["operations"]}
    assert set(items) == {"cmy_conversion", "cmyk_conversion", "rgb_reconstruction", "pixel_rgb_to_cmyk"}
    assert "C = 1.0 - R" in items["cmy_conversion"]["source_code"]
    assert "eps = 1e-10" in items["cmyk_conversion"]["source_code"]
    assert "rgb_to_cmyk(r, g, b)" in items["pixel_rgb_to_cmyk"]["source_code"]
    assert items["pixel_rgb_to_cmyk"]["source_start_line"] == 135


def test_session06_cmy_conversion_matches_original_formula(client: TestClient):
    import base64
    import cv2
    import numpy as np
    from PIL import Image
    from io import BytesIO

    source_image, source = _session06_test_image()
    response = _run_session06(client, source, "cmy_conversion")
    assert response.status_code == 200, response.text
    payload = response.json()
    result = np.asarray(Image.open(BytesIO(base64.b64decode(payload["image_base64"]))))
    bgr_normalized = source_image / 255.0
    B, G, R = cv2.split(bgr_normalized)
    C = 1.0 - R
    M = 1.0 - G
    Y = 1.0 - B
    cmy_image = cv2.merge([C, M, Y])
    expected = np.round(cmy_image * 255.0).astype(np.uint8)
    assert np.array_equal(result, expected)
    assert payload["output"]["shape"] == [12, 18, 3]


def test_session06_cmyk_plot_and_rgb_reconstruction(client: TestClient):
    import base64
    import cv2
    import numpy as np
    from PIL import Image
    from io import BytesIO

    source_image, source = _session06_test_image()
    cmyk = _run_session06(client, source, "cmyk_conversion")
    reconstructed = _run_session06(client, source, "rgb_reconstruction")
    assert cmyk.status_code == reconstructed.status_code == 200
    cmyk_payload = cmyk.json()
    assert cmyk_payload["result_type"] == "plot"
    plot_bytes = base64.b64decode(cmyk_payload["plot_base64"], validate=True)
    assert cv2.imdecode(np.frombuffer(plot_bytes, np.uint8), cv2.IMREAD_COLOR) is not None

    actual = np.asarray(Image.open(BytesIO(base64.b64decode(reconstructed.json()["image_base64"]))))
    rgb = cv2.cvtColor(source_image, cv2.COLOR_BGR2RGB)
    rgb_normalized = rgb / 255.0
    r, g, b = cv2.split(rgb_normalized)
    k = 1.0 - np.maximum(np.maximum(r, g), b)
    eps = 1e-10
    c = (1.0 - r - k) / (1.0 - k + eps)
    m = (1.0 - g - k) / (1.0 - k + eps)
    y = (1.0 - b - k) / (1.0 - k + eps)
    cmyk_image = cv2.merge([c, m, y, k])
    expected = np.round(255.0 * (1.0 - cmyk_image[..., :3]) * (1.0 - cmyk_image[..., 3:])).astype(np.uint8)
    assert np.array_equal(actual, expected)


def test_session06_single_pixel_uses_original_source_function(client: TestClient):
    source_image, source = _session06_test_image()
    response = _run_session06(client, source, "pixel_rgb_to_cmyk")
    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["pixel_rgb"] == [0, 0, 0]
    # The protected instructor function returns zero CMY and K=1 for pure black.
    assert payload["cmyk_values"] == [0.0, 0.0, 0.0, 1.0]
    assert payload["academic_source"] == "sec6.py:135-150"


def test_session06_rejects_invalid_or_unknown_operation(client: TestClient):
    invalid = _run_session06(client, b"not-an-image", "cmy_conversion")
    unknown = _run_session06(client, _session06_test_image()[1], "invented")
    assert invalid.status_code == 422
    assert unknown.status_code == 422


def test_session06_processing_is_disabled_when_protected_source_changes(client: TestClient):
    source_path = api.PROJECT_ROOT / "sec6.py"
    original = source_path.read_bytes()
    try:
        source_path.write_bytes(original + b"\n# unauthorized change\n")
        response = client.get("/api/sessions/06/operations")
        assert response.status_code == 409
    finally:
        source_path.write_bytes(original)


