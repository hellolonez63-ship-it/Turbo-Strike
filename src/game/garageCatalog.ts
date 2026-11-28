export type GoalExplosionStyle = {
  id: string;
  name: string;
  tier: 'RARE' | 'EPIC' | 'LEGENDARY' | 'BLACK MARKET';
  price: number;
  primary: number;
  secondary: number;
  pattern: number;
};

const explosionThemes = [
  ['NOVA BLOOM', 'LEGENDARY', 0x44dfff, 0xb06cff],
  ['SOLAR FLARE', 'EPIC', 0xff8b28, 0xffdf62],
  ['VOID RIFT', 'BLACK MARKET', 0x8d51ff, 0x27f1db],
  ['DRAGONFIRE', 'LEGENDARY', 0xff443d, 0xffcb4f],
  ['FROST GIANT', 'EPIC', 0x8ceaff, 0xf5ffff],
  ['PRISM BREAK', 'BLACK MARKET', 0xff42c8, 0x42e6ff],
  ['STARFORGE', 'LEGENDARY', 0xffd56a, 0xff7249],
  ['TIDAL WAVE', 'EPIC', 0x12d8e8, 0x3274ff],
  ['DARK MATTER', 'BLACK MARKET', 0x642dff, 0x10152a],
  ['THUNDERLORD', 'LEGENDARY', 0xf6ff37, 0x44a8ff],
  ['BLOSSOM BURST', 'EPIC', 0xff7fb4, 0xc46cff],
  ['CHROMA STORM', 'BLACK MARKET', 0x55ffbb, 0xff4fbc],
  ['COMET CRASH', 'LEGENDARY', 0x63a9ff, 0xf6f8ff],
  ['INFERNO RING', 'EPIC', 0xff552f, 0xffad29],
  ['SINGULARITY', 'BLACK MARKET', 0x5444ff, 0x09f0c6],
  ['NEON PHOENIX', 'LEGENDARY', 0xff4a8c, 0xffc646],
  ['GLACIER SPIKE', 'EPIC', 0x4bbcff, 0xa7fffa],
  ['GALAXY EATER', 'BLACK MARKET', 0x9a5bff, 0x308aff],
  ['EMERALD EMPRESS', 'LEGENDARY', 0x31ff9a, 0xd7ff71],
  ['RUBY REACTOR', 'EPIC', 0xff315c, 0xffa13c],
  ['GOLDEN HOUR', 'LEGENDARY', 0xffc64d, 0xfff4aa],
  ['HYPERDRIVE', 'BLACK MARKET', 0x26f4ff, 0x2470ff],
  ['PETAL PARADE', 'EPIC', 0xff87d0, 0xffd177],
  ['QUANTUM BLOOM', 'LEGENDARY', 0x9effff, 0x66ff86],
  ['CROWN OF CHAOS', 'BLACK MARKET', 0xff3f78, 0x8046ff],
] as const;

export const GOAL_EXPLOSIONS: GoalExplosionStyle[] = explosionThemes.map(
  ([name, tier, primary, secondary], index) => ({
    id: `goal-${String(index + 1).padStart(2, '0')}`,
    name,
    tier,
    price: index < 3 ? 0 : tier === 'EPIC' ? 900 : tier === 'LEGENDARY' ? 1600 : 2600,
    primary,
    secondary,
    pattern: index,
  }),
);

export type WheelStyle = {
  id: string;
  name: string;
  tier: 'STARTER' | 'RARE' | 'EPIC' | 'LEGENDARY';
  price: number;
  spokes: number;
  metalColor: number;
  glowColor: number;
  motif: number;
};

const wheelMotifs = [
  'TURBINE', 'SPLIT-SIX', 'STARFORGED', 'AERO DISC', 'VORTEX',
  'HYPER MESH', 'NOVA SPOKE', 'RALLY BEADLOCK', 'ORBITAL', 'RADIANT',
] as const;
const wheelFinishes = [
  ['CHROME', 0xdde9f5, 0x8defff],
  ['ARCTIC', 0xc5f5ff, 0x34eaff],
  ['SOLAR', 0xffc15b, 0xff7d37],
  ['VOLT', 0xd5ff3f, 0x84ff45],
  ['AMETHYST', 0xbd8bff, 0x9d54ff],
  ['CRIMSON', 0xff657e, 0xff315d],
  ['OBSIDIAN', 0x65788c, 0x64dcff],
] as const;
const spokeCounts = [5, 6, 7, 8, 10, 12, 14] as const;

