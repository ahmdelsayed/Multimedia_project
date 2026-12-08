# Multimedia Lab — source-to-API integration map (v0.6.0)

This map is based on the three protected Python source files in the supplied project bundle. The backend checks the fixed SHA-256 baseline before exposing the operation list or processing an image.

**Academic source structure:** `sec4.py` and `sec5.py` contain module-level statements rather than callable operations. `sec6.py` contains module-level CMY/CMYK processing statements and one function, `rgb_to_cmyk(r, g, b)`, at lines 135–150. The adapters do not import the side-effectful instructor modules. They reproduce the exact referenced expressions in separate application-owned modules; Session 06 extracts and calls the original single-pixel function definition after verifying the source hash.

## Session 04 — L1 — Digital Images

| Learning label | Operation ID | Instructor source expression | Source | Adapter | API | Input / output | Verification |
|---|---|---|---|---|---|---|---|
| L1 | `grayscale` | `cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)` | `sec4.py:28-29` | `backend/services/session04_adapter.py` | `GET /api/sessions/04/operations`; `POST /api/sessions/04/process` | Image → grayscale PNG and metadata | API + browser harness |
| L1 | `threshold_127` | `cv2.threshold(gray, 127, 255, cv2.THRESH_BINARY)` | `sec4.py:28-31` | same | same | Image → binary PNG | API + browser harness |
| L1 | `resize_300` | `cv2.resize(img, (300, 300))` | `sec4.py:36-37` | same | same | Image → 300×300 PNG | API + browser harness |
| L1 | `rotate_90_cw` | `cv2.rotate(img, cv2.ROTATE_90_CLOCKWISE)` | `sec4.py:39-40` | same | same | Image → rotated PNG | API + browser harness |
| L1 | `threshold_100` | `cv2.threshold(gray, 100, 255, cv2.THRESH_BINARY)` | `sec4.py:69-70` | same | same | Image → binary PNG | API + browser harness |
| L1 | `resize_150` | `cv2.resize(img, (150, 150))` | `sec4.py:72-73` | same | same | Image → 150×150 PNG | API + browser harness |
| L1 | `rotate_180` | `cv2.rotate(img, cv2.ROTATE_180)` | `sec4.py:75-76` | same | same | Image → rotated PNG | API + browser harness |

## Session 05 — L2 — Image Histogram

| Learning label | Operation ID | Instructor source expression | Source | Adapter | API | Output | Verification |
|---|---|---|---|---|---|---|---|
| L2 | `matplotlib_gray` | `plt.hist(gray.ravel(), bins=256, range=(0, 256))` | `sec5.py:31-35` | `backend/services/session05_adapter.py` | `GET /api/sessions/05/operations`; `POST /api/sessions/05/process` | Histogram PNG and bin counts | API + browser harness |
| L2 | `manual_gray` | 256-bucket array and nested row/pixel loops | `sec5.py:40-49` | same | same | Manual 256-bin histogram and exact counts | API + original-source cross-check + browser harness |
| L2 | `opencv_gray` | `cv2.calcHist([gray], [0], None, [256], [0, 256])` | `sec5.py:54-63` | same | same | 256-bin grayscale plot and data | API + browser harness |
| L2 | `opencv_color` | Loop `('b', 'g', 'r')` and call `cv2.calcHist` per channel | `sec5.py:68-76` | same | same | Separate B, G, R series and plot | API + browser harness |
| L2 | `masked_square` | 100×100 mask at `mask[50:150, 50:150]` and `cv2.calcHist` | `sec5.py:81-87` | same | same | Masked histogram and selected count | API + browser harness |
| L2 | `task_16_bins` | `cv2.calcHist(..., [16], [0, 256])` | `sec5.py:92-95` | same | same | 16-bin array and supporting visualization | API + browser harness |
| L2 | `task_total_check` | Compare `hist_all.sum()` with `H * W` | `sec5.py:97-99` | same | same | Histogram, actual and expected total | API + original-source cross-check + browser harness |
| L2 | `task_top_half` | `mask_top[:gray.shape[0] // 2, :] = 255` | `sec5.py:101-104` | same | same | Top-half histogram and selected count | API + odd-height check + browser harness |

The manual histogram keeps the instructor's explicit nested loops; it is not replaced by `numpy.histogram`, `bincount`, or `cv2.calcHist`. Channel ordering remains BGR. Additional plots for source tasks that only print values are adapter presentation outputs, not added instructor code.

## Session 06 — L3 — Color Models: CMY & CMYK

