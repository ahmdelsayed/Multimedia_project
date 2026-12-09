#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -x .venv/bin/python ]]; then
  echo "Virtual environment not found. Run ./scripts/setup_linux.sh first."
  exit 1
fi
exec .venv/bin/python scripts/start_local.py
