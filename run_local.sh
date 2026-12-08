#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ -x ".venv/bin/python" ]]; then
  exec .venv/bin/python start_local.py
fi
exec python3 start_local.py