| Learning label | Operation ID | Instructor source expression/function | Source | Adapter | API | Input / output | Verification |
|---|---|---|---|---|---|---|---|
| L3 | `cmy_conversion` | `B, G, R = cv2.split(...)`; `C = 1.0 - R`; `M = 1.0 - G`; `Y = 1.0 - B`; merge and `np.round` | `sec6.py:34-54` | `backend/services/session06_adapter.py` | `GET /api/sessions/06/operations`; `POST /api/sessions/06/process` | Image → 3-channel CMY PNG | API + exact-array comparison + browser harness |
| L3 | `cmyk_conversion` | RGB normalization; `K = 1 - max(R,G,B)`; CMY formulas with `eps = 1e-10`; four ink plots | `sec6.py:77-116` | same | same | Image → four CMYK ink-separation plot and numeric metadata | API/PNG decode test + browser harness |
| L3 | `rgb_reconstruction` | `255.0 * (1.0 - cmyk_image[..., :3]) * (1.0 - cmyk_image[..., 3:])`; `np.round` | `sec6.py:118-126` | same | same | Image → reconstructed RGB PNG | API + exact-array comparison + browser harness |
| L3 | `pixel_rgb_to_cmyk` | Original `rgb_to_cmyk(r, g, b)` function | `sec6.py:135-150` | same | same | Top-left pixel → normalized CMYK values | API test + browser harness; confirms source function is used |

Session 06 details:

- CMY and CMYK array calculations mirror the original expressions, channel order, `eps = 1e-10`, and rounding. The original `sec6.py` is not imported because its module body reads files and displays plots.
- The single-pixel task extracts only the `rgb_to_cmyk` function AST node from the hash-verified trusted instructor file and calls that unchanged function. It does not execute the rest of `sec6.py`.
- The pixel task currently uses the top-left pixel `(0, 0)` as its input; arbitrary pixel-coordinate selection is not implemented.
- Grayscale and alpha-channel uploads are normalized by the adapter to match the source's default color `cv2.imread` behavior, with a note shown in the result.

## Frontend integration behavior

- The lesson page loads operation metadata and the exact source excerpt from the `GET .../operations` route.
- Operation labels and explanations are available in English and Arabic; Python source remains unchanged and left-to-right.
- Selecting an operation displays the source excerpt and short bilingual operation explanation. A progressive typing effect is used unless reduced motion is requested.
- The Run button sends one selected image and the selected operation as `multipart/form-data` to the matching `POST .../process` route.
- The last selected files, operation, and successful result are held in an in-memory lesson state map so an Arabic/English view rerender does not clear them. This state is not persistent across page reloads or browser restarts.
- The application serves frontend and API from the same FastAPI origin. The `/04`, `/05`, `/06` path padding is intentional and must not be removed.

## In-lesson comparison — independent multi-session integration

The comparison workflow is embedded in each lesson page. It is not a standalone route or navigation item.

| Component | Frontend state | API | Output | Verification |
|---|---|---|---|---|
| Image library | Up to five selected browser `File` objects and preview URLs | No upload until a panel is run | Local previews and file metadata | Browser harness |
| Panel session selector | Each panel stores its own `sessionNumber` (`04`, `05`, or `06`) | `GET /api/sessions/{04|05|06}/operations` | Panel-specific operation list and exact source excerpt | Browser harness |
| Panel image selector | Each panel stores `selectedImageId` independently | File is attached to that panel's process request | Panel-specific original image | Browser harness |
| Panel operation selector | Each panel stores `selectedOperationId` | Uses operation ID from the selected session's real API list | Panel-specific source excerpt and label | Browser harness |
| Panel Run | Own loading/error/result state per panel | `POST /api/sessions/{04|05|06}/process` | Real PNG/plot/value payload and metadata | Browser harness; 3 sessions executed in one Compare run |
| Drag reorder | Reorders full panel objects by stable panel ID | None; no server persistence required | Image/operation/result state stays with the same panel | Browser drag-and-drop harness |

The browser harness verified four active panels, the four-panel limit, independent outputs from Sessions 04/05/06, drag reordering with output-state retention, and language switching without losing the panel data. Compare state remains in memory only and is cleared on a full page reload.

## Remaining work outside this integration

- Detailed, instructor-reviewed bilingual explanations beside every important source line are not complete; current explanations are operation-level summaries.
- An independent student experiment editor and student-owned copy remain unimplemented. Five workspace tools have bounded parameter controls; only fixed, approved operation IDs can run.
- Compiler Online is paused. No student Python execution or sandbox is active.
- Session 07 remains reserved until the official source is supplied. Sessions 08–11 are future slots. Session 03 Audio is excluded.
