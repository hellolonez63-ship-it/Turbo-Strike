#!/usr/bin/env bash
set -euo pipefail

# The upstream Rust engine is built out-of-tree: this repository only receives
# the generated WebAssembly module, never the engine's source or collision files.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="${ROCKETSIM_BUILD_DIR:-${TMPDIR:-/tmp}/turbo-strike-rocketsim-wasm}"
ROCKETSIM_REPO="https://github.com/ArchiveContainer/RLSimRust_EDIT.git"
ROCKETSIM_COMMIT="51973dc1ad86308bb65f40d476e5435446868819"

if ! command -v cargo >/dev/null 2>&1 || ! command -v rustup >/dev/null 2>&1; then
  echo "RocketSim WASM build requires Rust stable and rustup (wasm32-unknown-unknown target)." >&2
  exit 1
fi

mkdir -p "$BUILD_DIR"
if [[ ! -d "$BUILD_DIR/source/.git" ]]; then
  git clone --filter=blob:none --no-checkout "$ROCKETSIM_REPO" "$BUILD_DIR/source"
fi
git -C "$BUILD_DIR/source" fetch --depth 1 origin "$ROCKETSIM_COMMIT"
git -C "$BUILD_DIR/source" checkout --detach "$ROCKETSIM_COMMIT"
rustup target add --toolchain nightly wasm32-unknown-unknown

CARGO_TARGET_DIR="$BUILD_DIR/target" cargo +nightly build \
  --manifest-path "$BUILD_DIR/source/Cargo.toml" \
  --package rocketsim_wasm \
  --release \
  --target wasm32-unknown-unknown

mkdir -p "$ROOT_DIR/public"
cp "$BUILD_DIR/target/wasm32-unknown-unknown/release/rocketsim_wasm.wasm" \
  "$ROOT_DIR/public/rocketsim_wasm.wasm"
node "$ROOT_DIR/scripts/verify-rocketsim-wasm.mjs" "$ROOT_DIR/public/rocketsim_wasm.wasm"
ls -lh "$ROOT_DIR/public/rocketsim_wasm.wasm"
