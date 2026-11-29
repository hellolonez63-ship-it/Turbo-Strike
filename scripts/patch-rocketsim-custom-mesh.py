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

# The built-in Bullet broadphase has infinite plane AABBs. Rust's unchecked
# float-to-int conversion traps on those bounds in wasm32; use saturating casts
# before the existing grid clamps instead.
broadphase = Path(sys.argv[1]) / "rocketsim/src/bullet/collision/broadphase/grid_broadphase.rs"
grid_text = broadphase.read_text()
old_grid = """        unsafe {
            IVec3 {
                x: cell_idx_f.x.to_int_unchecked::<i32>(),
                y: cell_idx_f.y.to_int_unchecked::<i32>(),
                z: cell_idx_f.z.to_int_unchecked::<i32>(),
            }
        }
"""
new_grid = """        IVec3 {
            x: cell_idx_f.x as i32,
            y: cell_idx_f.y as i32,
            z: cell_idx_f.z as i32,
        }
"""
if old_grid not in grid_text:
    raise SystemExit("RocketSim grid broadphase conversion patch did not match the pinned source")
broadphase.write_text(grid_text.replace(old_grid, new_grid, 1))

axis_sweep = Path(sys.argv[1]) / "rocketsim/src/bullet/collision/broadphase/axis_sweep.rs"
axis_text = axis_sweep.read_text()
old_axis = """        let quantized = unsafe {
            [
                clamped.x.to_int_unchecked::<i32>() as u16,
                clamped.y.to_int_unchecked::<i32>() as u16,
                clamped.z.to_int_unchecked::<i32>() as u16,
            ]
        };
"""
new_axis = """        let quantized = [
            clamped.x as i32 as u16,
            clamped.y as i32 as u16,
            clamped.z as i32 as u16,
        ];
"""
if old_axis not in axis_text:
    raise SystemExit("RocketSim axis-sweep conversion patch did not match the pinned source")
axis_sweep.write_text(axis_text.replace(old_axis, new_axis, 1))
