# Academic source-code integrity record

## Baseline

All five files live in `sources/` at the repository root. The folder was added on 2026-12-12 to keep the root tidy; the move changed no bytes, and every hash below still matches.

The SHA-256 values below were calculated from the original `MM_Project.zip` supplied in this conversation. The current project copies match byte-for-byte. These hashes establish that the files have not changed relative to the supplied baseline; any future replacement still requires confirmation and review.

| File | SHA-256 | Current comparison |
|---|---|---|
| `app.py` | `018e2ae34a55c136e75a41458fa81f6326fcbd0e19382834f1c337ca00c44892` | MATCH |
| `sec4.py` | `c957a4dee56f9cecd5f29a42a1d4579cd1138dc3fbec8008920fb1c4e66c73a7` | MATCH |
| `sec5.py` | `9e25fd6506109f4220dca6f0e304380832d3a74b0e4f82711828445eaa8c0b84` | MATCH |
| `sec6.py` | `d13ca6babdeee0f254350caad758ce1d8aa5aa07ca1b5c18ac563a7dbd966a13` | MATCH |
| `sec7.py` | `67fa4a402b55ccf55f32b4ec15044cb187256c9bd4ef066e47991efbe043b376` | MATCH |

`sec7.py` was not part of `MM_Project.zip`. It was downloaded from the course site for Session 07 (`https://constella.web.app/multimedia/session07_image_quantization.py`, 4,591 bytes) and stored unchanged; its hash above matches the file the course page serves.

## Source structure and integration

- `sec4.py`: no function or class definitions. Session 04 adapters reproduce the exact cited statements and parameters.
- `sec5.py`: no function or class definitions. Session 05 adapters preserve the explicit manual nested-loop histogram and mirror the cited OpenCV/Matplotlib calls.
- `sec7.py`: no function or class definitions. Session 07 adapters reproduce the `np.linspace` / `np.digitize` / `np.vectorize` quantization pipeline exactly, including the two student tasks on the fixed `[0, 50, 100, 150, 200, 255]` array.
- `sec6.py`: one function, `rgb_to_cmyk(r, g, b)`, at lines 135–150; all image-level CMY/CMYK processing is at module scope. The adapter mirrors those formulas and calls the original function definition for the single-pixel exercise.

The original files are not edited. Their module-level code is not imported or executed by the lesson adapters because it performs file I/O and plotting. The only extracted executable academic source is the hash-verified `rgb_to_cmyk` function body; it is compiled as the exact function node, with no other statements from `sec6.py` executed.

The lesson API returns each operation's exact, line-numbered source excerpt from these files. The lesson code editor displays that excerpt by default; Session 04 experiment copies are generated separately when the student changes a parameter or requests an editable copy, while the original excerpt remains available beside it. Sessions 05 and 06 keep their source excerpts read-only.

Run executes the corresponding hash-verified OpenCV/Matplotlib adapter rather than the entire module, avoiding unrelated top-level file and plotting side effects. These adapters retain the source operations and fixed parameters; the Session 04 experiment path uses the constrained code executor. Bilingual operation summaries and ordered explanation steps accompany the excerpts, but exhaustive line-by-line annotation is still future work.

## Protection rules

1. Treat `sec4.py`, `sec5.py`, `sec6.py`, `sec7.py` and `app.py` in `sources/` as read-only references.
2. Keep all application adaptations in `backend/services/` and other application-owned files.
3. Do not invent callable functions or present adapter code as official source.
4. Recalculate the hashes after every significant change; stop integration if any differs.
5. `.gitattributes` marks protected files as binary (`-text`) so Git does not rewrite line endings on Windows.
6. Built-in Session 04/05/06 operation and process endpoints check the fixed hash. Changed or missing source results in HTTP 409.
7. Admin-uploaded sources are kept as drafts, inspected with AST only, and never executed during source analysis.

The machine-readable list of hash values also appears in `PROTECTED_SOURCE_HASHES.md`.
