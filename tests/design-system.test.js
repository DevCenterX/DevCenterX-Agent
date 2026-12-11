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
const landingCss = readFileSync(new URL('../agent.css', import.meta.url), 'utf8');
const creatorHtml = readFileSync(new URL('../Programar/crear-app/index.html', import.meta.url), 'utf8');
const landingHtml = readFileSync(new URL('../agent.html', import.meta.url), 'utf8');
const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));

function collectProjectFiles(directory, extension, files = []) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ['node_modules', '.git', 'dist'].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collectProjectFiles(path, extension, files);
    else if (entry.isFile() && path.endsWith(extension)) files.push(path);
  }
  return files;
}

const collectProjectCss = directory => collectProjectFiles(directory, '.css');
const collectProjectHtml = directory => collectProjectFiles(directory, '.html');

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
  assert.match(landing, /window\.matchMedia\(['"]\(prefers-reduced-motion:\s*reduce\)['"]\)\.matches/);
  assert.match(landing, /element\.style\.opacity\s*=\s*['"]1['"]/);
  assert.match(landingCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\[data-enter\][\s\S]*?opacity:\s*1/);
});

test('landing content stays visible when IntersectionObserver is unavailable', () => {
  assert.match(landing, /typeof IntersectionObserver !== ['"]function['"]/);
  assert.match(landing, /animatedElements\.forEach\(element => \{/);
  assert.match(landing, /element\.style\.transform\s*=\s*['"]none['"]/);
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

test('legal pages wrap their navigation controls on narrow mobile screens', () => {
  assert.match(moduleCss, /data-dcx-layout="legal"\]\s*\.legal-nav-actions[\s\S]*?flex-wrap:\s*wrap/);
  assert.match(moduleCss, /data-dcx-layout="legal"\]\s*\.legal-grid-layout\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});


test('public landing clearly explains the product and offers a direct start action', () => {
  assert.match(landingHtml, /data-dcx-layout="landing"/);
  assert.match(landingHtml, /<h1 id="heroTitle">Convierte una idea en una aplicación que puedas probar<\/h1>/);
  assert.match(landingHtml, /class="button-primary" href="\/create\/"/);
  assert.match(landingHtml, /href="#funciones"/);
  assert.match(landingHtml, /href="#flujo"/);
  assert.match(landingHtml, /href="#preguntas"/);
});

test('landing product preview exposes accessible tabs and expandable answers', () => {
  assert.match(landingHtml, /role="tablist"/);
  assert.match(landingHtml, /role="tab" aria-selected="true"/);
  assert.match(landingHtml, /class="faq-question" type="button" aria-expanded="false"/);
  assert.match(landing, /aria-selected/);
  assert.match(landing, /answer\.hidden = !shouldOpen/);
});

test('all routes using the shared design system include the shared module polish layer', () => {
  const pages = collectProjectHtml(projectRoot).filter(file => {
    const source = readFileSync(file, 'utf8');
    return source.includes('data-dcx-ui="2026"');
  });
  assert.ok(pages.length >= 15, `Expected the complete route set, found ${pages.length}`);
  for (const file of pages) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /href="\/styles\/design-system\.css"/, `Missing design system in ${file}`);
    assert.match(source, /href="\/styles\/module-polish\.css"/, `Missing module polish in ${file}`);
  }
});

test('landing orbit motion is accessible, interactive, and can be paused', () => {
  assert.doesNotMatch(landing, /requestAnimationFrame/);
  assert.match(landingHtml, /class="hero-orbit-scene"/);
  assert.match(landingHtml, /id="motionToggle"/);
  assert.match(landing, /dcx_motion_paused/);
  assert.match(landing, /prefers-reduced-motion:\s*reduce/);
  assert.match(landingCss, /dcxLandingOrbit/);
  assert.match(landingCss, /data-motion-paused="true"/);
  assert.match(landingCss, /data-motion-paused="true"[\s\S]*?\.product-window/);
  assert.match(landingCss, /prefers-reduced-motion:\s*reduce/);
});

test('dashboard home shares the animated orbit language', () => {
  assert.match(css, /dcxDashboardOrbit/);
  assert.match(css, /fast-launch-card:hover/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('landing social orbit uses verified DevCenterX links', () => {
  assert.match(landingHtml, /https:\/\/github\.com\/DevCenterX/);
  assert.match(landingHtml, /https:\/\/github\.com\/DevCenterX\/DevCenterX-Agent/);
  assert.match(landingHtml, /landing-brand-social-orbit/);
});

test('technology marquee includes the documented stack and local SVG sprite', () => {
  assert.match(landingHtml, /class="tech-ribbon"/);
  for (const label of ['HTML5', 'CSS3', 'JavaScript', 'Lit', 'Vite', 'Node.js', 'Google Gemini', 'Firebase Auth \+ Firestore', 'Vercel', 'GitHub Actions']) {
    assert.ok(landingHtml.includes(label), `Missing technology label: ${label}`);
  }
  const sprite = readFileSync(new URL('../Images/Technologies.svg', import.meta.url), 'utf8');
  for (const icon of ['html5', 'css', 'javascript', 'lit', 'vite', 'nodedotjs', 'googlegemini', 'firebase', 'vercel', 'githubactions', 'github']) {
    assert.match(sprite, new RegExp(`<symbol id="${icon}"`), `Missing technology icon: ${icon}`);
  }
});

test('technology ticker and brand orbit respect pause and reduced motion', () => {
  assert.match(landingCss, /@keyframes dcxTechMarquee/);
  assert.match(landingCss, /tech-marquee-stack:hover \.tech-marquee-track/);
  assert.match(landingCss, /data-motion-paused="true"[\s\S]*?\.tech-marquee-track/);
  assert.match(landingCss, /prefers-reduced-motion:\s*reduce[\s\S]*?\.tech-marquee-track/);
});
