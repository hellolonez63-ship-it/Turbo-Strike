import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Flag,
  Gauge,
  Settings2,
  Shield,
  Sparkles,
  Trophy,
  Volleyball,
  Zap,
} from "lucide-react";
import type { ArenaMode } from "../game/types";
import { CAR_CATALOG } from "../game/carModels";

export type MenuPage =
  | "home"
  | "play"
  | "extra"
  | "garage"
  | "shop"
  | "options"
  | "balls"
  | "setup";
export type ModeCategory = "all" | "sports" | "mystery" | "mutators";
export interface MenuArena {
  id: ArenaMode;
  name: string;
  sub: string;
  tag: string;
}
interface Props {
  page: MenuPage;
  onNavigate: (page: MenuPage) => void;
  onChoose: (mode: ArenaMode) => void;
  onCategory: (category: ModeCategory) => void;
  category: ModeCategory;
  arenas: MenuArena[];
  carName: string;
  playerName: string;
  modeName: string;
  teamSize: string;
  difficulty: string;
  ready: boolean;
  error: string | null;
  result: boolean;
  onPlay: () => void;
  onPrivateMatch: () => void;
  children: ReactNode;
}

const titles: Record<MenuPage, string> = {
  home: "Home",
  play: "Play",
  extra: "Extra modes",
  garage: "Garage",
  shop: "Shop",
  options: "Options",
  balls: "Ball collection",
  setup: "Match setup",
};
const sports = new Set<ArenaMode>([
  "hoops",
  "hoops_tower",
  "superfast_hoops",
  "pinch_challenge",
  "car_bowling",
  "volleycar",
  "car_tennis",
  "car_baseball",
  "gocar",
]);
export function menuArenaCategory(id: ArenaMode): ModeCategory {
  return sports.has(id)
    ? "sports"
    : id.startsWith("mystery_")
      ? "mystery"
      : "mutators";
}
export function menuArenaImage(id: ArenaMode): string {
  return `/assets/menu/${id === "gocar" ? "gocar" : id.startsWith("mystery_") || ["hyper_pinball", "quad_chaos"].includes(id) ? "mystery" : sports.has(id) ? "sports" : "soccar"}.jpg`;
}

