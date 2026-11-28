import { SportsStandings } from './SportsStandings';
import type { SportsHud } from '../game/types';
import { freshBowlingRack } from '../game/sportsRules';

export function bowlingRollLabels(rolls: number[], tenth: boolean): string[] {
  let remaining = 10;
  return rolls.map((pins, i) => {
    const fresh = freshBowlingRack(rolls, i, tenth);
    const label = fresh && pins === 10 ? 'X' : !fresh && pins === remaining ? '/' : pins === 0 ? '–' : String(pins);
    remaining = pins === remaining && (tenth || i === 0) ? 10 : remaining - pins;
    return label;
  });
}

export function SportsScoreboard({ sports, blue, orange, onMenu, onReset, onExit }: {
  sports: SportsHud; blue: number; orange: number; onMenu?: () => void; onReset?: () => void; onExit?: () => void;
}) {
  const bowling = sports.bowling;
  return (
    <section aria-label={bowling ? 'Car Bowling scoreboard' : 'Volleycar scoreboard'} className="ts-match-scorecard ts-match-sport-score relative max-w-[94vw] rounded-xl border border-cyan-200/25 bg-slate-950/90 p-3 text-center shadow-2xl backdrop-blur-md">
      <div className="mb-1 text-[10px] font-bold tracking-[0.22em] text-cyan-200 uppercase">
        {bowling ? 'CAR BOWLING · TEN-PIN CHALLENGE' : 'VOLLEYCAR · FIRST TO 11 · WIN BY TWO'}
        {sports.format && <span className="mt-0.5 block text-amber-200">11-PLAYER FREE-FOR-ALL · YOU + 10 AIs</span>}
      </div>
      {bowling ? <>
        <div className="mb-2 flex justify-center gap-5 font-bold text-white">
          <span>FRAME {bowling.frame}/10</span><span>ROLL {bowling.roll}</span>
          <span className="text-amber-300">{bowling.total} PTS</span>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {Array.from({ length: 10 }, (_, i) => {
            const rolls = bowling.frames[i] ?? [];
            return <div key={i} className={`min-w-10 flex-1 rounded border px-1 py-1 text-xs ${i + 1 === bowling.frame ? 'border-amber-300/70 bg-amber-400/10' : 'border-white/15'}`}>
              <div className="text-[9px] text-slate-400">{i + 1}</div>
              <div className="min-h-4 whitespace-nowrap font-mono text-white">{bowlingRollLabels(rolls, i === 9).join(' ') || '·'}</div>
              <div className="border-t border-white/10 pt-0.5 text-amber-200">{bowling.scores[i] ?? '·'}</div>
            </div>;
          })}
        </div>
        <div className="mt-1 text-[10px] text-slate-400">{bowling.standing} STANDING · {bowling.secondsLeft}s SHOT CLOCK · X STRIKE / SPARE · BONUS SCORES RESOLVE AFTER NEXT ROLLS</div>
      </> : sports.format ? <div className="py-1 text-xs font-bold text-cyan-200">DEFEND SECTOR 1 · SERVE: {sports.servingName}</div> : <div className="flex items-center justify-center gap-6 py-1 font-mono text-3xl font-bold">
        <span className="text-sky-300">YOU {blue}</span><span className="text-base text-white/40">:</span><span className="text-orange-300">{orange} AI</span>
      </div>}
      {sports.standings && <aside className="lg:absolute lg:top-0 lg:left-full lg:ml-3 lg:w-44 lg:rounded-xl lg:border lg:border-cyan-200/25 lg:bg-slate-950/95 lg:p-2">
        <div className="hidden text-[9px] font-bold tracking-wider text-cyan-200 lg:block">11-PLAYER STANDINGS</div>
        <SportsStandings standings={sports.standings} winnerIds={sports.winnerIds} sidebar />
      </aside>}
      <div role="status" className="mt-1 text-xs font-bold tracking-wide text-amber-200">{sports.status}</div>
      <div className="mt-1 max-w-xl text-[10px] leading-relaxed text-slate-300">{sports.instruction}</div>
      {sports.playerPaused && <p className="mt-2 rounded border border-amber-300/30 bg-amber-400/10 p-2 text-xs text-amber-200">Only your lane is frozen. AI scores continue updating. Resume to finish your frames.</p>}
      <div className="pointer-events-auto mt-2 flex justify-center gap-2">
        <button type="button" onClick={onMenu} className="cursor-pointer rounded border border-white/20 px-3 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/10">{bowling && sports.format ? sports.playerPaused ? 'RESUME MY LANE (M)' : 'PAUSE MY LANE (M)' : 'MENU (M)'}</button>
        <button type="button" onClick={onReset} className="cursor-pointer rounded border border-white/20 px-3 py-1 text-[10px] font-bold text-slate-200 hover:bg-white/10">RESTART (R)</button>
        {bowling && sports.format && <button type="button" onClick={onExit} className="cursor-pointer rounded border border-white/20 px-3 py-1 text-[10px] text-slate-300 hover:bg-white/10">EXIT MATCH</button>}
      </div>
    </section>
  );
}
