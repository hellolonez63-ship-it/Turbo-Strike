use std::{alloc::{Layout, alloc, dealloc}, cell::RefCell, ptr, slice};

use glam::{Mat3A, Vec3A};
use rocketsim::{
    Arena, ArenaConfig, BallState, CarBodyConfig, CarControls, CarState, GameMode,
    MutatorConfig, PhysState, Team, init_from_mem, is_initialized,
};

const MAX_CARS: usize = 8;
const CAR_FLOATS: usize = 24;
const BALL_FLOATS: usize = 18;
pub const SNAPSHOT_FLOATS: usize = 1 + MAX_CARS * CAR_FLOATS + BALL_FLOATS + 2;

struct Runtime {
    arena: Arena,
    mutators: MutatorConfig,
    car_ids: [Option<usize>; MAX_CARS],
    car_count: usize,
    snapshot: [f32; SNAPSHOT_FLOATS],
}

thread_local! {
    static RUNTIME: RefCell<Option<Runtime>> = const { RefCell::new(None) };
}

fn with_runtime<R>(f: impl FnOnce(&mut Runtime) -> R) -> Option<R> {
    RUNTIME.with(|slot| slot.borrow_mut().as_mut().map(f))
}

fn car_config(index: i32) -> CarBodyConfig {
    match index {
        1 => CarBodyConfig::DOMINUS,
        2 => CarBodyConfig::PLANK,
        3 => CarBodyConfig::BREAKOUT,
        4 => CarBodyConfig::HYBRID,
        5 => CarBodyConfig::MERC,
        _ => CarBodyConfig::OCTANE,
    }
}

fn flag(value: bool) -> f32 { if value { 1.0 } else { 0.0 } }

fn write_vec(dst: &mut [f32], v: Vec3A) {
    dst[0] = v.x;
    dst[1] = v.y;
    dst[2] = v.z;
}

fn read_vec(src: &[f32]) -> Vec3A {
    Vec3A::new(src[0], src[1], src[2])
}

fn refresh_snapshot(rt: &mut Runtime) {
    rt.snapshot.fill(0.0);
    rt.snapshot[0] = rt.car_count as f32;
    for slot in 0..MAX_CARS {
        let Some(car_idx) = rt.car_ids[slot] else { continue };
        let car = rt.arena.get_car_state(car_idx);
        let base = 1 + slot * CAR_FLOATS;
        write_vec(&mut rt.snapshot[base..base + 3], car.phys.pos);
        write_vec(&mut rt.snapshot[base + 3..base + 6], car.phys.rot_mat.x_axis);
        write_vec(&mut rt.snapshot[base + 6..base + 9], car.phys.rot_mat.y_axis);
        write_vec(&mut rt.snapshot[base + 9..base + 12], car.phys.rot_mat.z_axis);
        write_vec(&mut rt.snapshot[base + 12..base + 15], car.phys.vel);
        write_vec(&mut rt.snapshot[base + 15..base + 18], car.phys.ang_vel);
        rt.snapshot[base + 18] = car.boost;
        rt.snapshot[base + 19] = flag(car.is_on_ground());
        rt.snapshot[base + 20] = flag(car.is_supersonic);
        rt.snapshot[base + 21] = flag(car.has_flip_or_jump());
        rt.snapshot[base + 22] = flag(car.is_boosting);
        rt.snapshot[base + 23] = flag(car.is_demoed);
    }

    let base = 1 + MAX_CARS * CAR_FLOATS;
    let ball = rt.arena.get_ball_state();
    write_vec(&mut rt.snapshot[base..base + 3], ball.phys.pos);
    write_vec(&mut rt.snapshot[base + 3..base + 6], ball.phys.rot_mat.x_axis);
    write_vec(&mut rt.snapshot[base + 6..base + 9], ball.phys.rot_mat.y_axis);
    write_vec(&mut rt.snapshot[base + 9..base + 12], ball.phys.rot_mat.z_axis);
    write_vec(&mut rt.snapshot[base + 12..base + 15], ball.phys.vel);
    write_vec(&mut rt.snapshot[base + 15..base + 18], ball.phys.ang_vel);
    rt.snapshot[base + BALL_FLOATS] = rt.arena.tick_count() as f32;
    rt.snapshot[base + BALL_FLOATS + 1] = if rt.arena.is_ball_scored() {
        if ball.phys.pos.y > 0.0 { 1.0 } else { 0.0 }
    } else {
        -1.0
    };
}