export function MainMenu(p: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const back = () =>
    p.onNavigate(
      p.page === "setup" ? "play" : p.page === "extra" ? "play" : "home",
    );
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [p.page]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        p.page === "home" ||
        (event.target as HTMLElement)?.matches("input, textarea, select")
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      p.onNavigate(p.page === "setup" || p.page === "extra" ? "play" : "home");
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [p.page, p.onNavigate]);
  const chooseCategory = (category: ModeCategory) => {
    p.onCategory(category);
    p.onNavigate("extra");
  };
  const tiles = [
    {
      title: "SOCCAR",
      sub: "THE ORIGINAL ARENA",
      image: "soccar",
      color: "#36d5ff",
      Icon: Shield,
      action: () => p.onChoose("normal"),
    },
    {
      title: "GOCAR",
      sub: "20 HOLES. FULL THROTTLE.",
      image: "gocar",
      color: "#b3ed4e",
      Icon: Flag,
      action: () => p.onChoose("gocar"),
    },
    {
      title: "CAR SPORTS",
      sub: "A WHOLE NEW BALL GAME",
      image: "sports",
      color: "#ffb252",
      Icon: Trophy,
      action: () => chooseCategory("sports"),
    },
    {
      title: "MYSTERY",
      sub: "EXPECT THE UNEXPECTED",
      image: "mystery",
      color: "#c89aff",
      Icon: Sparkles,
      action: () => chooseCategory("mystery"),
    },
    {
      title: "PRIVATE MATCH",
      sub: "YOUR MODE. YOUR BALLS. YOUR RULES.",
      image: "soccar",
      color: "#79c4ff",
      Icon: Gauge,
      action: p.onPrivateMatch,
    },
    {
      title: "EXTRA MODES",
      sub: "BREAK THE RULES",
      image: "sports",
      color: "#ffca65",
      Icon: Zap,
      action: () => chooseCategory("all"),
    },
  ];
  return (
    <section className={`ts-menu ts-menu--${p.page}`} aria-label="Main menu">
      <header className="ts-menu-brand">
        <div className="ts-brand-mark">
          <Zap size={23} fill="currentColor" />
        </div>
        <button
          type="button"
          onClick={() => p.onNavigate("home")}
          aria-label="Turbo Strike home"
        >
          <strong>
            TURBO<span>STRIKE</span>
          </strong>
          <small>BUILT FOR THE UNEXPECTED</small>
        </button>
      </header>
      <div className="ts-menu-status">
        <span /> LOCAL PLAY <i /> ALL MODES UNLOCKED
      </div>

      {p.page === "home" ? (
        <>
          <div className="ts-home-caption">
            <span>THE ARENA IS YOURS.</span>
            <h1 ref={heading} tabIndex={-1}>
              MAKE YOUR
              <br />
              <em>NEXT MOVE.</em>
            </h1>
          </div>
          <nav className="ts-home-nav" aria-label="Main navigation">
            {(
              [
                ["play", "PLAY", "HIT THE FIELD"],
                ["garage", "GARAGE", "EQUIP YOUR LOADOUT"],
                ["shop", "SHOP", "BROWSE THE WORKSHOP"],
                ["extra", "EXTRA MODES", "BREAK THE RULES"],
                ["balls", "BALL COLLECTION", "POWERED BY YOUR DRIVE"],
                ["options", "OPTIONS", "MAKE IT YOURS"],
              ] as const
            ).map(([page, label, sub], i) => (
              <button
                key={page}
                type="button"
                className={i === 0 ? "is-primary" : ""}
                onClick={() => {
                  if (page === "extra") p.onCategory("all");
                  p.onNavigate(page);
                }}
              >
                <span>
                  <b>{label}</b>
                  <small>{sub}</small>
                </span>
                <ChevronRight size={24} />
              </button>
            ))}
          </nav>
          <div className="ts-showroom-label">
            <span>IN YOUR GARAGE</span>
            <strong>{p.carName}</strong>
            <button type="button" onClick={() => p.onNavigate("garage")}>
              CUSTOMIZE <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="ts-home-ribbon">
            <span>NO LIMITS. JUST BOOST.</span>
            <p>
              {CAR_CATALOG.length} cars <i /> {p.arenas.length} arenas <i />{" "}
              Your rules
            </p>
          </div>
        </>
      ) : (
        <>
          <div className="ts-menu-pagebar">
            <button type="button" className="ts-back" onClick={back}>
              <ArrowLeft size={18} />
              <span>
                {p.page === "extra" || p.page === "setup" ? "PLAY" : "BACK"}
              </span>
            </button>
            <h1 ref={heading} tabIndex={-1}>
              {titles[p.page]}
            </h1>
            <span className="ts-page-description">
              {p.page === "play"
                ? "CHOOSE YOUR NEXT CHALLENGE"
                : p.page === "extra"
                  ? "SAME GARAGE. DIFFERENT RULES."
                  : p.page === "garage"
                    ? "YOUR CAR. YOUR SIGNATURE."
                    : p.page === "shop"
                      ? "BROWSE. BUY. MAKE IT YOURS."
                    : p.page === "setup"
                      ? "SET THE RULES. OWN THE FIELD."
                      : p.page === "balls"
                        ? "A COLLECTION WITHOUT LIMITS"
                        : "FINE-TUNE YOUR EXPERIENCE"}
            </span>
          </div>
          {p.page === "play" && (
            <div className="ts-play-content">
              <div className="ts-play-grid">
                {tiles.map(({ title, sub, image, color, Icon, action }, i) => (
                  <button
                    key={title}
                    type="button"
                    className={`ts-play-tile ts-play-tile--${i}`}
                    style={{ "--tile-color": color } as CSSProperties}
                    onClick={action}
                  >
                    <img src={`/assets/menu/${image}.jpg`} alt="" />
                    <div className="ts-tile-wash" />
                    <span className="ts-tile-top">
                      <Icon size={21} strokeWidth={1.5} />
                      <small>
                        {i === 5 ? `${p.arenas.length - 1} ARENAS` : "VS. AI"}
                      </small>
                    </span>
                    <span className="ts-tile-title">
                      <small>{sub}</small>
                      <strong>{title}</strong>
                    </span>
                    <ArrowUpRight className="ts-tile-arrow" size={25} />
                  </button>
                ))}
              </div>
              <p className="ts-play-note">
                <Shield size={14} /> ALL MATCHES ARE LOCAL AGAINST AI. NO ONLINE
                MATCHMAKING REQUIRED.
              </p>
            </div>
          )}
          {p.page === "extra" && (
            <div className="ts-extra-content">
              <div
                className="ts-mode-tabs"
                role="group"
                aria-label="Filter extra modes"
              >
                {(["all", "sports", "mutators", "mystery"] as const).map(
                  (category) => (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={p.category === category}
                      onClick={() => p.onCategory(category)}
                    >
                      {category === "all"
                        ? "ALL MODES"
                        : category.toUpperCase()}
                    </button>
                  ),
                )}
              </div>
              <div className="ts-extra-grid ts-panel-scroll">
                {p.arenas
                  .filter(
                    (a) =>
                      a.id !== "normal" &&
                      (p.category === "all" ||
                        menuArenaCategory(a.id) === p.category),
                  )
                  .map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className="ts-extra-card"
                      onClick={() => p.onChoose(a.id)}
                    >
                      <img src={menuArenaImage(a.id)} alt="" />
                      <span className="ts-extra-tag">{a.tag}</span>
                      <div>
                        <h2>{a.name}</h2>
                        <p>{a.sub}</p>
                      </div>
                      <ChevronRight size={19} />
                    </button>
                  ))}
              </div>
            </div>
          )}
          {["garage", "setup", "options", "balls"].includes(p.page) && (
            <div
              className={`ts-config-panel ts-panel-scroll ts-config-panel--${p.page}`}
            >
              {p.page === "setup" && (
                <div className="ts-match-summary">
                  <span>SELECTED ARENA</span>
                  <h2>{p.modeName}</h2>
                  <p>
                    {p.teamSize} <i /> {p.difficulty.toUpperCase()} AI <i />{" "}
                    LOCAL MATCH
                  </p>
                  <button
                    type="button"
                    className="ts-change-mode"
                    onClick={() => chooseCategory("all")}
                  >
                    CHANGE MODE <Settings2 size={13} />
                  </button>
                </div>
              )}
              {p.children}
              {p.page === "setup" && (
                <button
                  type="button"
                  className="ts-launch"
                  disabled={!p.ready || !!p.error}
                  onClick={p.onPlay}
                >
                  {p.error
                    ? "3D UNAVAILABLE"
                    : !p.ready
                      ? "LOADING ARENA…"
                      : p.result
                        ? "PLAY AGAIN"
                        : "HIT THE FIELD"}
                  <ChevronRight size={22} />
                </button>
              )}
              {p.error && (
                <p role="alert" className="ts-menu-error">
                  {p.error}
                </p>
              )}
            </div>
          )}
          {p.page === "shop" && <div className="ts-shop-fullscreen">{p.children}</div>}
          {p.page === "garage" && (
            <div className="ts-garage-name">
              <span>CURRENTLY EQUIPPED</span>
              <h2>{p.carName}</h2>
              <button type="button" onClick={() => p.onNavigate("play")}>
                READY TO PLAY <ArrowUpRight size={17} />
              </button>
            </div>
          )}
        </>
      )}
      <footer className="ts-menu-footer">
        <div className="ts-player-emblem">
          <Shield size={25} />
          <Zap size={13} fill="currentColor" />
        </div>
        <div className="ts-player-name">
          <strong>{p.playerName}</strong>
          <small>TURBO STRIKE DRIVER</small>
        </div>
        <div className="ts-footer-divider" />
        <span className="ts-footer-hint">
          {p.page === "home" ? "SELECT YOUR NEXT CHALLENGE" : "ESC  /  BACK"}
        </span>
        <Volleyball size={16} className="ts-footer-ball" />
      </footer>
    </section>
  );
}
