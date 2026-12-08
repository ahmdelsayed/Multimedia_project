from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def read(relative: str) -> str:
    return (PROJECT_ROOT / relative).read_text(encoding="utf-8")


def test_lesson_frontend_uses_zero_padded_session_api_routes():
    source = read("frontend/assets/js/lessons.js")
    assert 'String(Number(sessionNumber)).padStart(2, "0")' in source
    assert 'fetch(`/api/sessions/${apiSession}/operations`' in source
    assert 'const processUrl = `/api/sessions/${apiSession}/process`;' in source
    assert 'fetch(processUrl, { method: "POST", body: form })' in source
    assert "/api/workspace/process" not in source


def test_lesson_workspace_keeps_files_and_result_outside_replaced_dom():
    source = read("frontend/assets/js/lessons.js")
    assert "const lessonWorkspaceStates = new Map();" in source
    assert "selected: [], selectedImageId: null" in source
    assert "lastPayload: null, lastImageId: null, lastOperationId: null" in source
    assert "state.lastPayload = payload;" in source


def test_lesson_ui_renders_real_source_excerpt_and_run_control():
    source = read("frontend/assets/js/lessons.js")
    assert 'id="lesson-source-code"' in source
    assert 'operation.source_code' in source
    assert 'class="operation-source-details"' in source
    assert "codeElement.textContent = source" in source
    assert 'id="lesson-editable-code" class="code-textarea" spellcheck="false" readonly' in source
    assert "editableCode.readOnly = true;" in source
    assert 'id="lesson-run"' in source
    assert "new FormData()" in source


def test_lesson_page_has_no_experiment_editor_or_parameter_playground():
    lessons = read("frontend/assets/js/lessons.js")
    localization = read("frontend/assets/js/localization.js")
    styles = read("frontend/assets/css/components.css")
    for removed in (
        "btn-experiment-code",
        "btn-reset-code",
        "editor-modified-pill",
        "operation-params-container",
        "params-controls-body",
        "generateCode",
        "renderParamControls",
        "modifiedOperationCode",
        "workspaceToolBadge",
        "workspaceTools",
        'form.append("code"',
    ):
        assert removed not in lessons
        assert removed not in localization
        assert removed not in styles


def test_operations_render_bilingual_explanation_steps():
    lessons = read("frontend/assets/js/lessons.js")
    assert 'id="lesson-explanation-steps"' in lessons
    assert "operation.explanation_steps_en" in lessons
    assert "operation.explanation_steps_ar" in lessons
    for session in ("04", "05", "06"):
        adapter = read(f"backend/services/session{session}_adapter.py")
        assert '"explanation_steps_en"' in adapter
        assert '"explanation_steps_ar"' in adapter


def test_operation_picker_shows_only_course_operations_as_accessible_cards():
    source = read("frontend/assets/js/lessons.js")
    assert 'id="lesson-operation-cards"' in source
    assert 'class="operation-card${selected ? " is-selected" : ""}"' in source
    assert 'aria-pressed="${selected}"' in source
    assert '<select id="lesson-operation"' not in source
    assert "state.operations = [...payload.operations];" in source
    for removed_tool in ("brightness", "contrast", "gaussian_blur", "canny_edge", "cv2.convertScaleAbs", "cv2.GaussianBlur", "cv2.Canny", "cv2.flip"):
        assert removed_tool not in source


def test_lesson_library_shows_four_cards_on_desktop_and_adapts_to_smaller_screens():
    lessons = read("frontend/assets/js/lessons.js")
    components = read("frontend/assets/css/components.css")
    responsive = read("frontend/assets/css/responsive.css")
    assert 'class="lesson-grid lesson-library-grid"' in lessons
    assert ".lesson-grid.lesson-library-grid { grid-template-columns: repeat(4," in components
    assert ".lesson-grid.lesson-library-grid { grid-template-columns: repeat(2," in responsive
    assert ".lesson-grid.lesson-library-grid { grid-template-columns: 1fr;" in responsive


def test_initial_page_render_does_not_steal_focus_from_the_browser():
    main = read("frontend/assets/js/main.js")
    styles = read("frontend/assets/css/global.css")
    assert "appView.focus(" not in main
    assert "#app-view:focus-visible { outline: none; }" in styles


def test_workspace_lesson_navigation_has_an_accessible_expandable_submenu():
    index = read("frontend/index.html")
    main = read("frontend/assets/js/main.js")
    localization = read("frontend/assets/js/localization.js")
    assert 'id="lesson-nav-toggle"' in index
    assert 'aria-expanded="false"' in index
    assert 'id="lesson-subnav" hidden' in index
    for session in ("04", "05", "06"):
        assert f'href="#/lesson/session-{session}"' in index
    assert "setLessonMenuExpanded(!expanded)" in main
    assert "navSession04" in localization and "navSession06" in localization


def test_removed_project_pages_have_no_navigation_or_rendering_code():
    index = read("frontend/index.html")
    main = read("frontend/assets/js/main.js")
    localization = read("frontend/assets/js/localization.js")
    for removed_name in ("updates", "about", "team", "admin"):
        assert f"#/{removed_name}" not in index
        assert f'case "{removed_name}"' not in main
    for removed_key in ("navUpdates", "navAbout", "navTeam", "navAdmin"):
        assert removed_key not in localization
    assert 'stepExperiment: "Review the result"' in localization
    assert 'stepExperiment: "راجع النتيجة"' in localization


def test_compare_workspace_is_connected_to_independent_session_processing():
    compare = read("frontend/assets/js/compare.js")
    main = read("frontend/assets/js/main.js")
    lessons = read("frontend/assets/js/lessons.js")
    localization = read("frontend/assets/js/localization.js")
    assert "const MAX_PANELS = 4" in compare
    assert "const MAX_IMAGES = 5" in compare
    assert 'fetch(`/api/sessions/${session}/operations`' in compare
    assert 'fetch(`/api/sessions/${session}/process`' in compare
    assert "data-panel-session" in compare and "data-panel-image" in compare
    assert "data-run-panel" in compare and "dragstart" in compare
    assert "bindCompareWorkspace(compareWorkspace, notify)" in main
    assert 'id="lesson-compare-workspace"' in lessons
    assert 'data-panel-operation="${panel.id}"' in compare
    assert '<select class="select-field" id="compare-operation-' not in compare
    assert "compareNeedImageAndOperation" in localization
    assert "compareRun" in localization


def test_compare_is_embedded_in_lesson_workflow_not_a_standalone_page():
    index = read("frontend/index.html")
    main = read("frontend/assets/js/main.js")
    assert '#/compare' not in index
    assert "renderComparePage" not in main
    assert 'window.location.hash = "#/lessons"' in main


def test_frontend_boot_diagnostic_and_same_origin_api_helper():
    index = read("frontend/index.html")
    api = read("frontend/assets/js/api.js")
    assert 'id="app-boot-status"' in index
    assert 'addEventListener("unhandledrejection"' in index
    assert 'window.MULTIMEDIA_API_BASE || ""' in api
    assert '"http://127.0.0.1:8000"' not in api


def test_topbar_displays_backend_version_to_distinguish_old_local_servers():
    main = read("frontend/assets/js/main.js")
    assert "backendVersion = backendConnected ? String(data.version || \"\") : \"\"" in main
    assert "${t(\"apiConnected\")} · v${backendVersion || \"?\"}" in main
    localization = read("frontend/assets/js/localization.js")
    assert "comparePreviewNote" not in localization