#[unsafe(no_mangle)]
pub extern "C" fn rs_alloc(size: usize) -> *mut u8 {
    if size == 0 { return ptr::null_mut(); }
    let Ok(layout) = Layout::from_size_align(size, 8) else { return ptr::null_mut() };
    unsafe { alloc(layout) }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn rs_dealloc(memory: *mut u8, size: usize) {
    if memory.is_null() || size == 0 { return; }
    if let Ok(layout) = Layout::from_size_align(size, 8) {
        unsafe { dealloc(memory, layout) };
    }
}

/// Load one runtime-generated Soccar CMF mesh and create an empty RocketSim arena.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn rs_init(mesh_ptr: *const u8, mesh_size: usize) -> i32 {
    if mesh_ptr.is_null() || mesh_size == 0 { return 0; }
    if !is_initialized() {
        let bytes = unsafe { slice::from_raw_parts(mesh_ptr, mesh_size) };
        if init_from_mem([(GameMode::Soccar, [bytes])], true).is_err() { return 0; }
    }
    let mutators = MutatorConfig::new(GameMode::Soccar);
    let arena = Arena::new_with_config(ArenaConfig::new(GameMode::Soccar).with_mutators(mutators));
    RUNTIME.with(|slot| {
        *slot.borrow_mut() = Some(Runtime {
            arena,
            mutators,
            car_ids: [None; MAX_CARS],
            car_count: 0,
            snapshot: [0.0; SNAPSHOT_FLOATS],
        });
    });
    let _ = with_runtime(|rt| refresh_snapshot(rt));
    1
}

#[unsafe(no_mangle)]
pub extern "C" fn rs_add_car(slot: usize, team: i32, body: i32) -> i32 {
    if slot >= MAX_CARS { return -1; }
    with_runtime(|rt| {
        if slot != rt.car_count || rt.car_ids[slot].is_some() { return -1; }
        let team = if team == 0 { Team::Blue } else { Team::Orange };
        let idx = rt.arena.add_car(team, car_config(body));
        rt.car_ids[slot] = Some(idx);
        rt.car_count += 1;
        refresh_snapshot(rt);
        slot as i32
    }).unwrap_or(-1)
}

/// Set one car's controls in RocketSim's `[throttle, steer, pitch, yaw, roll, jump, boost, handbrake]` order.
#[unsafe(no_mangle)]
pub extern "C" fn rs_set_controls(slot: usize, values: *const f32) -> i32 {
    if slot >= MAX_CARS || values.is_null() { return 0; }
    with_runtime(|rt| {
        let Some(car_idx) = rt.car_ids[slot] else { return 0 };
        let v = unsafe { slice::from_raw_parts(values, 8) };
        let controls = CarControls {
            throttle: v[0], steer: v[1], pitch: v[2], yaw: v[3], roll: v[4],
            jump: v[5] > 0.5, boost: v[6] > 0.5, handbrake: v[7] > 0.5,
        }.clamp();
        rt.arena.set_car_controls(car_idx, controls);
        1
    }).unwrap_or(0)
}

/// Advance complete, synchronized RocketSim ticks for all cars and the ball.
#[unsafe(no_mangle)]
pub extern "C" fn rs_step(ticks: i32) -> i32 {
    if ticks <= 0 { return 0; }
    with_runtime(|rt| {
        for _ in 0..ticks { rt.arena.step_tick(); }
        refresh_snapshot(rt);
        1
    }).unwrap_or(0)
}

