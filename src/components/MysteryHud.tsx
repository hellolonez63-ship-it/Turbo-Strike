import type { MysteryHud as MysteryHudState } from '../game/mysteryModes';

export function MysteryHud({ state }: { state: MysteryHudState }) {
  return <section aria-label="Mystery mode rules" className="fixed top-22 left-1/2 w-[min(92vw,540px)] -translate-x-1/2 rounded-xl border border-violet-300/40 bg-slate-950/90 px-3 py-2 text-center shadow-xl">
    <h2 className="text-xs font-black tracking-[0.2em] text-violet-200">MYSTERY REVEALED · {state.name}</h2>
    <p className="mt-1 text-[10px] leading-relaxed text-slate-200">{state.rules}</p>
    <div role="status" className="mt-1 text-[10px] font-bold text-amber-200">{state.status} · {state.eventCount} EVENTS</div>
    {state.max > 0 && <div className="mt-1 flex justify-center gap-5 font-mono text-xs">
      <span className="text-sky-300">BLUE {state.blue.toFixed(state.max === 5 ? 1 : 0)}/{state.max}{state.max === 5 ? 's' : ''}</span>
      <span className="text-orange-300">ORANGE {state.orange.toFixed(state.max === 5 ? 1 : 0)}/{state.max}{state.max === 5 ? 's' : ''}</span>
    </div>}
    <div className="mt-1 text-[9px] text-slate-400">WASD DRIVE · K JUMP · J ∞ BOOST · EVENTS + GOALS ROTATE LOADED DRIVE BALLS</div>
  </section>;
}
