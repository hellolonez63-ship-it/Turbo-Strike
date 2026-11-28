import { useMemo, useState } from 'react';
import { Check, Coins, LockKeyhole, ShoppingBag, Sparkles, Wrench, Zap } from 'lucide-react';
import { CAR_CATALOG, type CarModelInfo } from '../game/carModels';
import { GOAL_EXPLOSIONS, WHEEL_STYLES, type GarageSave } from '../game/garageCatalog';
import type { CarModelId } from '../game/types';

type Category = 'body' | 'wheel' | 'explosion';
type Tab = 'body' | 'wheel' | 'explosion' | 'shop';
type StoreItem = {
  id: string;
  category: Category;
  name: string;
  subtitle: string;
  tier: string;
  price: number;
  color: string;
  equipped: boolean;
  owned: boolean;
  body?: CarModelInfo;
};

export function GarageWorkshop({ save, onBuy, onEquipBody, onEquipWheel, onEquipExplosion }: {
  save: GarageSave;
  onBuy: (category: Category, id: string, price: number) => boolean;
  onEquipBody: (id: CarModelId) => void;
  onEquipWheel: (id: string) => void;
  onEquipExplosion: (id: string) => void;
}) {
  const [tab, setTab] = useState<Tab>('body');
  const [selectedKey, setSelectedKey] = useState('');
  const ownedBodies = new Set(save.ownedBodies);
  const ownedWheels = new Set(save.ownedWheels);
  const ownedExplosions = new Set(save.ownedExplosions);
  const allItems = useMemo<StoreItem[]>(() => [
    ...CAR_CATALOG.map((body) => ({
      id: body.id, category: 'body' as const, name: body.name,
      subtitle: body.subtitle, tier: body.tag,
      price: body.shopPrice ?? 0, color: '#79dcff',
      equipped: save.equippedBody === body.id,
      owned: (body.shopPrice ?? 0) === 0 || ownedBodies.has(body.id), body,
    })),
    ...WHEEL_STYLES.map((wheel) => ({
      id: wheel.id, category: 'wheel' as const, name: wheel.name,
      subtitle: `${wheel.spokes}-spoke forged alloy · animated wheel rotation`,
      tier: wheel.tier, price: wheel.price, color: `#${wheel.glowColor.toString(16).padStart(6, '0')}`,
      equipped: save.equippedWheel === wheel.id, owned: wheel.price === 0 || ownedWheels.has(wheel.id),
    })),
    ...GOAL_EXPLOSIONS.map((fx) => ({
      id: fx.id, category: 'explosion' as const, name: fx.name,
      subtitle: 'Custom goal detonation · chromatic shockwave + particle pattern',
      tier: fx.tier, price: fx.price, color: `#${fx.primary.toString(16).padStart(6, '0')}`,
      equipped: save.equippedExplosion === fx.id,
      owned: fx.price === 0 || ownedExplosions.has(fx.id),
    })),
  ], [save.equippedBody, save.equippedWheel, save.equippedExplosion, save.ownedBodies, save.ownedWheels, save.ownedExplosions, ownedBodies, ownedWheels, ownedExplosions]);

  const items = tab === 'shop'
    ? allItems.filter((item) => item.price > 0 && !item.owned)
    : allItems.filter((item) => item.category === tab);
  const activeItem = items.find((item) => `${item.category}:${item.id}` === selectedKey) ?? items[0];
  const counts: Record<Tab, string> = {
    body: `${CAR_CATALOG.length} BODIES`,
    wheel: `${WHEEL_STYLES.length} DESIGNS`,
    explosion: `${GOAL_EXPLOSIONS.length} FX`,
    shop: `${allItems.filter((item) => item.price > 0 && !item.owned).length} AVAILABLE`,
  };

  const equip = (item: StoreItem) => {
    if (item.category === 'body') onEquipBody(item.id as CarModelId);
    else if (item.category === 'wheel') onEquipWheel(item.id);
    else onEquipExplosion(item.id);
  };
  const activate = (item: StoreItem) => {
    if (item.owned) { equip(item); return; }
    if (save.credits < item.price) return;
    if (onBuy(item.category, item.id, item.price)) {
      if (item.category === 'body') onEquipBody(item.id as CarModelId);
      else if (item.category === 'wheel') onEquipWheel(item.id);
      else onEquipExplosion(item.id);
    }
  };
  const selectedOwned = activeItem?.owned ?? false;
  const canAfford = (activeItem?.price ?? 0) <= save.credits;

  return <section className="garage-workshop" aria-label="Garage workshop and item shop">
    <header className="garage-workshop-head">
      <div>
        <span className="garage-eyebrow">TURBO STRIKE · CUSTOMIZATION BAY</span>
        <h2>GARAGE <i>WORKSHOP</i></h2>
        <p>BUILD YOUR LOADOUT · COSMETICS APPLY IN MATCH</p>
      </div>
      <div className="garage-wallet" aria-label={`${save.credits} credits available`}>
        <span><Coins size={15} /> WALLET</span>
        <strong>{save.credits.toLocaleString()} <small>CR</small></strong>
      </div>
    </header>

    <nav className="garage-tabs" aria-label="Garage inventory categories">
      {([
        ['body', 'BODY', Wrench],
        ['wheel', 'WHEELS', Zap],
        ['explosion', 'GOAL FX', Sparkles],
        ['shop', 'SHOP', ShoppingBag],
      ] as const).map(([id, label, Icon]) => <button
        key={id} type="button" aria-pressed={tab === id}
        onClick={() => { setTab(id); setSelectedKey(''); }}>
        <Icon size={14} /><span>{label}</span><small>{counts[id]}</small>
      </button>)}
    </nav>

    {tab === 'shop' && <div className="garage-shop-banner"><ShoppingBag size={14} /> EARN CREDITS AFTER MATCHES · PURCHASES ARE SAVED ON THIS DEVICE</div>}

    <div className="garage-workshop-content">
      <div className="garage-item-grid" role="list" aria-label={`${tab} catalog`}>
        {items.map((item, index) => <button
          key={`${item.category}:${item.id}`} type="button" role="listitem"
          aria-pressed={activeItem?.id === item.id && activeItem.category === item.category}
          className={`garage-item-card ${activeItem?.id === item.id && activeItem.category === item.category ? 'is-selected' : ''} ${item.equipped ? 'is-equipped' : ''}`}
          onClick={() => setSelectedKey(`${item.category}:${item.id}`)}>
          <Artwork item={item} index={index} />
          <span className="garage-item-copy"><strong>{item.name}</strong><small>{item.tier}</small></span>
          {item.equipped ? <span className="garage-owned-mark"><Check size={11} /> ON CAR</span>
            : item.owned ? <span className="garage-owned-mark">OWNED</span>
              : <span className="garage-price">{item.price.toLocaleString()} CR</span>}
        </button>)}
        {items.length === 0 && <p className="garage-empty">Everything in this section is yours. Nice work, driver.</p>}
      </div>

      <aside className="garage-item-detail" aria-live="polite">
        {activeItem ? <>
          <div className="garage-detail-art" style={{ '--item-color': activeItem.color } as React.CSSProperties}>
            <Artwork item={activeItem} index={0} large />
            <span>{activeItem.category === 'body' ? 'BODY PREVIEW' : activeItem.category === 'wheel' ? 'RIM PREVIEW' : 'EFFECT PREVIEW'}</span>
          </div>
          <div className="garage-detail-copy">
            <small>{activeItem.tier} · {activeItem.category.toUpperCase()}</small>
            <h3>{activeItem.name}</h3>
            <p>{activeItem.subtitle}</p>
          </div>
          <div className="garage-detail-stat"><span>OWNERSHIP</span><strong>{selectedOwned ? activeItem.equipped ? 'EQUIPPED' : 'IN INVENTORY' : 'SHOP ITEM'}</strong></div>
          {activeItem.price > 0 && <div className="garage-detail-stat"><span>PRICE</span><strong><Coins size={14} /> {activeItem.price.toLocaleString()} CR</strong></div>}
          <button className={`garage-action ${!selectedOwned && !canAfford ? 'is-disabled' : ''}`} type="button" disabled={!selectedOwned && !canAfford} onClick={() => activate(activeItem)}>
            {activeItem.equipped ? <><Check size={16} /> EQUIPPED</> : selectedOwned ? <><Wrench size={16} /> EQUIP ITEM</> : canAfford ? <><Coins size={16} /> BUY FOR {activeItem.price.toLocaleString()} CR</> : <><LockKeyhole size={16} /> NEED {(activeItem.price - save.credits).toLocaleString()} MORE CR</>}
          </button>
          <div className="garage-detail-foot"><Sparkles size={12} /> {activeItem.category === 'explosion' ? 'Equip a goal effect to change your next match celebration.' : activeItem.category === 'wheel' ? 'Wheel design appears on your car in the garage and on the field.' : 'Body geometry updates your live 3D showroom and player car.'}</div>
        </> : <div className="garage-empty">No items in this category yet.</div>}
      </aside>
    </div>
    <footer className="garage-workshop-foot"><span><b>+250 CR</b> MATCH COMPLETE</span><span><b>+250 BONUS</b> FOR A WIN</span><span>YOUR INVENTORY SAVES AUTOMATICALLY</span></footer>
  </section>;
}

