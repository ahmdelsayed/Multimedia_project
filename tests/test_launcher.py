from __future__ import annotations

import os
import socket
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import start_local  # noqa: E402  (the launcher now lives in scripts/)


def test_load_dotenv_reads_values_without_overriding_environment(tmp_path, monkeypatch):
    env_file = tmp_path / ".env"
    env_file.write_text('MM_PORT=8123\nMM_HOST="127.0.0.1"\n# comment\nMM_LOG_LEVEL=debug\n', encoding="utf-8")
    monkeypatch.setenv("MM_HOST", "localhost")
    monkeypatch.delenv("MM_PORT", raising=False)
    monkeypatch.delenv("MM_LOG_LEVEL", raising=False)

    start_local.load_dotenv(env_file)

    assert os.environ["MM_HOST"] == "localhost"
    assert os.environ["MM_PORT"] == "8123"
    assert os.environ["MM_LOG_LEVEL"] == "debug"


def test_choose_port_skips_busy_default_port(monkeypatch):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as busy:
        busy.bind(("127.0.0.1", 0))
        busy.listen(1)
        occupied = busy.getsockname()[1]
        monkeypatch.delenv("MM_PORT", raising=False)
        chosen = start_local.choose_port("127.0.0.1", preferred=occupied, scan_count=4)
        assert chosen != occupied
        assert occupied < chosen <= occupied + 3


def test_explicit_busy_port_fails_with_clear_error(monkeypatch):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as busy:
        busy.bind(("127.0.0.1", 0))
        busy.listen(1)
        monkeypatch.setenv("MM_PORT", str(busy.getsockname()[1]))
        with pytest.raises(RuntimeError, match="already in use"):
            start_local.choose_port("127.0.0.1")


def test_api_helper_and_lesson_workspace_use_same_origin_and_real_session_routes():
    root = start_local.PROJECT_ROOT
    api_js = (root / "frontend/assets/js/api.js").read_text(encoding="utf-8")
    lessons_js = (root / "frontend/assets/js/lessons.js").read_text(encoding="utf-8")
    assert 'window.MULTIMEDIA_API_BASE || ""' in api_js
    assert "fetch(`/api/sessions/${apiSession}/operations`" in lessons_js
    assert "fetch(processUrl, { method: \"POST\", body: form })" in lessons_js
