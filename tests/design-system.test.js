import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const css = readFileSync(new URL('../styles/design-system.css', import.meta.url), 'utf8');
const moduleCss = readFileSync(new URL('../styles/module-polish.css', import.meta.url), 'utf8');
const chatCss = readFileSync(new URL('../chat/style.css', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../script.js', import.meta.url), 'utf8');
const dashboardHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const landing = readFileSync(new URL('../agent.js', import.meta.url), 'utf8');
const creatorHtml = readFileSync(new URL('../Programar/crear-app/index.html', import.meta.url), 'utf8');
const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));

function collectProjectCss(directory, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ['node_modules', '.git', 'dist'].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collectProjectCss(path, files);
    else if (entry.isFile() && path.endsWith('.css')) files.push(path);
  }
  return files;
}

test('all application stylesheets parse as valid CSS', () => {
  const files = collectProjectCss(projectRoot);
  assert.ok(files.length >= 20, `Expected the full application CSS set, found ${files.length}`);
  for (const file of files) {
    assert.doesNotThrow(
      () => postcss.parse(readFileSync(file, 'utf8'), { from: file }),
      `Invalid CSS in ${file}`
    );
  }
});

test('chat animation names are declared as valid keyframes', () => {
  const root = postcss.parse(chatCss);
  const names = new Set();
  root.walkAtRules('keyframes', rule => names.add(rule.params.trim()));
  for (const name of [
    'fadeIn', 'slideInRight', 'slideOutRight', 'slideUpFade', 'messageSlideIn',
    'float', 'floatAround', 'typingBounce', 'pulse', 'rotate', 'shimmerPurple',
    'loadingPulse', 'loadingImagePulse', 'gradientShift', 'borderGradient',
    'loadingDots', 'slideDown', 'shimmer', 'pulseRadial', 'textGlow',
    'overlayFadeIn', 'modalSlideIn', 'dropdownSlideIn', 'slideIn', 'borderGlow',
    'aiConfigSlideIn', 'headerShimmer', 'footerGlow', 'checkmarkPop', 'pulseGlow',
    'rotate-icon'
  ]) assert.ok(names.has(name), `Missing @keyframes ${name}`);
});

test('project creator data-theme light activates the shared light tokens', () => {
  assert.match(css, /html\[data-dcx-ui="2026"\]\[data-theme="light"\]/);
});

test('dashboard theme changes are applied to both html and body', () => {
  assert.match(dashboard, /const themeRoots = \[document\.documentElement, document\.body\]/);
  assert.match(dashboard, /themeRoots\.forEach\(root => root\.classList\.add\('light-theme'\)\)/);
  assert.match(dashboard, /themeRoots\.forEach\(root => root\.classList\.add\('dark-theme'\)\)/);
});

test('dashboard boot parses the JSON-encoded saved theme and preserves system preference', () => {
  assert.match(dashboardHtml, /JSON\.parse\(storedTheme\)/);
  assert.match(css, /@media\s*\(prefers-color-scheme:\s*light\)/);
});

test('landing content remains visible when reduced motion is requested', () => {
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.flow-hidden[\s\S]*?opacity:\s*1\s*!important/);
});

test('landing reveals content when IntersectionObserver is unavailable', () => {
  assert.match(landing, /typeof\s+IntersectionObserver\s*===?\s*['"]function['"]/);
  assert.match(landing, /classList\.add\(['"]flow-visible['"]\)/);
});

test('project creator uses the shared root favicon path from its nested route', () => {
  assert.match(creatorHtml, /href="\/Images\/Agent\.webp"/);
});

test('creator light theme restores contrast for its title and top bar', () => {
  assert.match(moduleCss, /data-dcx-layout="create-app"\]\[data-theme="light"\] \.card-title/);
  assert.match(moduleCss, /-webkit-text-fill-color:\s*var\(--dcx-text\)/);
  assert.match(moduleCss, /data-dcx-layout="create-app"\]\[data-theme="light"\] \.topbar/);
});

test('chat welcome SVG stays a compact 80px illustration', () => {
  assert.match(moduleCss, /html\[data-dcx-layout="chat"\] \.welcome-message \.welcome-icon > svg/);
  assert.match(moduleCss, /width:\s*80px\s*!important/);
  assert.match(moduleCss, /height:\s*80px\s*!important/);
});
