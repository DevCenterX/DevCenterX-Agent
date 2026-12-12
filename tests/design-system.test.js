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
const dashboardHtml = readFileSync(new URL('../dashboard/index.html', import.meta.url), 'utf8');
const homeHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const editorHtml = readFileSync(new URL('../Programar/index.html', import.meta.url), 'utf8');
const editorScript = readFileSync(new URL('../Programar/script.js', import.meta.url), 'utf8');
const editorCreateHtml = readFileSync(new URL('../Programar/crear-app/index.html', import.meta.url), 'utf8');
const editorCreateScript = readFileSync(new URL('../Programar/crear-app/script.js', import.meta.url), 'utf8');
const firebaseGate = readFileSync(new URL('../scripts/require-firebase-auth.js', import.meta.url), 'utf8');
const vercelConfig = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const landing = readFileSync(new URL('../agent.js', import.meta.url), 'utf8');
const landingCss = readFileSync(new URL('../agent.css', import.meta.url), 'utf8');
const motionCss = readFileSync(new URL('../styles/live-motion.css', import.meta.url), 'utf8');
const landingWorkspaceCss = readFileSync(new URL('../styles/landing-workspace.css', import.meta.url), 'utf8');
const landingExcellenceCss = readFileSync(new URL('../styles/landing-excellence.css', import.meta.url), 'utf8');
const interactiveWorkspaceCss = readFileSync(new URL('../styles/interactive-workspace.css', import.meta.url), 'utf8');
const interactiveWorkspaceJs = readFileSync(new URL('../interactive-workspace.js', import.meta.url), 'utf8');
const creatorHtml = readFileSync(new URL('../Programar/crear-app/index.html', import.meta.url), 'utf8');
const landingHtml = homeHtml;
const legacyLandingHtml = readFileSync(new URL('../agent.html', import.meta.url), 'utf8');
const faviconSvg = readFileSync(new URL('../favicon.svg', import.meta.url), 'utf8');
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

test('project creator uses the shared root favicon package from its nested route', () => {
  assert.ok(creatorHtml.includes('href="/favicon.svg"'));
  assert.ok(creatorHtml.includes('href="/apple-touch-icon.png"'));
  assert.ok(creatorHtml.includes('href="/site.webmanifest"'));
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
  assert.match(landingHtml, /<h1 id="heroTitle">Convierte tu idea en una app web.<\/h1>/);
  assert.match(landingHtml, /class="button-primary" href="\/create\/"/);
  assert.match(landingHtml, /href="#funciones"/);
  assert.match(landingHtml, /href="#flujo"/);
  assert.match(landingHtml, /href="#preguntas"/);
});

