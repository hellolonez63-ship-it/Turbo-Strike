#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="${ROCKETSIM_BUILD_DIR:-${TMPDIR:-/tmp}/turbo-strike-official-rocketsim}"
ROCKETSIM_URL="https://github.com/ZealanL/RocketSim.git"
ROCKETSIM_COMMIT="0da06db6e91da1e5f7e08a0d4a5ab7b7638d00a1"
SOURCE_DIR="$BUILD_DIR/source"

if ! command -v cargo >/dev/null 2>&1 || ! command -v rustup >/dev/null 2>&1; then
  echo "Install Rust nightly and rustup before building RocketSim WASM." >&2
  exit 1
fi
mkdir -p "$BUILD_DIR"
if [[ ! -d "$SOURCE_DIR/.git" ]]; then
  git clone --filter=blob:none --no-checkout "$ROCKETSIM_URL" "$SOURCE_DIR"
fi
git -C "$SOURCE_DIR" fetch --depth 1 origin "$ROCKETSIM_COMMIT"
git -C "$SOURCE_DIR" checkout --detach "$ROCKETSIM_COMMIT"
python3 "$ROOT_DIR/scripts/patch-rocketsim-custom-mesh.py" "$SOURCE_DIR"

BRIDGE_DIR="$SOURCE_DIR/turbo_rocketsim_wasm"
rm -rf "$BRIDGE_DIR"
cp -R "$ROOT_DIR/physics/rocketsim-wasm" "$BRIDGE_DIR"
rustup target add --toolchain nightly wasm32-unknown-unknown
CARGO_TARGET_DIR="$BUILD_DIR/target" cargo +nightly build \
  --manifest-path "$BRIDGE_DIR/Cargo.toml" \
  --release \
  --target wasm32-unknown-unknown

mkdir -p "$ROOT_DIR/public"
cp "$BUILD_DIR/target/wasm32-unknown-unknown/release/turbo_rocketsim_wasm.wasm" \
  "$ROOT_DIR/public/rocketsim_wasm.wasm"
node "$ROOT_DIR/scripts/verify-rocketsim-wasm.mjs" "$ROOT_DIR/public/rocketsim_wasm.wasm"
ls -lh "$ROOT_DIR/public/rocketsim_wasm.wasm"
