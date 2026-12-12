from __future__ import annotations

import hashlib
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = PROJECT_ROOT / "sources"
EXPECTED_HASHES = {
    "app.py": "018e2ae34a55c136e75a41458fa81f6326fcbd0e19382834f1c337ca00c44892",
    "sec4.py": "c957a4dee56f9cecd5f29a42a1d4579cd1138dc3fbec8008920fb1c4e66c73a7",
    "sec5.py": "9e25fd6506109f4220dca6f0e304380832d3a74b0e4f82711828445eaa8c0b84",
    "sec6.py": "d13ca6babdeee0f254350caad758ce1d8aa5aa07ca1b5c18ac563a7dbd966a13",
    "sec7.py": "67fa4a402b55ccf55f32b4ec15044cb187256c9bd4ef066e47991efbe043b376",
}


def test_protected_source_files_match_supplied_bundle_baseline():
    for filename, expected in EXPECTED_HASHES.items():
        path = SOURCE_DIR / filename
        assert path.is_file(), f"Protected file is missing: {filename}"
        actual = hashlib.sha256(path.read_bytes()).hexdigest()
        assert actual == expected, f"Protected source changed: {filename}"


def test_session_source_function_inventory_matches_inspected_sources():
    import ast

    expected = {"sec4.py": [], "sec5.py": [], "sec6.py": ["rgb_to_cmyk"], "sec7.py": []}
    for filename, expected_functions in expected.items():
        tree = ast.parse((SOURCE_DIR / filename).read_text(encoding="utf-8"))
        actual = [node.name for node in tree.body if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))]
        assert actual == expected_functions
