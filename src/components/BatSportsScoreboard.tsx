import type { BatSportsHud } from '../game/types';
import { SportsStandings } from './SportsStandings';
export function BatSportsScoreboard({ state, blue, orange, onMenu, onReset, onExit }: {
  state: BatSportsHud; blue: number; orange: number; onMenu?: () => void; onReset?: () => void; onExit?: () => void;
}) {
  const baseball = state.baseball;
  return <section aria-label={baseball ? 'Car Baseball scoreboard' : 'Car Tennis scoreboard'} className="ts-match-scorecard ts-match-sport-score relative max-w-[92vw] rounded-xl border border-emerald-200/30 bg-slate-950/95 p-3 text-center shadow-2xl">
    <h2 className="text-[11px] font-black tracking-[0.18em] text-emerald-200">{baseball ? 'CAR BASEBALL · 11 PRIVATE FIELDS · RUNS CHAMPIONSHIP' : `CAR TENNIS · ${state.perTeam}v${state.perTeam} · ONE SHARED COURT`}</h2>
    {baseball ? <>
      <div className="my-2 flex justify-center gap-4 font-mono text-sm font-bold text-white"><span>PITCH {baseball.pitches}/{baseball.totalPitches}</span><span className="text-amber-200">{baseball.runs} RUNS</span><span>{baseball.hits} HITS</span></div>
      <div className="flex justify-center gap-3 text-[10px] text-slate-300"><span>{baseball.strikes}/3 STRIKES</span><span>{baseball.outs} OUTS</span><span>{baseball.distance}m HIT</span></div>
      <div aria-label="Occupied bases" className="mt-2 flex justify-center gap-2">{baseball.bases.map((occupied, i) => <span key={i} className={`rounded border px-2 py-1 text-[10px] ${occupied ? 'border-amber-200 bg-amber-400/25 text-amber-100' : 'border-white/15 text-slate-400'}`}>{i + 1}B {occupied ? '●' : '○'}</span>)}</div>
    </> : <>
      <div className="my-2 flex items-center justify-center gap-5 font-mono text-2xl font-bold"><span className="text-sky-300">BLUE {blue}</span><span className="text-white/30">:</span><span className="text-orange-300">{orange} ORANGE</span></div>
      <div className="text-[10px] font-bold text-slate-300">7-POINT TIE-BREAK · WIN BY TWO · SERVE: {state.serving?.toUpperCase()} · {state.bounces}/2 BOUNCES</div>
    </>}
    {state.standings && <aside className="lg:absolute lg:top-0 lg:left-full lg:ml-3 lg:w-44 lg:rounded-xl lg:border lg:border-emerald-200/30 lg:bg-slate-950/95 lg:p-2"><div className="text-[9px] font-bold text-emerald-200">11-PLAYER STANDINGS</div><SportsStandings standings={state.standings} winnerIds={state.winnerIds} sidebar /></aside>}
    <div role="status" className="mt-2 text-xs font-bold text-amber-200">{state.status}</div>
    <p className="mt-1 max-w-lg text-[10px] leading-relaxed text-slate-300">{state.instruction}</p>
    <div className="pointer-events-auto mt-2 flex justify-center gap-2">
      <button type="button" onClick={onMenu} className="cursor-pointer rounded border border-white/25 px-3 py-1 text-[10px] text-white hover:bg-white/10">{baseball ? state.playerPaused ? 'RESUME MY FIELD (M)' : 'PAUSE MY FIELD (M)' : 'MENU (M)'}</button>
      <button type="button" onClick={onReset} className="cursor-pointer rounded border border-white/25 px-3 py-1 text-[10px] text-white hover:bg-white/10">RESTART (R)</button>
      {baseball && <button type="button" onClick={onExit} className="cursor-pointer rounded border border-white/25 px-3 py-1 text-[10px] text-slate-300 hover:bg-white/10">EXIT MATCH</button>}
    </div>
  </section>;
}
