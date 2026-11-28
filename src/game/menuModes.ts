import { MYSTERY_MODES } from "./mysteryModes";
import type { ArenaMode } from "./types";

export const ARENA_MODES: Array<{
  id: ArenaMode;
  name: string;
  sub: string;
  tag: string;
  activeClass: string;
  tagActiveClass: string;
}> = [
  {
    id: "normal",
    name: "STANDARD",
    sub: "Classic 3D Arena with spring-mass net physics",
    tag: "CLASSIC",
    activeClass: "border-sky-400 bg-sky-500/20 text-white",
    tagActiveClass: "bg-sky-500/25 text-sky-200",
  },
  {
    id: "superfast",
    name: "SUPERFAST BALL",
    sub: "Unlimited +1000 KPH/hit + Lucky x2 to x20",
    tag: "NO LIMIT",
    activeClass: "border-amber-400 bg-amber-500/20 text-white",
    tagActiveClass: "bg-amber-500/30 text-amber-200",
  },
  {
    id: "closing",
    name: "CLOSING GOAL",
    sub: "Huge goals get more covered after every goal",
    tag: "MEGA GOAL",
    activeClass: "border-purple-400 bg-purple-500/20 text-white",
    tagActiveClass: "bg-purple-500/30 text-purple-200",
  },
  {
    id: "giant",
    name: "GIANT BALL",
    sub: "Huge goals + ball grows bigger after every goal",
    tag: "MEGA GOAL",
    activeClass: "border-emerald-400 bg-emerald-500/20 text-white",
    tagActiveClass: "bg-emerald-500/30 text-emerald-200",
  },
  {
    id: "supergiant",
    name: "SUPER GIANT BALL",
    sub: "Superfast +1000 KPH/hit & Lucky x2–x20 + ball grows every goal (no limit)",
    tag: "NO LIMIT",
    activeClass: "border-rose-400 bg-rose-500/20 text-white",
    tagActiveClass: "bg-rose-500/30 text-rose-200",
  },
  {
    id: "tower",
    name: "GOAL TOWER",
    sub: "50 giant goals · 6-unit barriers · 1,494 roof · ∞ boost & super flight",
    tag: "50 STACK",
    activeClass: "border-fuchsia-400 bg-fuchsia-500/20 text-white",
    tagActiveClass: "bg-fuchsia-500/30 text-fuchsia-200",
  },
  {
    id: "hoops",
    name: "HOOPS",
    sub: "Elevated basketball hoops, steel rims & glass backboards",
    tag: "BASKETBALL",
    activeClass: "border-orange-400 bg-orange-500/20 text-white",
    tagActiveClass: "bg-orange-500/30 text-orange-200",
  },
  {
    id: "hoops_tower",
    name: "HOOPS TOWER",
    sub: "50 stacked basketball hoops · 1,494 roof · ∞ boost & super flight",
    tag: "50 HOOPS",
    activeClass: "border-amber-300 bg-amber-500/20 text-white",
    tagActiveClass: "bg-amber-500/30 text-amber-200",
  },
  {
    id: "superfast_hoops",
    name: "SUPERFAST HOOPS",
    sub: "Basketball hoops + +1000 KPH/hit & Lucky x2–x20 (no limit)",
    tag: "HOOPS X",
    activeClass: "border-orange-300 bg-orange-500/25 text-white",
    tagActiveClass: "bg-orange-500/35 text-orange-200",
  },
  {
    id: "quad_chaos",
    name: "QUAD MUTATION",
    sub: "Superfast + Giant Ball + ∞ Boost/Flight + Goal & Arena grow every goal",
    tag: "4 MUTATIONS",
    activeClass: "border-lime-400 bg-lime-500/20 text-white",
    tagActiveClass: "bg-lime-500/30 text-lime-200",
  },
  {
    id: "hyper_pinball",
    name: "SUPERNOVA PINBALL",
    sub: "Low-gravity + 6 neon pinball bumpers + hyper-bouncy walls + auto overdrive",
    tag: "COSMIC",
    activeClass: "border-cyan-300 bg-cyan-500/20 text-white",
    tagActiveClass: "bg-cyan-500/30 text-cyan-200",
  },
  ...MYSTERY_MODES.map((id, i) => ({
    id,
    name: `MYSTERY ${i + 1}`,
    sub: "Secret rules revealed when you play · 1v1, 2v2 & all team sizes · Event-driven Drive balls",
    tag: "SURPRISE",
    activeClass: "border-violet-300 bg-violet-500/25 text-white",
    tagActiveClass: "bg-violet-500/35 text-violet-200",
  })),
  {
    id: "car_bowling",
    name: "CAR BOWLING",
    sub: "Solo or 11-player FFA · Separate lanes · 10 frames · Drive 3D balls",
    tag: "TEN-PIN",
    activeClass: "border-amber-300 bg-amber-500/20 text-white",
    tagActiveClass: "bg-amber-500/30 text-amber-200",
  },
  {
    id: "volleycar",
    name: "VOLLEYCAR",
    sub: "1v1 or 11-player FFA · Defend your sector · First to 11, win by 2 · Drive 3D balls",
    tag: "AIR RALLY",
    activeClass: "border-cyan-300 bg-cyan-500/20 text-white",
    tagActiveClass: "bg-cyan-500/30 text-cyan-200",
  },
  {
    id: "car_tennis",
    name: "CAR TENNIS",
    sub: "ONE shared court · 1v1 to 11v11 · One bounce · Drive balls after points",
    tag: "TEAM TENNIS",
    activeClass: "border-lime-300 bg-lime-500/20 text-white",
    tagActiveClass: "bg-lime-500/30 text-lime-200",
  },
  {
    id: "car_baseball",
    name: "CAR BASEBALL",
    sub: "You + 10 AIs · 11 PRIVATE fields · Time your swing · 12 pitches · Drive balls after plays",
    tag: "BATTING",
    activeClass: "border-red-300 bg-red-500/20 text-white",
    tagActiveClass: "bg-red-500/30 text-red-200",
  },
  {
    id: "gocar",
    name: "GOCAR (GOLF + CAR)",
    sub: "20 progressive holes · Own course per AI · Unique AI ball models · Full barriers",
    tag: "20 HOLES",
    activeClass: "border-emerald-400 bg-emerald-500/25 text-white",
    tagActiveClass: "bg-emerald-500/35 text-emerald-200",
  },
];