function Artwork({ item, index, large = false }: { item: StoreItem; index: number; large?: boolean }) {
  if (item.category === 'body') return <span className={`garage-art garage-art-car ${large ? 'is-large' : ''}`} style={{ '--item-color': item.color, '--art-tilt': `${(index % 5 - 2) * 2}deg` } as React.CSSProperties} aria-hidden="true">
    <svg viewBox="0 0 120 66" fill="none"><path d="M10 43 17 34l15-4 12-15 28-3 17 16 15 4 7 11-3 8H13z" fill="currentColor" fillOpacity=".25" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/><path d="m48 17-8 12h38L66 14m-47 20 83 0m-83 9h87M26 52a8 8 0 1 0 16 0 8 8 0 0 0-16 0Zm49 0a8 8 0 1 0 16 0 8 8 0 0 0-16 0Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="M51 18h13l9 10H43z" fill="currentColor" fillOpacity=".42"/></svg>
  </span>;
  if (item.category === 'wheel') return <span className={`garage-art garage-art-wheel ${large ? 'is-large' : ''}`} style={{ '--item-color': item.color, '--art-tilt': `${(index % 8) * 2}deg` } as React.CSSProperties} aria-hidden="true"><i /><i /><i /><i /><b /></span>;
  return <span className={`garage-art garage-art-explosion ${large ? 'is-large' : ''}`} style={{ '--item-color': item.color } as React.CSSProperties} aria-hidden="true"><i /><i /><i /><b /></span>;
}
