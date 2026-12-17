import os
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANDING = ROOT / "landing"
PATCH = ROOT / "landing-patch"
BASE = "https://devcenterx.vercel.app/"

FILES = ["index.html", "styles.css", "script.js", "robots.txt", "sitemap.xml",
         "tareas.html", "tareas.css", "tareas.js"]


def strip_prior_patches(h):
    """Remove what earlier builds injected into the live HTML, so the patches
    below apply once and never stack (the live site already contains them)."""
    h = h.replace('        <a href="/ecosistemas.html">Ecosistemas</a>\n', "")
    h = h.replace(
        '              <a class="button button-secondary" href="/ecosistemas.html">Ecosistemas <span aria-hidden="true">\u2197</span></a>\n',
        "")
    h = re.sub(
        r'    <section class="eco-section[^>]*id="ecosistemas"[^>]*>.*?(?=    <section class="timeline-section)',
        "", h, count=1, flags=re.S)
    return h


def main():
    os.makedirs(LANDING / "assets", exist_ok=True)
    for f in FILES:
        urllib.request.urlretrieve(BASE + f, LANDING / f)
    for a in ["logo.png", "social-card.png"]:
        urllib.request.urlretrieve(BASE + "assets/" + a, LANDING / "assets" / a)

    section = (PATCH / "ecosistemas-section.html").read_text(encoding="utf-8")

    # --- Modify home index.html ---
    p = LANDING / "index.html"
    h = strip_prior_patches(p.read_text(encoding="utf-8"))
    h = h.replace('        <a href="/tareas.html">Tareas</a>\n', "")
    h = h.replace('        <a href="#proyectos">Proyectos</a>\n',
                  '        <a href="#proyectos">Proyectos</a>\n        <a href="/ecosistemas.html">Ecosistemas</a>\n', 1)
    h = h.replace(
        '              <a class="button button-secondary" href="#nosotros">Conocer el laboratorio <span aria-hidden="true">\u2192</span></a>\n',
        '              <a class="button button-secondary" href="#nosotros">Conocer el laboratorio <span aria-hidden="true">\u2192</span></a>\n              <a class="button button-secondary" href="/ecosistemas.html">Ecosistemas <span aria-hidden="true">\u2197</span></a>\n', 1)
    compact = (
        '    <section class="eco-section section-pad" id="ecosistemas" aria-labelledby="eco-title">\n'
        '      <div class="shell">\n'
        '        <header class="eco-heading">\n'
        '          <p class="section-overline">Mapa del ecosistema</p>\n'
        '          <h2 id="eco-title">Ecosistemas</h2>\n'
        '          <p class="eco-intro">Todo lo que creamos, reunido en un solo lugar. Abre el mapa completo para explorar cada rama y entrar a cada proyecto.</p>\n'
        '        </header>\n'
        '        <div class="eco-cta">\n'
        '          <a class="button button-primary" href="/ecosistemas.html">Abrir mapa completo <span aria-hidden="true">\u2197</span></a>\n'
        '        </div>\n'
        '      </div>\n'
        '    </section>\n\n'
    )
    marker = '    <section class="timeline-section section-pad" id="historia"'
    assert marker in h, "timeline marker not found"
    h = h.replace(marker, compact + marker, 1)
    h = h.replace('        <a class="button button-primary" href="#proyectos">Volver al portafolio <span aria-hidden="true">\u2191</span></a>',
                  '        <a class="button button-primary" href="/">Volver al portafolio <span aria-hidden="true">\u2191</span></a>')
    p.write_text(h, encoding="utf-8")

    # --- Build ecosistemas.html ---
    out = h
    main_start = out.index('<main id="contenido">')
    main_end = out.index('</main>') + len('</main>')
    out = out[:main_start] + '<main id="contenido">\n' + section + '\n  </main>' + out[main_end:]

    nav_old = (
        '      <nav class="primary-nav" id="primary-nav" aria-label="Navegaci\u00f3n principal">\n'
        '        <a href="#nosotros">Nosotros</a>\n'
        '        <a href="#proyectos">Proyectos</a>\n'
        '        <a href="/ecosistemas.html">Ecosistemas</a>\n'
        '        <a href="#historia">Historia</a>\n'
        '        <a href="#fundador">Fundador</a>\n'
        '        <a href="#redes">Redes</a>\n'
        '      </nav>'
    )
    nav_new = (
        '      <nav class="primary-nav" id="primary-nav" aria-label="Navegaci\u00f3n principal">\n'
        '        <a href="/">Inicio</a>\n'
        '        <a href="/#nosotros">Nosotros</a>\n'
        '        <a href="/#proyectos">Proyectos</a>\n'
        '        <a href="/ecosistemas.html" aria-current="page">Ecosistemas</a>\n'
        '        <a href="/#historia">Historia</a>\n'
        '        <a href="/#fundador">Fundador</a>\n'
        '        <a href="/#redes">Redes</a>\n'
        '      </nav>'
    )
    out = out.replace(nav_old, nav_new)
    out = out.replace('        <a href="/tareas.html">Tareas</a>\n', "")
    out = out.replace("<title>DevCenterX</title>", "<title>Ecosistemas \u2014 DevCenterX</title>")
    out = out.replace("https://devcenterx.vercel.app/", "https://devcenterx.vercel.app/ecosistemas.html")
    out = out.replace("ecosistemas.htmlassets", "ecosistemas.html/assets")
    (LANDING / "ecosistemas.html").write_text(out, encoding="utf-8")

    # --- Append Ecosistemas styles (full map + CTA) ---
    css = LANDING / "styles.css"
    eco_css = (PATCH / "ecosistemas-styles.css").read_text(encoding="utf-8")
    base_css = css.read_text(encoding="utf-8")
    # The live site already carries the Ecosistemas block from the last build.
    # Cut it first so each rebuild starts from the base styles and nothing repeats.
    marker = "/* ============================================================\n   Ecosistemas \u2014 mapa central de apps, redes y agentes de IA"
    idx = base_css.find(marker)
    if idx != -1:
        base_css = base_css[:idx].rstrip()
    css.write_text(base_css +
                   "\n\n/* ============================================================\n   Ecosistemas — mapa central de apps, redes y agentes de IA\n   ============================================================ */\n" +
                   eco_css +
                   "\n\n/* Ecosistemas CTA */\n.eco-cta { display: flex; justify-content: center; margin-top: 28px; }\n",
                   encoding="utf-8")
    print("landing rebuilt")


if __name__ == "__main__":
    main()
