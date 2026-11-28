import { DIFFICULTIES, DIFFICULTY_ORDER, type AiDifficulty } from '../game/difficulty';

export function DifficultySelector({ value, onChange }: { value: AiDifficulty; onChange: (value: AiDifficulty) => void }) {
  return <section role="group" aria-label="AI difficulty" className="rounded-lg border border-violet-300/25 bg-violet-950/20 p-3">
    <h3 className="mb-2 text-[10px] font-bold tracking-[0.18em] text-violet-200 uppercase">AI Difficulty · Every Mode</h3>
    <div className="grid grid-cols-4 gap-2">
      {DIFFICULTY_ORDER.map((level) => <button key={level} type="button" aria-pressed={value === level} onClick={() => onChange(level)}
        className={`cursor-pointer rounded-md border px-1 py-2 text-xs font-bold transition-colors ${value === level ? 'border-violet-300 bg-violet-500/30 text-white' : 'border-white/15 bg-slate-950/60 text-slate-300 hover:border-violet-300/60 hover:text-white'}`}>
        {DIFFICULTIES[level].label}
      </button>)}
    </div>
    <p role="status" className="mt-2 text-[11px] leading-relaxed text-violet-100">{DIFFICULTIES[value].description}</p>
    <p className="mt-1 text-[10px] text-slate-400">Applies to all AI rivals and teammates in every arena and format. Solo Bowling has no AI. Your controls, scoring and ball physics stay the same.</p>
  </section>;
}
