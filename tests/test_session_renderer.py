"""
tests/test_session_renderer.py

Tests for the Phase 7 Generic Session Renderer implementation.

Verifies:
  1. session_renderer.js exists and exports the expected symbols.
  2. The renderer handles all three result types (image, plot, values).
  3. The compare workspace is no longer locked to Sessions 04/05/06.
  4. The lesson workspace now accepts any session number.
  5. Existing Sessions 04/05/06 dispatch logic is preserved.
  6. Backend API response shapes are compatible with the generic renderer contract.
  7. Arabic/English rendering paths are both present.
"""

from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def read(relative: str) -> str:
    return (PROJECT_ROOT / relative).read_text(encoding="utf-8")


# ---------------------------------------------------------------------------
# 1. session_renderer.js — existence and exports
# ---------------------------------------------------------------------------

def test_session_renderer_module_exists():
    path = PROJECT_ROOT / "frontend" / "assets" / "js" / "session_renderer.js"
    assert path.exists(), "session_renderer.js must exist"
    assert path.stat().st_size > 0, "session_renderer.js must not be empty"


def test_session_renderer_exports_render_function():
    source = read("frontend/assets/js/session_renderer.js")
    assert "export function renderGenericSessionOutput" in source, (
        "session_renderer.js must export renderGenericSessionOutput"
    )


def test_session_renderer_exports_can_render_function():
    source = read("frontend/assets/js/session_renderer.js")
    assert "export function canRenderGeneric" in source, (
        "session_renderer.js must export canRenderGeneric"
    )


# ---------------------------------------------------------------------------
# 2. Generic renderer handles all three result types
# ---------------------------------------------------------------------------

def test_session_renderer_handles_image_result_type():
    source = read("frontend/assets/js/session_renderer.js")
    assert 'resultType === "image"' in source or '"image"' in source
    assert "image_base64" in source
    assert "mime_type" in source


def test_session_renderer_handles_plot_result_type():
    source = read("frontend/assets/js/session_renderer.js")
    assert 'resultType === "plot"' in source or '"plot"' in source
    assert "plot_base64" in source
    assert "plot_mime_type" in source


def test_session_renderer_handles_values_result_type():
    source = read("frontend/assets/js/session_renderer.js")
    assert 'resultType === "values"' in source or '"values"' in source
    assert "cmyk_values" in source


def test_session_renderer_infers_result_type_without_explicit_field():
    """Renderer must fall back gracefully when result_type is absent."""
    source = read("frontend/assets/js/session_renderer.js")
    # Should check for plot_base64/image_base64 as fallback
    assert "plot_base64 ?" in source or "plot_base64)" in source or "plot_base64 " in source
    assert "image_base64 ?" in source or "image_base64)" in source or "image_base64 " in source


def test_session_renderer_handles_original_image_display():
    source = read("frontend/assets/js/session_renderer.js")
    assert "item.url" in source
    assert "originalFigure" in source or "original" in source.lower()


def test_session_renderer_renders_summary_metadata():
    source = read("frontend/assets/js/session_renderer.js")
    assert "renderSummaryTable" in source or "summary" in source
    assert "processing-metadata" in source


def test_session_renderer_handles_adapter_note():
    source = read("frontend/assets/js/session_renderer.js")
    assert "input_adapter_note" in source
    assert "notice-inline" in source


# ---------------------------------------------------------------------------
# 3. Arabic / English support
# ---------------------------------------------------------------------------

def test_session_renderer_supports_arabic_language():
    source = read("frontend/assets/js/session_renderer.js")
    assert 'lang === "ar"' in source
    # Arabic captions for original and processed images
    assert "الصورة الأصلية" in source
    assert "الناتج المعالج" in source or "المخطط البياني" in source


def test_session_renderer_supports_english_language():
    source = read("frontend/assets/js/session_renderer.js")
    assert "Original image" in source
    assert "Processed output" in source or "Generated plot" in source


def test_session_renderer_formats_numbers_locale_aware():
    source = read("frontend/assets/js/session_renderer.js")
    assert "toLocaleString" in source
    assert 'ar-EG' in source


