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


def build_ecosistemas(home_html, section):
    out = home_html
    main_start = out.index('<main id="contenido">')
    main_end = out.index('</main>') + len('</main>')
    out = out[:main_start] + '<main id="contenido">\n' + section + '\n  </main>' + out[main_end:]

    nav = (
        '      <nav class="primary-nav" id="primary-nav" aria-label="Navegaci\u00f3n principal">\n'
        '        <a href="/">Inicio</a>\n'
        '        <a href="/#proyectos">Proyectos</a>\n'
        '        <a href="/ecosistemas.html" aria-current="page">Ecosistemas</a>\n'
        '        <a href="/#redes">Redes</a>\n'
        '      </nav>'
    )
    out, count = re.subn(
        r'      <nav class="primary-nav" id="primary-nav"[^>]*>.*?</nav>',
        nav, out, count=1, flags=re.S)
    assert count == 1, "primary-nav not found"
    out = out.replace('href="#inicio"', 'href="/"')
    out = out.replace('href="#proyectos"', 'href="/#proyectos"')
    out = out.replace('href="#redes"', 'href="/#redes"')
    out = out.replace("<title>DevCenterX</title>", "<title>Ecosistemas \u2014 DevCenterX</title>")
    out = out.replace(
        '<meta property="og:url" content="https://devcenterx.vercel.app/">',
        '<meta property="og:url" content="https://devcenterx.vercel.app/ecosistemas.html">')
    out = out.replace(
        '<link rel="canonical" href="https://devcenterx.vercel.app/">',
        '<link rel="canonical" href="https://devcenterx.vercel.app/ecosistemas.html">')
    out = out.replace(
        '<meta name="description" content="DevCenterX es un laboratorio independiente de desarrollo. Creamos software para escritorio, Android, web, automatización y experiencias interactivas.">',
        '<meta name="description" content="Explora los ecosistemas de DevCenterX: aplicaciones, herramientas, redes y agentes de IA en un solo mapa.">')
    out = out.replace(
        '<meta property="og:title" content="DevCenterX">',
        '<meta property="og:title" content="Ecosistemas \u2014 DevCenterX">')
    out = out.replace(
        '<meta property="og:description" content="Software, sistemas y experiencias digitales desarrolladas por un laboratorio independiente.">',
        '<meta property="og:description" content="Explora los ecosistemas de DevCenterX: aplicaciones, herramientas, redes y agentes de IA en un solo mapa.">')
    out = out.replace(
        '<meta name="twitter:title" content="DevCenterX">',
        '<meta name="twitter:title" content="Ecosistemas \u2014 DevCenterX">')
    out = out.replace(
        '<meta name="twitter:description" content="Un laboratorio independiente de desarrollo de software.">',
        '<meta name="twitter:description" content="Aplicaciones, herramientas, redes y agentes de IA de DevCenterX en un solo mapa.">')
    out = out.replace("ecosistemas.htmlassets", "ecosistemas.html/assets")
    out = out.replace(
        "</body>",
        '  <script src="/ecosistemas-detail.js" defer></script>\n</body>')
    return out


def main():
    os.makedirs(LANDING / "assets", exist_ok=True)
    for f in FILES:
        urllib.request.urlretrieve(BASE + f, LANDING / f)
    for a in ["logo.png", "social-card.png"]:
        urllib.request.urlretrieve(BASE + "assets/" + a, LANDING / "assets" / a)

    section = (PATCH / "ecosistemas-section.html").read_text(encoding="utf-8")
    home_body = (PATCH / "home-page.html").read_text(encoding="utf-8")
    theme_css = (PATCH / "site-theme.css").read_text(encoding="utf-8")

    # --- theme-color acorde a la paleta (oscuro y claro) ---
    theme_meta_old = '<meta name="theme-color" content="#0b1119">'
    theme_meta_new = (
        '<meta name="theme-color" content="#0a0f16" media="(prefers-color-scheme: dark)">\n'
        '  <meta name="theme-color" content="#eef1f4" media="(prefers-color-scheme: light)">')

    # --- Tareas: color de error acorde a la paleta ---
    tareas_js = LANDING / "tareas.js"
    tareas_js.write_text(
        tareas_js.read_text(encoding="utf-8").replace("#d98282", "#d39a95"),
        encoding="utf-8")
    tareas_html = LANDING / "tareas.html"
    tareas_html.write_text(
        tareas_html.read_text(encoding="utf-8").replace(theme_meta_old, theme_meta_new),
        encoding="utf-8")

    # --- Home: portada nueva (HTML propio, sin depender del HTML vivo) ---
    p = LANDING / "index.html"
    live = p.read_text(encoding="utf-8")
    head, rest = live.split("<body>", 1)
    _, tail = rest.split("</body>", 1)
    head = head.replace(theme_meta_old, theme_meta_new)
    home_html = head + "<body>\n" + home_body + "</body>" + tail
    p.write_text(home_html, encoding="utf-8")

    # --- Ecosistemas: misma cabecera y pie, con el mapa completo ---
    (LANDING / "ecosistemas.html").write_text(
        build_ecosistemas(home_html, section), encoding="utf-8")
    (LANDING / "ecosistemas-detail.js").write_text(
        (PATCH / "ecosistemas-detail.js").read_text(encoding="utf-8"),
        encoding="utf-8")

    # --- Estilos: base viva + Ecosistemas + inicio v2 (sin duplicar) ---
    css = LANDING / "styles.css"
    base_css = css.read_text(encoding="utf-8")
    marker = "/* ============================================================\n   Ecosistemas \u2014 mapa central de apps, redes y agentes de IA"
    idx = base_css.find(marker)
    if idx != -1:
        base_css = base_css[:idx].rstrip()
    eco_css = (PATCH / "ecosistemas-styles.css").read_text(encoding="utf-8")
    detail_css = (PATCH / "ecosistemas-detail.css").read_text(encoding="utf-8")
    home_css = (PATCH / "home-v2.css").read_text(encoding="utf-8")
    header_css = (PATCH / "home-header-fix.css").read_text(encoding="utf-8")
    css.write_text(
        base_css +
        "\n\n/* ============================================================\n"
        "   Ecosistemas \u2014 mapa central de apps, redes y agentes de IA\n"
        "   ============================================================ */\n" +
        eco_css +
        "\n\n" + detail_css +
        "\n\n/* Ecosistemas CTA */\n.eco-cta { display: flex; justify-content: center; margin-top: 28px; }\n" +
        "\n" + home_css +
        "\n" + header_css +
        "\n\n" + theme_css,
        encoding="utf-8")

    # --- Tareas: misma paleta global al final de su hoja ---
    tareas_css = LANDING / "tareas.css"
    tareas_css.write_text(
        tareas_css.read_text(encoding="utf-8").rstrip() + "\n\n" + theme_css,
        encoding="utf-8")
    print("landing rebuilt")


if __name__ == "__main__":
    main()
