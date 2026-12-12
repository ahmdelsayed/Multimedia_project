# Documentation

Everything written about the project lives here. The PDF is the readable version; the folders hold the notes behind it.

| Where | What is in it |
| --- | --- |
| [`Multimedia-Lab-Documentation.pdf`](Multimedia-Lab-Documentation.pdf) | The whole project written up for a reader: what it is, how a session page works, the four sessions, how it is built, the tools, running it locally, the limits, and the repository map. Start here. |
| [`architecture/`](architecture/) | How the front end, the API and the session adapters fit together, the front-end foundation notes, and the source-integrity record that protects the instructor's files. |
| [`project/`](project/) | The specification the project was built against, the development status, the feature audit, the v0.6.0 QA notes and the list of ideas not built. |
| [`guides/`](guides/) | Practical notes: the launcher address, port conflicts, a blank page, a failed upload. |
| [`screenshots/`](screenshots/) | The images used by the README, with the older v0.6.0 reference captures kept in [`legacy/`](screenshots/legacy/). |

## architecture

- [ARCHITECTURE.md](architecture/ARCHITECTURE.md) — the request path from page to result, and what each layer owns.
- [INTEGRATION_MAP.md](architecture/INTEGRATION_MAP.md) — which file, route and adapter serve each session.
- [FRONTEND_FOUNDATION.md](architecture/FRONTEND_FOUNDATION.md) — the shell, the design tokens, the layout rules.
- [SOURCE_CODE_INTEGRITY.md](architecture/SOURCE_CODE_INTEGRITY.md) — how `sec4.py` to `sec7.py` and `app.py` are hashed and checked.
- [PROTECTED_SOURCE_HASHES.md](architecture/PROTECTED_SOURCE_HASHES.md) — the hash record itself.

## project

- [PROJECT_SPECIFICATION.md](project/PROJECT_SPECIFICATION.md) — the project as it was specified.
- [DEVELOPMENT_STATUS.md](project/DEVELOPMENT_STATUS.md) — what is done, what is not.
- [MISSING_FEATURE_AUDIT.md](project/MISSING_FEATURE_AUDIT.md) — the gap audit.
- [FINAL_QA_v0.6.0.md](project/FINAL_QA_v0.6.0.md) — the QA pass at v0.6.0.
- [FUTURE_ADDONS.md](project/FUTURE_ADDONS.md) — ideas deliberately left out.

## guides

- [UPLOAD_TROUBLESHOOTING.md](guides/UPLOAD_TROUBLESHOOTING.md) — the launcher address, port conflicts, a blank page, a failed upload.

## Version

The PDF matches the running site, version 0.20.0. When behaviour changes, the PDF is re-rendered and this folder is updated in the same commit.
