#!/usr/bin/env python3
"""Allow the pinned RocketSim source to consume runtime-generated CMF meshes."""
from pathlib import Path
import sys

if len(sys.argv) != 2:
    raise SystemExit("usage: patch-rocketsim-custom-mesh.py <RocketSim checkout>")

source = Path(sys.argv[1]) / "rocketsim/src/base.rs"
text = source.read_text()
fn_start = text.index("pub fn init_from_mem<")
start = text.index("        let mut mesh_files = Vec::new();", fn_start)
end = text.index("        arena_collision_mesh_files.insert(game_mode, mesh_files);", start)
replacement = """        // Turbo Strike supplies its own procedural collision mesh at runtime.
        // Keep the original CMF parser/BVH path, but do not require proprietary
        // arena hashes or checked-in collision dumps.
        let mut mesh_files = Vec::new();
        for entry in byte_mesh_files {
            mesh_files.push(CollisionMeshFile::read_from_bytes(entry.as_ref())?);
        }
        if mesh_files.is_empty() {
            continue;
        }

"""
text = text[:start] + replacement + text[end:]

# std::time::Instant is unsupported on wasm32-unknown-unknown. It is used in
# this initializer only for informational load-time logging, so omit that timer.
text = text.replace("let start_time = Instant::now();", "let start_time = 0;")
text = text.replace(
    "let elapsed_time = Instant::now().duration_since(start_time);",
    "let elapsed_time = std::time::Duration::ZERO;",
)
source.write_text(text)