/// Copy the packed state snapshot to caller-owned linear memory.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn rs_copy_snapshot(out: *mut f32, capacity: usize) -> usize {
    if out.is_null() || capacity < SNAPSHOT_FLOATS { return 0; }
    with_runtime(|rt| {
        refresh_snapshot(rt);
        unsafe { ptr::copy_nonoverlapping(rt.snapshot.as_ptr(), out, SNAPSHOT_FLOATS) };
        SNAPSHOT_FLOATS
    }).unwrap_or(0)
}

#[unsafe(no_mangle)]
pub extern "C" fn rs_snapshot_floats() -> usize { SNAPSHOT_FLOATS }

/// Set a car pose/velocity from 19 floats: pos, forward, right, up, velocity, angular velocity, boost.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn rs_set_car_state(slot: usize, values: *const f32) -> i32 {
    if slot >= MAX_CARS || values.is_null() { return 0; }
    with_runtime(|rt| {
        let Some(car_idx) = rt.car_ids[slot] else { return 0 };
        let v = unsafe { slice::from_raw_parts(values, 19) };
        let mut state: CarState = *rt.arena.get_car_state(car_idx);
        state.phys = PhysState {
            pos: read_vec(&v[0..3]),
            rot_mat: Mat3A::from_cols(read_vec(&v[3..6]), read_vec(&v[6..9]), read_vec(&v[9..12])),
            vel: read_vec(&v[12..15]),
            ang_vel: read_vec(&v[15..18]),
        };
        state.boost = v[18].clamp(0.0, 100.0);
        rt.arena.seed_car_state(car_idx, state);
        refresh_snapshot(rt);
        1
    }).unwrap_or(0)
}

/// Set ball pose/velocity from 18 floats: position, forward, right, up, velocity, angular velocity.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn rs_set_ball_state(values: *const f32) -> i32 {
    if values.is_null() { return 0; }
    with_runtime(|rt| {
        let v = unsafe { slice::from_raw_parts(values, BALL_FLOATS) };
        let mut state: BallState = *rt.arena.get_ball_state();
        state.phys = PhysState {
            pos: read_vec(&v[0..3]),
            rot_mat: Mat3A::from_cols(read_vec(&v[3..6]), read_vec(&v[6..9]), read_vec(&v[9..12])),
            vel: read_vec(&v[12..15]),
            ang_vel: read_vec(&v[15..18]),
        };
        state.wake();
        rt.arena.set_ball_state(state);
        refresh_snapshot(rt);
        1
    }).unwrap_or(0)
}

/// Mode-mutation values: gravityZ, carMass, ballMass, ballMaxSpeed, ballDrag,
/// jumpAccel, jumpImpulse, boostGround, boostAir, boostUseRate, ballRadius,
/// ballExtraHitScale, bumpForceScale, unlimitedFlips, unlimitedDoubleJumps.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn rs_set_mutators(values: *const f32, count: usize) -> i32 {
    if values.is_null() || count < 15 { return 0; }
    with_runtime(|rt| {
        let v = unsafe { slice::from_raw_parts(values, 15) };
        let mut cfg = rt.mutators;
        cfg.gravity.z = v[0];
        cfg.car_mass = v[1];
        cfg.ball_mass = v[2];
        cfg.ball_max_speed = v[3];
        cfg.ball_drag = v[4];
        cfg.jump_accel = v[5];
        cfg.jump_immediate_force = v[6];
        cfg.boost_accel_ground = v[7];
        cfg.boost_accel_air = v[8];
        cfg.boost_used_per_second = v[9];
        cfg.ball_radius = v[10];
        cfg.ball_hit_extra_force_scale = v[11];
        cfg.bump_force_scale = v[12];
        cfg.unlimited_flips = v[13] > 0.5;
        cfg.unlimited_double_jumps = v[14] > 0.5;
        rt.arena.set_mutator_config(cfg);
        rt.mutators = cfg;
        refresh_snapshot(rt);
        1
    }).unwrap_or(0)
}

#[unsafe(no_mangle)]
pub extern "C" fn rs_max_cars() -> usize { MAX_CARS }
