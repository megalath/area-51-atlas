#!/bin/sh
# Run with Zig 0.14 or compatible Clang and wasm-ld.
set -eu
cd "$(dirname "$0")/../../.."
compile() {
  if [ -n "${ZIG:-}" ]; then "$ZIG" cc "$@"
  elif command -v zig >/dev/null 2>&1; then zig cc "$@"
  else clang "$@"; fi
}
compile --target=wasm32-freestanding -std=c11 -Ofast -ffreestanding -fno-stack-protector \
  -fno-math-errno -fvisibility=hidden -nostdlib -msimd128 -mbulk-memory \
  -Wl,--no-entry -Wl,--strip-all -Wl,--export=__heap_base \
  -o public/model/view.wasm tools/studio/raster/draw.c