test('landing product preview explains the complete request-to-result flow and keeps FAQ controls accessible', () => {
  assert.match(landingHtml, /href="\/styles\/landing-workspace.css"/);
  assert.match(landingHtml, /class="demo-suite-sidebar"/);
  assert.match(landingHtml, /href="\/styles\/landing-excellence.css"/);
  assert.match(landingExcellenceCss, /demo-flow-prompt \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(landingHtml, /class="demo-suite-content" data-suite-content/);
  assert.match(landingHtml, /data-suite-shell/);
  for (const view of ['inicio', 'programar', 'chat', 'docs', 'apps']) {
    assert.match(landingHtml, new RegExp('data-suite-panel=\"' + view + '\"'));
    assert.match(landingHtml, new RegExp('data-suite-nav=\"' + view + '\"'));
  }
  assert.match(landingHtml, /data-code-editor/);
  assert.match(landingHtml, /data-code-preview/);
  assert.match(landingHtml, /data-chat-form/);
  assert.match(landingHtml, /data-doc-download/);
  assert.match(landingHtml, /data-app-preview/);
  assert.match(landingHtml, /href="\/styles\/interactive-workspace.css"/);
  assert.match(landingHtml, /src="\/interactive-workspace.js" defer/);
  assert.match(landingHtml, /class="faq-question" type="button" aria-expanded="false"/);
  assert.match(landing, /aria-expanded/);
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

test('landing motion is CSS-driven and respects reduced-motion preferences', () => {
  assert.doesNotMatch(landing, /requestAnimationFrame/);
  assert.match(landingCss, /prefers-reduced-motion:\s*reduce/);
  assert.match(motionCss, /prefers-reduced-motion:\s*reduce/);
  assert.match(motionCss, /data-motion-paused="true"/);
});


test('shared design system uses the coral brand in dark and light modes', () => {
  assert.match(motionCss, /--dcx-accent:\s*#F0443B/);
  assert.match(motionCss, /--dcx-accent:\s*#C3322C/);
  assert.match(motionCss, /home-search__actions[\s\S]*?background:\s*transparent\s*!important/);
});

test('dashboard empty states retain readable text and themed surfaces', () => {
  assert.match(motionCss, /\.empty-state-premium \.empty-state-content h3[\s\S]*?color:\s*var\(--dcx-text\)\s*!important/);
  assert.match(motionCss, /\.empty-state-premium \.empty-state-content p[\s\S]*?color:\s*var\(--dcx-muted\)\s*!important/);
  assert.match(motionCss, /grid-template-areas:[\s\S]*?"greeting composer"/);
});

test('landing reveal sections stay visible without requiring scroll or animation', () => {
  assert.match(motionCss, /\.will-reveal\s*\{[\s\S]*?opacity:\s*1\s*!important;[\s\S]*?transform:\s*none\s*!important/);
});

test('landing keeps the brand clear and moves all technologies in two horizontal lanes', () => {
  assert.match(landingHtml, /class="landing-brand-symbol"/);
  assert.doesNotMatch(landingHtml, /landing-brand-social-orbit/);
  assert.match(landingHtml, /class="tech-marquee-stack"/);
  assert.equal((landingHtml.match(/class="tech-marquee-row /g) || []).length, 2);
  assert.equal((landingHtml.match(/class="tech-pill"/g) || []).length, 22);
  assert.match(landingHtml, /aria-hidden="true" inert/);
  assert.match(motionCss, /@keyframes dcxTechnologyDrift/);
  assert.match(motionCss, /tech-marquee-row--services \.tech-marquee-track[\s\S]*?animation-direction:\s*reverse/);
  assert.match(motionCss, /prefers-reduced-motion:\s*reduce[\s\S]*?tech-marquee-track/);
  assert.match(motionCss, /data-motion-paused="true"[\s\S]*?tech-marquee-track/);
  for (const url of [
    'https://developer.mozilla.org/en-US/docs/Web/HTML',
    'https://developer.mozilla.org/en-US/docs/Web/CSS',
    'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    'https://lit.dev/',
    'https://vite.dev/',
    'https://nodejs.org/',
    'https://ai.google.dev/',
    'https://firebase.google.com/docs',
    'https://vercel.com/docs',
    'https://github.com/DevCenterX',
    'https://docs.github.com/en/actions'
  ]) assert.ok(landingHtml.includes('href="' + url + '"'), 'Missing technology link: ' + url);
});

test('landing workspace follows the system theme and every section works inside the panel', () => {
  assert.match(landingHtml, /data-suite-shell/);
  for (const view of ['inicio', 'programar', 'chat', 'docs', 'apps']) {
    assert.match(landingHtml, new RegExp('data-suite-panel="' + view + '"'));
    assert.match(landingHtml, new RegExp('data-suite-nav="' + view + '"'));
  }
  assert.match(interactiveWorkspaceCss, /prefers-color-scheme:\s*light/);
  assert.match(interactiveWorkspaceCss, /color-scheme:\s*light/);
  assert.match(interactiveWorkspaceCss, /color-scheme:\s*dark/);
  assert.match(interactiveWorkspaceJs, /matchMedia\('\(prefers-color-scheme: dark\)'\)/);
  assert.match(interactiveWorkspaceJs, /runCodePreview/);
  assert.match(interactiveWorkspaceJs, /sendChatMessage/);
  assert.match(interactiveWorkspaceJs, /data-doc-download/);
  assert.match(interactiveWorkspaceJs, /data-app-preview/);
  assert.match(landingHtml, /sandbox="allow-scripts"/);
  assert.doesNotMatch(landingHtml, /href="\/(?:Programar|chat|docs|Apps)\/" class="demo-suite-nav-item"/);
});

test('landing hero stacks cleanly at tablet widths instead of compressing the headline and preview', () => {
  assert.match(landingWorkspaceCss, /@media \(min-width:\s*821px\) and \(max-width:\s*1100px\)[\s\S]*?\.landing-hero-inner[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(landingWorkspaceCss, /@media \(min-width:\s*821px\) and \(max-width:\s*1100px\)[\s\S]*?\.hero-product[\s\S]*?max-width:\s*760px/);
});

test('landing hero content is visible immediately without an entry animation delay', () => {
  assert.match(landingWorkspaceCss, /html\[data-dcx-layout=\"landing\"\] \[data-enter\][\s\S]*?opacity:\s*1[\s\S]*?animation:\s*none/);
});

test('landing preview is uncluttered and has no pause-animation control', () => {
  assert.doesNotMatch(landingHtml, /hero-product-stage|hero-scene-image|hero-orbit-track|product-code-panel/);
  assert.doesNotMatch(landingHtml, /data-motion-toggle|dcx-motion-toggle|product-mode-tabs|demoTabProgramar|demoPreviewTitle|demo-request-card|demo-store/);
  assert.match(landingHtml, /class=\"product-workspace product-workspace--demo product-workspace--suite\"/);
  assert.match(landingWorkspaceCss, /\.product-workspace--suite[\s\S]*?grid-template-columns:\s*100px minmax\(0,1fr\)/);
});

test('landing footer shows every configured DevCenterX social account and no WhatsApp', () => {
  assert.match(landingHtml, /class="footer-socials"/);
  for (const url of [
    'https://github.com/DevCenterX',
    'https://www.instagram.com/devcenterx/',
    'https://www.tiktok.com/@devcenterx',
    'https://x.com/DevCenterX'
  ]) assert.ok(landingHtml.includes(`href="${url}"`), `Missing social profile: ${url}`);
  assert.doesNotMatch(landingHtml, /wa\.me|WhatsApp/);
  assert.equal((landingHtml.match(/class="footer-social-icon"/g) || []).length, 4, 'Every social link should have a self-contained SVG logo');
  assert.equal((landingHtml.match(/<small>@DevCenterX<\/small>/g) || []).length, 4, 'Every social link should show the account handle');
});
test('favicon artwork uses the original transparent brand mark without a forced background', () => {
  assert.doesNotMatch(faviconSvg, /<rect[^>]*fill=\"#0b0d11\"/i);
  assert.match(faviconSvg, /<image[^>]*href=\"\/Images\/DevCenter\.png\"/);
});

test('public landing shortcuts stay out of the protected editor and use account entry points', () => {
  for (const route of ['/login/', '/create/', '/chat/', '/docs/', '/Published-apps/']) {
    assert.ok(homeHtml.includes('href="' + route + '"'), 'Missing public route: ' + route);
  }
  assert.doesNotMatch(homeHtml, /href="\/Programar(?:\/|["?])/);
  assert.doesNotMatch(landingHtml, /href="\/Programar(?:\/|["?])/);
  assert.match(homeHtml, /href="\/login\/"/);
  assert.match(homeHtml, /href="\/create\/"/);
  assert.match(landingHtml, /class="capability-feature capability-feature--chat" href="\/chat\/"/);
  assert.match(landingHtml, /class="capability-feature capability-feature--docs" href="\/docs\/"/);
  assert.match(landingHtml, /class="workflow-track-step"/);
  assert.match(landingHtml, /href="\/create\/"/);
  assert.match(landingHtml, /href="#ejemplos"/);
  assert.match(landingHtml, /data-suite-nav="programar"/);
  assert.match(landingHtml, /data-suite-nav="chat"/);
  assert.match(landingHtml, /data-suite-nav="docs"/);
});

test('root is the canonical public landing and /agent.html permanently resolves to it', () => {
  assert.match(homeHtml, /rel="canonical" href="https:\/\/devcenterx-agent\.vercel\.app\/"/);
  assert.doesNotMatch(homeHtml, /agent\.html/);
  assert.match(legacyLandingHtml, /http-equiv="refresh" content="0;url=\/"/);
  assert.match(legacyLandingHtml, /window\.location\.replace\('\/'\)/);
  assert.ok(vercelConfig.redirects.some(rule => rule.source === '/agent.html' && rule.destination === '/' && rule.permanent));
  assert.match(dashboardHtml, /canonical" href="https:\/\/devcenterx-agent\.vercel\.app\/dashboard\//);
  assert.match(dashboardHtml, /require-firebase-auth\.js/);
});

test('editor and project creation routes wait for a real Firebase Auth user before showing or booting', () => {
  for (const html of [editorHtml, editorCreateHtml]) {
    assert.match(html, /data-dcx-auth-state="checking"/);
    assert.match(html, /src="\/scripts\/require-firebase-auth\.js"/);
    assert.match(html, /data-dcx-auth-state="checking"\]\s*body\s*\{\s*visibility:\s*hidden;/);
  }
  assert.match(firebaseGate, /onAuthStateChanged/);
  assert.match(firebaseGate, /user\.getIdToken\(\)/);
  assert.match(firebaseGate, /if \(!user \|\| !user\.uid\) return redirectToLogin\(\)/);
  assert.match(firebaseGate, /searchParams\.set\('next', destination/);
  assert.match(editorScript, /await \(window\.DCX_REQUIRE_AUTH \|\| Promise\.resolve\(null\)\)/);
  assert.match(editorCreateScript, /await \(window\.DCX_REQUIRE_AUTH \|\| Promise\.resolve\(null\)\)/);
  assert.doesNotMatch(firebaseGate, /localStorage\.getItem\('devcenter_isLoggedIn'\)/);
});

test('login and signup return to a safe requested editor route after Firebase sign-in', () => {
  for (const path of ['../login/index.html', '../create/index.html']) {
    const html = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.match(html, /DCX_getPostAuthDestination/);
    assert.match(html, /target\.origin !== window\.location\.origin/);
    assert.match(html, /window\.location\.replace\(.*DCX_getPostAuthDestination\(\)/);
  }
});


test('landing lower page has distinct capability, workflow, example, FAQ and closing sections', () => {
  assert.match(landingHtml, /class="lower-wrap lower-tech-layout"/);
  assert.match(landingHtml, /class="capability-bento"/);
  assert.match(landingHtml, /class="demo-flow-grid"/);
  assert.match(landingHtml, /Petición de ejemplo/);
  assert.match(landingHtml, /Muestra visual con datos ficticios/);
  assert.equal((landingHtml.match(/class="capability-feature(?: [^"]*)?"/g) || []).length, 3);
  assert.doesNotMatch(landingHtml, /capability-feature--publish/);
  assert.match(landingHtml, /class="workflow-track"/);
  assert.match(landingHtml, /id="ejemplos"/);
  for (const example of ['dashboard', 'portfolio', 'tasks']) {
    assert.match(landingHtml, new RegExp('data-workspace-example="' + example + '"'));
    assert.match(interactiveWorkspaceJs, /data-workspace-example/);
  }
  assert.match(landingHtml, /class="lower-wrap faq-layout"/);
  assert.match(landingHtml, /class="lower-wrap footer-directory"/);
  assert.match(landingHtml, /href="#ejemplos"/);
  assert.match(landingHtml, /href="\/styles\/landing-remodel.css"/);
  assert.doesNotMatch(landingHtml, /class="landing-section tools-section"/);
  assert.match(landingHtml, /aria-controls="faq-answer-1"/);
});


test('robots and sitemap exclude authenticated workspace routes', () => {
  const robots = readFileSync(new URL('../robots.txt', import.meta.url), 'utf8');
  const sitemap = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.ok(vercelConfig.headers.some(rule => rule.source === '/Programar/(.*)' && rule.headers.some(header => header.key === 'Cache-Control' && header.value === 'no-store')));
  assert.ok(vercelConfig.headers.some(rule => rule.source === '/dashboard/(.*)' && rule.headers.some(header => header.key === 'Cache-Control' && header.value === 'no-store')));
  for (const path of ['/Programar/', '/dashboard/', '/agent.html']) {
    assert.match(robots, new RegExp('Disallow: ' + path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.doesNotMatch(sitemap, new RegExp(path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(sitemap, /<loc>https:\/\/devcenterx-agent\.vercel\.app\/<\/loc>/);
});
