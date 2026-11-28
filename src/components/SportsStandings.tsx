import type { SportsStanding } from '../game/types';

export function SportsStandings({ standings, winnerIds, sidebar = false }: { standings: SportsStanding[]; winnerIds?: number[]; sidebar?: boolean }) {
  return <div aria-label="11-player standings" className={`mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-left text-[10px] sm:grid-cols-3 ${sidebar ? 'lg:mt-0 lg:grid-cols-1' : ''}`}>
    {standings.map((entry, index) => <div key={entry.id}
      className={`flex min-w-0 items-center gap-1 rounded border px-1.5 py-1 ${entry.isPlayer ? 'border-cyan-300/60 bg-cyan-400/10' : 'border-white/10'}`}>
      <span className="text-slate-400">{index > 0 && standings[index - 1].score === entry.score ? '=' : index + 1}</span>
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: entry.color }} />
      <span className="min-w-0 flex-1 truncate text-white" title={`${entry.name} · ${entry.progress}`}>{entry.name}{winnerIds?.includes(entry.id) ? ' ★' : ''}<span className="block text-[8px] text-slate-400">{entry.progress}</span></span>
      <strong className="font-mono text-amber-200">{entry.score}</strong>
    </div>)}
  </div>;
}
