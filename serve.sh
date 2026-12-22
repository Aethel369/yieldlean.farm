#!/usr/bin/env bash
# Sirve Yield Lean por HTTP local y abre el navegador.
# Las wallets de Solana (Phantom, Solflare, Backpack...) solo inyectan su
# provider en https://, http://localhost o http://127.0.0.1; nunca en file://.
set -euo pipefail
cd "$(dirname "$0")"
PORT="${1:-8765}"
HOST="127.0.0.1"
URL="http://$HOST:$PORT/"
if ! curl -fsS -m 1 "$URL" >/dev/null 2>&1; then
  nohup python3 -m http.server "$PORT" --bind "$HOST" >/tmp/yieldlean-site.log 2>&1 &
  for _ in $(seq 1 20); do
    if curl -fsS -m 1 "$URL" >/dev/null 2>&1; then break; fi
    sleep 0.15
  done
fi
echo "Yield Lean platform: $URL  (Ctrl+C no detiene el servidor; log: /tmp/yieldlean-site.log)"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL" >/dev/null 2>&1 || true
fi
