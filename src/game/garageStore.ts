import { CAR_CATALOG } from './carModels';
import { GOAL_EXPLOSIONS, WHEEL_STYLES, type GarageSave } from './garageCatalog';

export type GarageCosmeticCategory = 'body' | 'wheel' | 'explosion';

/** Pure purchase transaction. Prices are looked up in trusted catalogs, never taken from UI state. */
export function purchaseGarageItem(
  current: GarageSave,
  category: GarageCosmeticCategory,
  id: string,
  displayedPrice?: number,
): GarageSave | null {
  const body = category === 'body' ? CAR_CATALOG.find((item) => item.id === id && (item.shopPrice ?? 0) > 0) : undefined;
  const wheel = category === 'wheel' ? WHEEL_STYLES.find((item) => item.id === id && item.price > 0) : undefined;
  const explosion = category === 'explosion' ? GOAL_EXPLOSIONS.find((item) => item.id === id && item.price > 0) : undefined;
  const price = body?.shopPrice ?? wheel?.price ?? explosion?.price;
  if (price === undefined || (displayedPrice !== undefined && displayedPrice !== price) || current.credits < price) return null;
  const owned = category === 'body' ? current.ownedBodies : category === 'wheel' ? current.ownedWheels : current.ownedExplosions;
  if (owned.includes(id)) return null;
  const next: GarageSave = { ...current, credits: current.credits - price };
  if (category === 'body') next.ownedBodies = [...current.ownedBodies, id];
  else if (category === 'wheel') next.ownedWheels = [...current.ownedWheels, id];
  else next.ownedExplosions = [...current.ownedExplosions, id];
  return next;
}
