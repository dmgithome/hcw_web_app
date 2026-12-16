#!/bin/sh
# Local disposable broker only. No production credentials, messages or readers.
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
broker=
cleanup() {
  if [ -n "$broker" ]; then docker rm -f "$broker" >/dev/null 2>&1 || true; fi
  rm -f "$tmp/test.conf"
  rmdir "$tmp"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
printf '%s\n' 'listener 1883' 'protocol mqtt' 'listener 9001' 'protocol websockets' 'allow_anonymous true' 'persistence false' >"$tmp/test.conf"
chmod 644 "$tmp/test.conf"
broker=$(docker run -d --rm -p 127.0.0.1::1883 -p 127.0.0.1::9001 -v "$tmp/test.conf:/mosquitto/config/mosquitto.conf:ro" eclipse-mosquitto:2.0)
tcp=$(docker port "$broker" 1883/tcp | cut -d: -f2)
ws=$(docker port "$broker" 9001/tcp | cut -d: -f2)
sleep 1
HEARTBEAT_WAIT_MS=125000 node --no-warnings tests/mqtt-recovery.integration.mjs "$tcp" "$ws"
