#!/bin/zsh
set -eu
if [[ $# -gt 0 ]]; then export NEO_ORGANIC_OUT="${1:A}"; fi
cd "$(dirname "$0")"
export PYTHONDONTWRITEBYTECODE=1
mkdir -p "${NEO_ORGANIC_OUT:-..}"/{PDF,SVG,PNG}
PY="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
if [[ ! -x "$PY" ]]; then PY=python3; fi
"$PY" publish.py
python3 export.py