# ---------------------------------------------------------------------------
# 4. lessons.js — generic renderer imported and used
# ---------------------------------------------------------------------------

def test_lessons_imports_generic_renderer():
    source = read("frontend/assets/js/lessons.js")
    assert 'from "./session_renderer.js"' in source
    assert "renderGenericSessionOutput" in source


def test_lessons_can_render_generic_also_imported():
    source = read("frontend/assets/js/lessons.js")
    assert "canRenderGeneric" in source


def test_lessons_renderOutput_calls_generic_for_unknown_sessions():
    source = read("frontend/assets/js/lessons.js")
    # Must have a fallback else branch calling generic renderer
    assert "renderGenericSessionOutput" in source
    # Existing session-specific renderers must still be there
    assert "renderSession04Output" in source
    assert "renderSession05Output" in source
    assert "renderSession06Output" in source


def test_lessons_session04_dispatch_preserved():
    source = read("frontend/assets/js/lessons.js")
    assert 'sessionNumber === "04"' in source
    assert "renderSession04Output" in source


def test_lessons_session05_dispatch_preserved():
    source = read("frontend/assets/js/lessons.js")
    assert 'sessionNumber === "05"' in source
    assert "renderSession05Output" in source


def test_lessons_session06_dispatch_preserved():
    source = read("frontend/assets/js/lessons.js")
    assert 'sessionNumber === "06"' in source
    assert "renderSession06Output" in source


def test_lessons_workspace_accepts_any_session_number():
    source = read("frontend/assets/js/lessons.js")
    # canProcess must no longer be locked to a hardcoded list of ["04","05","06"]
    # It should be a truthy check on sessionNumber itself
    assert 'const canProcess = ["04", "05", "06"].includes(sessionNumber)' not in source, (
        "canProcess must not be locked to the hardcoded [04,05,06] list after Phase 7"
    )
    assert "const canProcess = !!sessionNumber" in source


def test_lessons_has_processing_includes_all_source_sessions():
    source = read("frontend/assets/js/lessons.js")
    # hasProcessing must not be gated exclusively on the hardcoded 3 sessions
    assert 'const hasProcessing = ["04", "05", "06"].includes(sessionNumber)' not in source, (
        "hasProcessing must not be locked to the hardcoded [04,05,06] list after Phase 7"
    )
    assert "lesson.sourcePresent" in source


def test_lessons_processing_intro_has_generic_fallback():
    source = read("frontend/assets/js/lessons.js")
    # There must be a 4th / else branch for sessions beyond 06
    assert "sessionNumber === \"04\"" in source
    assert "sessionNumber === \"05\"" in source
    assert "sessionNumber === \"06\"" in source
    # A generic fallback string must exist (English and Arabic)
    assert "Run operation to see the result" in source
    assert "تنفيذ العملية لعرض النتيجة" in source


# ---------------------------------------------------------------------------
# 5. compare.js — generic renderer imported and used, panel filter updated
# ---------------------------------------------------------------------------

def test_compare_imports_generic_renderer():
    source = read("frontend/assets/js/compare.js")
    assert 'from "./session_renderer.js"' in source
    assert "renderGenericSessionOutput" in source


def test_compare_panel_output_uses_generic_renderer():
    source = read("frontend/assets/js/compare.js")
    # renderPanelOutput must delegate to renderGenericSessionOutput
    assert "renderGenericSessionOutput(translatedPayload" in source


def test_compare_supported_lessons_no_longer_hardcoded():
    source = read("frontend/assets/js/compare.js")
    # Must NOT contain the old hardcoded filter
    assert '["04", "05", "06"].includes(' not in source, (
        "compare.js supportedLessons() must not use a hardcoded session list after Phase 7"
    )
    # Must use the open filter instead
    assert "lesson.sourcePresent" in source
    assert "lesson.reserved" in source


def test_compare_still_has_panel_limits():
    source = read("frontend/assets/js/compare.js")
    assert "const MAX_PANELS = 4" in source
    assert "const MAX_IMAGES = 5" in source


