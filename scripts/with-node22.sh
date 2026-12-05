#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKIP_SQLITE=0

if [[ "${1:-}" == "--skip-sqlite" ]]; then
  SKIP_SQLITE=1
  shift
fi

CURRENT_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"

if [[ "$CURRENT_MAJOR" != "22" ]]; then
  if [[ -s "$HOME/.nvm/nvm.sh" ]]; then
    # shellcheck disable=SC1090
    source "$HOME/.nvm/nvm.sh"

    if ! nvm use 22 >/dev/null 2>&1; then
      echo "NextChat requires Node.js 22.x, but nvm could not activate it." >&2
      echo "Install it with: nvm install 22" >&2
      exit 1
    fi
  elif command -v fnm >/dev/null 2>&1; then
    eval "$(fnm env)"
    fnm use 22 >/dev/null
  else
    echo "NextChat requires Node.js 22.x. Current: $(node -v)" >&2
    echo "Install Node 22 or run: nvm use 22" >&2
    exit 1
  fi
fi

if [[ "$SKIP_SQLITE" == "1" ]]; then
  node "$ROOT_DIR/scripts/check-node.mjs" --node-only
else
  node "$ROOT_DIR/scripts/check-node.mjs"
fi

exec "$@"