export const WHEEL_STYLES: WheelStyle[] = Array.from({ length: 62 }, (_, index) => {
  const finish = wheelFinishes[Math.floor(index / wheelMotifs.length) % wheelFinishes.length];
  const motif = index % wheelMotifs.length;
  const tier: WheelStyle['tier'] = index < 4 ? 'STARTER' : index % 9 === 0 ? 'LEGENDARY' : index % 3 === 0 ? 'EPIC' : 'RARE';
  return {
    id: `wheel-${String(index + 1).padStart(2, '0')}`,
    name: `${finish[0]} ${wheelMotifs[motif]}`,
    tier,
    price: index < 4 ? 0 : tier === 'RARE' ? 350 : tier === 'EPIC' ? 700 : 1250,
    spokes: spokeCounts[index % spokeCounts.length],
    metalColor: finish[1],
    glowColor: finish[2],
    motif,
  };
});

export type GarageSave = {
  credits: number;
  ownedBodies: string[];
  ownedWheels: string[];
  ownedExplosions: string[];
  equippedBody: string;
  equippedWheel: string;
  equippedExplosion: string;
};

export const GARAGE_SAVE_KEY = 'turbo-strike-garage-v3';
export const LEGACY_GARAGE_SAVE_KEY = 'turbo-strike-garage-v2';
export const STARTER_CREDITS = 1_000_000;
export const STARTER_WHEELS = WHEEL_STYLES.filter((wheel) => wheel.price === 0).map((wheel) => wheel.id);
export const STARTER_EXPLOSIONS = GOAL_EXPLOSIONS.filter((item) => item.price === 0).map((item) => item.id);

export function createStarterGarageSave(): GarageSave {
  return {
    credits: STARTER_CREDITS,
    ownedBodies: [],
    ownedWheels: STARTER_WHEELS,
    ownedExplosions: STARTER_EXPLOSIONS,
    equippedBody: 'apex_gt',
    equippedWheel: STARTER_WHEELS[0] ?? 'wheel-01',
    equippedExplosion: STARTER_EXPLOSIONS[0] ?? 'goal-01',
  };
}

export function loadGarageSave(): GarageSave {
  const starter = createStarterGarageSave();
  try {
    const currentRaw = localStorage.getItem(GARAGE_SAVE_KEY);
    const migratingLegacySave = !currentRaw;
    const raw = currentRaw ?? localStorage.getItem(LEGACY_GARAGE_SAVE_KEY);
    if (!raw) return starter;
    const saved = JSON.parse(raw) as Partial<GarageSave>;
    const savedCredits = Number.isFinite(saved.credits) ? Math.max(0, Math.floor(saved.credits!)) : starter.credits;
    return {
      credits: migratingLegacySave ? Math.max(STARTER_CREDITS, savedCredits) : savedCredits,
      ownedBodies: Array.isArray(saved.ownedBodies) ? saved.ownedBodies.filter((id): id is string => typeof id === 'string') : [],
      ownedWheels: Array.isArray(saved.ownedWheels) ? [...new Set([...STARTER_WHEELS, ...saved.ownedWheels.filter((id): id is string => typeof id === 'string')])] : STARTER_WHEELS,
      ownedExplosions: Array.isArray(saved.ownedExplosions) ? [...new Set([...STARTER_EXPLOSIONS, ...saved.ownedExplosions.filter((id): id is string => typeof id === 'string')])] : STARTER_EXPLOSIONS,
      equippedBody: typeof saved.equippedBody === 'string' ? saved.equippedBody : starter.equippedBody,
      equippedWheel: typeof saved.equippedWheel === 'string' ? saved.equippedWheel : starter.equippedWheel,
      equippedExplosion: typeof saved.equippedExplosion === 'string' ? saved.equippedExplosion : starter.equippedExplosion,
    };
  } catch {
    return starter;
  }
}