def test_compare_still_uses_session_api_routes():
    source = read("frontend/assets/js/compare.js")
    assert 'fetch(`/api/sessions/${session}/operations`' in source
    assert 'fetch(`/api/sessions/${session}/process`' in source


# ---------------------------------------------------------------------------
# 6. Backend API response shapes are compatible
# ---------------------------------------------------------------------------

def test_backend_session04_response_has_image_base64():
    """Session 04 adapter must return image_base64 — generic renderer reads it."""
    source = read("backend/services/session04_adapter.py")
    assert "image_base64" in source


def test_backend_session05_response_has_plot_base64():
    """Session 05 adapter must return plot_base64 — generic renderer reads it."""
    source = read("backend/services/session05_adapter.py")
    assert "plot_base64" in source


def test_backend_session06_response_has_result_type():
    """Session 06 adapter must set result_type — generic renderer uses it."""
    source = read("backend/services/session06_adapter.py")
    assert '"result_type"' in source or "'result_type'" in source
    assert '"image"' in source
    assert '"plot"' in source
    assert '"values"' in source


def test_backend_session06_response_has_cmyk_values():
    """Session 06 pixel-to-CMYK path must return cmyk_values array."""
    source = read("backend/services/session06_adapter.py")
    assert "cmyk_values" in source


def test_backend_sessions_return_operation_label():
    """All adapters must include operation_label for the generic renderer header."""
    for path in ["backend/services/session04_adapter.py",
                 "backend/services/session05_adapter.py",
                 "backend/services/session06_adapter.py"]:
        source = read(path)
        assert "operation_label" in source, f"{path} must include operation_label"


def test_backend_sessions_return_academic_source():
    """All adapters must include academic_source for attribution display."""
    for path in ["backend/services/session04_adapter.py",
                 "backend/services/session05_adapter.py",
                 "backend/services/session06_adapter.py"]:
        source = read(path)
        assert "academic_source" in source, f"{path} must include academic_source"


def test_backend_sessions_return_summary_or_output_metadata():
    """All adapters must include a summary or output dict for the metadata table."""
    for path in ["backend/services/session04_adapter.py",
                 "backend/services/session05_adapter.py",
                 "backend/services/session06_adapter.py"]:
        source = read(path)
        assert any(k in source for k in ['"summary"', "'summary'", '"output"', "'output'"]), (
            f"{path} must include a summary or output metadata dict"
        )


# ---------------------------------------------------------------------------
# 7. No regressions — existing test anchors still hold
# ---------------------------------------------------------------------------

def test_lesson_frontend_still_uses_zero_padded_session_api_routes():
    """Regression: same-origin zero-padded session routes must be preserved."""
    source = read("frontend/assets/js/lessons.js")
    assert 'String(Number(sessionNumber)).padStart(2, "0")' in source
    assert 'fetch(`/api/sessions/${apiSession}/operations`' in source
    assert 'const processUrl = `/api/sessions/${apiSession}/process`;' in source
    assert 'fetch(processUrl, { method: "POST", body: form })' in source


def test_lesson_workspace_state_map_still_present():
    """Regression: in-memory state map must be preserved."""
    source = read("frontend/assets/js/lessons.js")
    assert "const lessonWorkspaceStates = new Map();" in source
    assert "lastPayload: null, lastImageId: null, lastOperationId: null" in source


def test_session04_specialist_renderer_still_in_lessons():
    """Regression: Session 04 specialist renderer function must still exist."""
    source = read("frontend/assets/js/lessons.js")
    assert "function renderSession04Output(" in source


def test_session05_specialist_renderer_still_in_lessons():
    """Regression: Session 05 specialist renderer function must still exist."""
    source = read("frontend/assets/js/lessons.js")
    assert "function renderSession05Output(" in source


def test_session06_specialist_renderer_still_in_lessons():
    """Regression: Session 06 specialist renderer function must still exist."""
    source = read("frontend/assets/js/lessons.js")
    assert "function renderSession06Output(" in source


def test_compare_drag_reorder_still_present():
    """Regression: drag-and-drop panel reorder must still be there."""
    source = read("frontend/assets/js/compare.js")
    assert "dragstart" in source
    assert "draggingPanelId" in source


