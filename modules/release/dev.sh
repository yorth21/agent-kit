#!/usr/bin/env bash
set -euo pipefail

API_PORT="${API_PORT:-5301}"
DEFAULT_API_PROJECT='{{ApiProject}}'
API_PROJECT="${API_PROJECT:-$DEFAULT_API_PROJECT}"
FRONTEND_DIR="${FRONTEND_DIR:-frontend}"

repo_root="${REPO_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
cd "$repo_root"

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  (cd "$FRONTEND_DIR" && npm ci)
fi

export ASPNETCORE_ENVIRONMENT=Development
export API_TARGET="http://localhost:$API_PORT"

dotnet run --project "$API_PROJECT" --urls "$API_TARGET" &
api_pid=$!
(cd "$FRONTEND_DIR" && npm run dev) &
web_pid=$!

stop() {
  kill "$api_pid" "$web_pid" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap stop INT TERM EXIT

wait -n "$api_pid" "$web_pid"
