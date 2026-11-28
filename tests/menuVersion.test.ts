import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { version } from '../package.json';
import { MenuVersion } from '../src/components/MenuVersion';

test('main menu displays the package version at the bottom of the screen', () => {
  const html = renderToStaticMarkup(createElement(MenuVersion, { visible: true }));
  assert.ok(html.includes(`v${version}`));
  assert.ok(html.includes(`aria-label="Game version ${version}"`));
  assert.ok(html.includes('fixed'));
  assert.ok(html.includes('bottom-0'));
  assert.ok(html.includes('safe-area-inset-bottom'));
});

test('version is absent when the menu version is hidden', () => {
  assert.equal(renderToStaticMarkup(createElement(MenuVersion, { visible: false })), '');
});

test('app gates version to the menu and excludes match results', () => {
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  assert.ok(app.includes('<MenuVersion visible={menuOpen && !matchResult} />'));
});

test('package and npm lockfile versions stay in sync', () => {
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(lock.version, version);
  assert.equal(lock.packages[''].version, version);
});
