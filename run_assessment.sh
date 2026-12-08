#!/usr/bin/env bash
set -euo pipefail

server_log="${TMPDIR:-/tmp}/xrestaurantreservation-vite.log"
node node_modules/vite/bin/vite.js --host 127.0.0.1 >"$server_log" 2>&1 &
server_pid=$!

cleanup() {
  kill "$server_pid" 2>/dev/null || true
}
trap cleanup EXIT

for attempt in $(seq 1 30); do
  if curl --silent --fail http://127.0.0.1:5173/ >/dev/null; then
    break
  fi
  if [ "$attempt" -eq 30 ]; then
    cat "$server_log"
    echo "Vite did not become ready." >&2
    exit 1
  fi
  sleep 1
done

npx cypress run
