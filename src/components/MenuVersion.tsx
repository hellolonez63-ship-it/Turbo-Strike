import { version } from '../../package.json';

/** Keep build identification out of gameplay and post-match results. */
export function MenuVersion({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      aria-label={`Game version ${version}`}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-110 select-none pb-[max(0.5rem,env(safe-area-inset-bottom))] text-center font-mono text-[11px] tracking-widest text-slate-300 max-[760px]:bottom-[72px]"
    >
      <span className="rounded bg-slate-950/80 px-2 py-1">v{version}</span>
    </div>
  );
}
