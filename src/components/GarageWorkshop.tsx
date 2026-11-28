import { useEffect, useMemo, useState } from 'react';
import { Check, Coins, LockKeyhole, ShoppingBag, Sparkles, Wrench, Zap } from 'lucide-react';
import { CAR_CATALOG, type CarModelInfo } from '../game/carModels';
import { GOAL_EXPLOSIONS, WHEEL_STYLES, type GarageSave } from '../game/garageCatalog';
import type { CarModelId } from '../game/types';
import { renderGarageCarPhotos } from '../game/carPhotoStudio';
import { renderGarageWheelPhotos } from '../game/wheelPhotoStudio';

type Category = 'body' | 'wheel' | 'explosion';
type Tab = 'body' | 'wheel' | 'explosion';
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

export function GarageWorkshop({ save, mode = 'garage', onBuy, onEquipBody, onEquipWheel, onEquipExplosion, onPreviewBody }: {
  save: GarageSave;
  mode?: 'garage' | 'shop';
  onBuy: (category: Category, id: string, price: number) => boolean;
  onEquipBody: (id: CarModelId) => void;
  onEquipWheel: (id: string) => void;
  onEquipExplosion: (id: string) => void;
  onPreviewBody: (id: CarModelId) => void;
}) {
  const [tab, setTab] = useState<Tab>('body');
  const [selectedKey, setSelectedKey] = useState('');
  const [bodyPhotos, setBodyPhotos] = useState<Record<string, string>>({});
  const [wheelPhotos, setWheelPhotos] = useState<Record<string, string>>({});
  useEffect(() => {
    setBodyPhotos({});
    return renderGarageCarPhotos(CAR_CATALOG.map((body) => body.id), save.equippedWheel, (id, dataUrl) => {
      setBodyPhotos((current) => ({ ...current, [id]: dataUrl }));
    });
  }, [save.equippedWheel]);
  useEffect(() => {
    setWheelPhotos({});
    return renderGarageWheelPhotos(WHEEL_STYLES.map((wheel) => wheel.id), (id, dataUrl) => {
      setWheelPhotos((current) => ({ ...current, [id]: dataUrl }));
    });
  }, []);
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

  const items = allItems.filter((item) => item.category === tab && (mode === 'shop' ? !item.owned : item.owned));
  const activeItem = items.find((item) => `${item.category}:${item.id}` === selectedKey) ?? items[0];
  const counts: Record<Tab, string> = {
    body: mode === 'shop' ? `${allItems.filter((item) => item.category === 'body' && !item.owned).length} FOR SALE` : `${allItems.filter((item) => item.category === 'body' && item.owned).length} OWNED`,
    wheel: mode === 'shop' ? `${allItems.filter((item) => item.category === 'wheel' && !item.owned).length} FOR SALE` : `${allItems.filter((item) => item.category === 'wheel' && item.owned).length} OWNED`,
    explosion: mode === 'shop' ? `${allItems.filter((item) => item.category === 'explosion' && !item.owned).length} FOR SALE` : `${allItems.filter((item) => item.category === 'explosion' && item.owned).length} OWNED`,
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

  return <section className={`garage-workshop ${mode === 'shop' ? 'garage-shop-screen' : ''}`} aria-label={mode === 'shop' ? 'Full-screen item shop' : 'Garage inventory'}>
    <header className="garage-workshop-head">
      <div>
        <span className="garage-eyebrow">TURBO STRIKE · {mode === 'shop' ? 'LIVE MARKETPLACE' : 'CUSTOMIZATION BAY'}</span>
        <h2>{mode === 'shop' ? <>TURBO <i>SHOP</i></> : <>GARAGE <i>WORKSHOP</i></>}</h2>
        <p>{mode === 'shop' ? '3D VEHICLES · LIVE COSMETIC PREVIEWS · DEVICE-SAVED CREDITS' : 'YOUR INVENTORY · EQUIPPED ITEMS APPLY IN MATCH'}</p>
      </div>
      <div className="garage-wallet" aria-label={`${save.credits} credits available`}>
        <span><Coins size={15} /> WALLET</span>
        <strong>{save.credits.toLocaleString()} <small>CR</small></strong>
      </div>
    </header>

    <nav className="garage-tabs" aria-label={mode === 'shop' ? 'Shop categories' : 'Garage inventory categories'}>
      {([
        ['body', 'BODIES', Wrench],
        ['wheel', 'WHEELS', Zap],
        ['explosion', 'GOAL FX', Sparkles],
      ] as const).map(([id, label, Icon]) => <button
        key={id} type="button" aria-pressed={tab === id}
        onClick={() => { setTab(id); setSelectedKey(''); }}>
        <Icon size={14} /><span>{label}</span><small>{counts[id]}</small>
      </button>)}
    </nav>

    {mode === 'shop' && <div className="garage-shop-banner"><ShoppingBag size={14} /> BROWSE FULL 3D RENDERS · EARN +250 CR PER MATCH / +250 FOR A WIN</div>}

    <div className="garage-workshop-content">
      <div className="garage-item-grid" role="list" aria-label={`${tab} catalog`}>
        {items.map((item) => <button
          key={`${item.category}:${item.id}`} type="button" role="listitem"
          aria-pressed={activeItem?.id === item.id && activeItem?.category === item.category}
          className={`garage-item-card ${activeItem?.id === item.id && activeItem?.category === item.category ? 'is-selected' : ''} ${item.equipped ? 'is-equipped' : ''}`}
          onClick={() => {
            setSelectedKey(`${item.category}:${item.id}`);
            if (item.category === 'body') onPreviewBody(item.id as CarModelId);
          }}>
          <Artwork item={item} photo={item.category === 'body' ? item.id === 'octane' ? '/cars/octane.webp' : bodyPhotos[item.id] : undefined} wheelPhoto={item.category === 'wheel' ? wheelPhotos[item.id] : undefined} />
          <span className="garage-item-copy"><strong>{item.name}</strong><small>{item.tier}</small></span>
          {item.equipped ? <span className="garage-owned-mark"><Check size={11} /> ON CAR</span>
            : item.owned ? <span className="garage-owned-mark">OWNED</span>
              : <span className="garage-price">{item.price.toLocaleString()} CR</span>}
        </button>)}
        {items.length === 0 && <p className="garage-empty">{mode === 'shop' ? 'Nothing for sale in this category right now.' : 'No owned items in this category yet.'}</p>}
      </div>

      <aside className="garage-item-detail" aria-live="polite">
        {activeItem ? <>
          <div className="garage-detail-art" style={{ '--item-color': activeItem.color } as React.CSSProperties}>
            <Artwork item={activeItem} large photo={activeItem.id === 'octane' ? '/cars/octane.webp' : bodyPhotos[activeItem.id]} wheelPhoto={wheelPhotos[activeItem.id]} />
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
    <footer className="garage-workshop-foot"><span><b>+250 CR</b> MATCH COMPLETE</span><span><b>+250 BONUS</b> FOR A WIN</span><span>{mode === 'shop' ? 'PURCHASES APPLY TO YOUR GARAGE' : 'YOUR INVENTORY SAVES AUTOMATICALLY'}</span></footer>
  </section>;
}

function Artwork({ item, large = false, photo, wheelPhoto }: { item: StoreItem; large?: boolean; photo?: string; wheelPhoto?: string }) {
  if (item.category === 'body') return photo
    ? <span className={`garage-art-photo ${item.id === 'octane' ? 'garage-art-octane' : ''} ${large ? 'is-large' : ''}`}><img src={photo} alt={`3D studio render of ${item.name}`} loading="lazy" decoding="async" /></span>
    : <span className={`garage-art-photo is-rendering ${large ? 'is-large' : ''}`} role="img" aria-label={`Rendering ${item.name} from the live 3D car model`}><small>LIVE 3D RENDER</small><i /></span>;
  if (item.category === 'wheel') return wheelPhoto
    ? <span className={`garage-art-photo garage-art-wheel-photo ${large ? 'is-large' : ''}`}><img src={wheelPhoto} alt={`3D studio photograph of ${item.name} wheel`} loading="lazy" decoding="async" /></span>
    : <span className={`garage-art-photo garage-art-wheel-photo is-rendering ${large ? 'is-large' : ''}`} role="img" aria-label={`Rendering ${item.name} from the actual 3D wheel model`}><small>3D WHEEL RENDER</small><i /></span>;
  return <span className={`garage-art garage-art-explosion ${large ? 'is-large' : ''}`} style={{ '--item-color': item.color } as React.CSSProperties} aria-hidden="true"><i /><i /><i /><b /></span>;
}
