#!/usr/bin/env bash
# Builds the test-vector generator against opendroneid-core-c and writes
# tests/vectors/odid_beacon_vectors.jsonl.
# Usage: ODID_SRC=/path/to/opendroneid-core-c tools/odid_vectors/build.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$here/../.."
src="${ODID_SRC:?set ODID_SRC to a checkout of https://github.com/opendroneid/opendroneid-core-c}"
out="$(mktemp -d)"
gcc -O2 -Wall -I"$src/libopendroneid" \
    "$here/gen_vectors.c" "$src/libopendroneid/opendroneid.c" "$src/libopendroneid/wifi.c" \
    -lm -o "$out/gen_vectors"
mkdir -p "$root/tests/vectors"
"$out/gen_vectors" 500 42 > "$root/tests/vectors/odid_beacon_vectors.jsonl"
echo "commit: $(git -C "$src" rev-parse HEAD)" > "$root/tests/vectors/odid_beacon_vectors.source"
wc -l "$root/tests/vectors/odid_beacon_vectors.jsonl"
