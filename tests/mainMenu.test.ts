import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as THREE from "three";
import {
  MainMenu,
  menuArenaCategory,
  menuArenaImage,
  type MenuPage,
} from "../src/components/MainMenu";
import { ARENA_MODES } from "../src/game/menuModes";
import { MenuShowroom } from "../src/game/menuShowroom";
import { CAR_CATALOG, getCarModelGeometries } from "../src/game/carModels";

const noop = () => {};
function render(page: MenuPage, overrides = {}) {
  return renderToStaticMarkup(
    createElement(MainMenu, {
      page,
      onNavigate: noop,
      onChoose: noop,
      onCategory: noop,
      category: "all",
      arenas: ARENA_MODES,
      carName: "APEX GT",
      playerName: "ROOKIE DRIVER",
      modeName: "STANDARD",
      teamSize: "1v1",
      difficulty: "normal",
      ready: true,
      error: null,
      result: false,
      onPlay: noop,
      onPrivateMatch: noop,
      children: createElement("div", null, "EXISTING CONTROLS"),
      ...overrides,
    }),
  );
}

test("home has real destinations, equipped car and no pretend online economy", () => {
  const html = render("home");
  for (const label of [
    "PLAY",
    "GARAGE",
    "SHOP",
    "EXTRA MODES",
    "BALL COLLECTION",
    "OPTIONS",
    "APEX GT",
  ])
    assert.ok(html.includes(label));
  assert.ok(!html.includes("ITEM SHOP"));
  assert.ok(!html.includes("CREATE PARTY"));
  assert.ok(!html.includes("EXISTING CONTROLS"));
});

test("shop is a dedicated full-screen route separate from garage inventory", () => {
  const html = render("shop");
  assert.ok(html.includes("class=\"ts-shop-fullscreen\""));
  assert.ok(html.includes("EXISTING CONTROLS"));
  assert.ok(!html.includes("ts-config-panel--shop"));
  const photos = readFileSync(new URL("../src/game/carPhotoStudio.ts", import.meta.url), "utf8");
  assert.ok(photos.includes("new THREE.WebGLRenderer"));
  assert.ok(photos.includes("canvas.toDataURL"));
  const wheelPhotos = readFileSync(new URL("../src/game/wheelPhotoStudio.ts", import.meta.url), "utf8");
  assert.ok(wheelPhotos.includes("new THREE.WebGLRenderer"));
  assert.ok(wheelPhotos.includes("car.spinGroups[0]?.clone(true)"));
  assert.ok(wheelPhotos.includes("canvas.toDataURL"));
  assert.ok(!readFileSync(new URL("../src/index.css", import.meta.url), "utf8").includes(".garage-art-wheel {"));
});

test("Play has six illustrated tiles including a local Private Match entry", () => {
  const html = render("play");
  assert.equal(
    (html.match(/class="ts-play-tile ts-play-tile--/g) ?? []).length,
    6,
  );
  assert.ok(html.includes("EXTRA MODES"));
  assert.ok(html.includes("PRIVATE MATCH"));
  assert.ok(html.includes("ALL MATCHES ARE LOCAL AGAINST AI"));
});

test("every extra arena is reachable; filters partition the entire extra-mode catalog", () => {
  const html = render("extra");
  assert.equal(
    (html.match(/class="ts-extra-card"/g) ?? []).length,
    ARENA_MODES.length - 1,
  );
  let total = 0;
  for (const category of ["sports", "mystery", "mutators"] as const) {
    const count = ARENA_MODES.filter(
      (a) => a.id !== "normal" && menuArenaCategory(a.id) === category,
    ).length;
    const filtered = render("extra", { category });
    assert.equal(
      (filtered.match(/class="ts-extra-card"/g) ?? []).length,
      count,
    );
    total += count;
  }
  assert.equal(total, ARENA_MODES.length - 1);
  for (const a of ARENA_MODES)
    assert.ok(
      existsSync(new URL(`../public${menuArenaImage(a.id)}`, import.meta.url)),
      a.id,
    );
});

test("configuration slots stay separated and match launch is gated on a ready engine", () => {
  for (const page of ["garage", "setup", "balls", "options"] as const)
    assert.ok(render(page).includes("EXISTING CONTROLS"));
  assert.match(
    render("setup", { ready: false }),
    /disabled=""[^>]*>LOADING ARENA/,
  );
  assert.match(
    render("setup", { error: "No WebGL" }),
    /disabled=""[^>]*>3D UNAVAILABLE/,
  );
  assert.ok(render("setup", { result: true }).includes("PLAY AGAIN"));
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  for (const label of ["PRIVATE MATCH CREATOR", "MAX ${count}", "Stack mutations", "PRIVATE_MATCH_MAX_BALLS"]) {
    assert.ok(app.includes(label), `private match setup should expose ${label}`);
  }
  assert.ok(app.includes("setMenuPage('setup');\n          setMenuOpen(true)"));
});

test("showroom supports all cars and camera sizes without mutating shared gameplay geometry", () => {
  const environment = new THREE.Texture();
  let environmentDisposed = false;
  environment.addEventListener("dispose", () => {
    environmentDisposed = true;
  });
  const showroom = new MenuShowroom("apex_gt", environment);
  for (const model of CAR_CATALOG) {
    const shared = getCarModelGeometries(model.id).bodyGeo;
    const normals = shared.getAttribute("normal").array.slice();
    for (const aspect of [16 / 9, 390 / 844, 844 / 390]) {
      showroom.update(model.id, aspect, 100, true);
      assert.equal(showroom.camera.aspect, aspect);
      assert.ok(
        showroom.camera.projectionMatrix.elements.every(Number.isFinite),
      );
      assert.equal(showroom.scene.environment, environment);
    }
    assert.deepEqual(shared.getAttribute("normal").array, normals, model.id);
  }
  showroom.dispose();
  showroom.dispose();
  showroom.update("apex_gt", 1, 1); // A late animation callback is harmless.
  assert.equal(showroom.scene.children.length, 0);
  assert.equal(
    environmentDisposed,
    false,
    "engine owns the reflection environment",
  );
});
