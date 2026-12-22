import os
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANDING = ROOT / "landing"
PATCH = ROOT / "landing-patch"
BASE = "https://devcenterx.vercel.app/"

FILES = ["index.html", "styles.css", "styles-2.css", "script.js", "robots.txt",
         "sitemap.xml", "tareas.html", "tareas.css", "tareas.js"]


def build_ecosistemas(home_html, section):
    out = home_html
    main_start = out.index('<main id="contenido">')
    main_end = out.index('</main>') + len('</main>')
    out = out[:main_start] + '<main id="contenido">\n' + section + '\n  </main>' + out[main_end:]

    nav = (
        '      <nav class="primary-nav" id="primary-nav" aria-label="Navegación principal">\n'
        '        <a href="/">Inicio</a>\n'
        '        <a href="/#proyectos">Proyectos</a>\n'
        '        <a href="/#descargas">Descargas</a>\n'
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
    out = out.replace("<title>DevCenterX</title>", "<title>Ecosistemas — DevCenterX</title>")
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
        '<meta property="og:title" content="Ecosistemas — DevCenterX">')
    out = out.replace(
        '<meta property="og:description" content="Software, sistemas y experiencias digitales desarrolladas por un laboratorio independiente.">',
        '<meta property="og:description" content="Explora los ecosistemas de DevCenterX: aplicaciones, herramientas, redes y agentes de IA en un solo mapa.">')
    out = out.replace(
        '<meta name="twitter:title" content="DevCenterX">',
        '<meta name="twitter:title" content="Ecosistemas — DevCenterX">')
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

    # --- Movimiento: titulares con máscara (data-split) y halo de cursor (data-glow) ---
    for old, new in [
        ('<h1 id="hero-title" data-reveal>', '<h1 id="hero-title" data-split>'),
        ('<h2 id="about-title" data-reveal>', '<h2 id="about-title" data-split>'),
        ('<h2 id="projects-title">', '<h2 id="projects-title" data-split>'),
        ('<h2 id="downloads-title">', '<h2 id="downloads-title" data-split>'),
        ('<h2 id="agent-title" data-reveal>', '<h2 id="agent-title" data-split>'),
        ('<h2 id="eco-title">', '<h2 id="eco-title" data-split>'),
        ('<h2 id="social-title">', '<h2 id="social-title" data-split>'),
        ('<article class="home-card is-featured" data-reveal>', '<article class="home-card is-featured" data-reveal data-glow>'),
        ('<article class="home-card" data-reveal>', '<article class="home-card" data-reveal data-glow>'),
        ('<article class="home-download" data-reveal>', '<article class="home-download" data-reveal data-glow>'),
    ]:
        home_body = home_body.replace(old, new)
    section = section.replace(
        '<header class="eco-heading" data-reveal>\n          <h1 id="eco-title">Ecosistemas</h1>\n          <p class="eco-intro">',
        '<header class="eco-heading">\n          <h1 id="eco-title" data-split>Ecosistemas</h1>\n          <p class="eco-intro" data-reveal>',
        1)

    # --- theme-color acorde a la paleta (oscuro y claro) ---
    theme_meta_old = '<meta name="theme-color" content="#0b1119">'
    theme_meta_new = (
        '<meta name="theme-color" content="#0a0f16" media="(prefers-color-scheme: dark)">\n'
        '  <meta name="theme-color" content="#eef1f4" media="(prefers-color-scheme: light)">')

    # --- Tipografía propia de la marca (Instrument Sans) en todas las páginas ---
    font_links = (
        '  <link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '  <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&amp;display=swap" rel="stylesheet">\n'
    )

    # --- Tareas: color de error acorde a la paleta ---
    tareas_js = LANDING / "tareas.js"
    tareas_src = tareas_js.read_text(encoding="utf-8").replace("#d98282", "#d39a95")
    tareas_src = tareas_src.replace('"#d39a95"', '"var(--danger)"')
    # Si el panel privado no responde con JSON (404 en texto plano o HTML),
    # mostrar un mensaje claro y no el texto crudo del servidor.
    tareas_src = re.sub(
        r'catch \{ data = \{ error: .*? \}; \}',
        'catch { data = { error: response.ok ? (text || "Respuesta no válida.") : "No se pudo conectar con el panel privado. Inténtalo de nuevo." }; }',
        tareas_src, count=1)
    # En la comprobación inicial de sesión no se muestra un error antes de que
    # el usuario haga nada; el aviso aparece si intenta entrar.
    tareas_src = re.sub(
        r'    \} catch (?:\(error\) )?\{\n      showLogin\([^\n]*\);\n    \}\n  \}\n\n  loginForm\.addEventListener',
        '    } catch {\n      showLogin();\n    }\n  }\n\n  loginForm.addEventListener',
        tareas_src, count=1)
    tareas_js.write_text(tareas_src, encoding="utf-8")
    tareas_html = LANDING / "tareas.html"
    tareas_live = tareas_html.read_text(encoding="utf-8")
    if 'family=Instrument+Sans' not in tareas_live:
        tareas_live = tareas_live.replace("</head>", font_links + "</head>", 1)
    for old_text, new_text in [
        ('<p class="tasks-eyebrow">Área privada · DevCenterX</p>', '<p class="tasks-eyebrow">Área privada</p>'),
        ('Entrar al panel <span aria-hidden="true">→</span>', 'Entrar al panel'),
        ('Enviar tarea <span aria-hidden="true">→</span>', 'Enviar tarea'),
    ]:
        tareas_live = tareas_live.replace(old_text, new_text)
    # Cómo funciona el panel, con datos reales del propio panel
    if "tasks-how" not in tareas_live:
        how = (
            '      <section class="tasks-how" aria-labelledby="tasks-how-title">\n'
            '        <h2 id="tasks-how-title">Cómo funciona</h2>\n'
            '        <ol>\n'
            '          <li><span>01</span><p>Entra con la contraseña de acceso.</p></li>\n'
            '          <li><span>02</span><p>Crea una tarea y asígnala al agente conectado a tu PC.</p></li>\n'
            '          <li><span>03</span><p>Sigue el estado en tiempo real y revisa el resultado aquí.</p></li>\n'
            '        </ol>\n'
            '      </section>\n'
            '      '
        )
        tareas_live = tareas_live.replace(
            '      <a class="login-back" href="/">Volver a DevCenterX</a>',
            how + '<a class="login-back" href="/">Volver a DevCenterX</a>', 1)
    if "<h1>Tareas del agente</h1>" in tareas_live:
        tareas_live = tareas_live.replace(
            "<h1>Tareas del agente</h1>", '<h1 data-split>Tareas del agente</h1>', 1)
    if 'src="/motion.js"' not in tareas_live:
        tareas_live = tareas_live.replace(
            "</body>", '  <script src="/motion.js" defer></script>\n</body>', 1)
    tareas_html.write_text(
        tareas_live.replace(theme_meta_old, theme_meta_new),
        encoding="utf-8")

    # --- Movimiento (revelado, cifras y micro-transiciones) ---
    (LANDING / "motion.js").write_text(
        (PATCH / "motion.js").read_text(encoding="utf-8"), encoding="utf-8")

    # --- Home: portada nueva (HTML propio, sin depender del HTML vivo) ---
    p = LANDING / "index.html"
    live = p.read_text(encoding="utf-8")
    head, rest = live.split("<body>", 1)
    _, tail = rest.split("</body>", 1)
    if 'family=Instrument+Sans' not in head:
        head = head.replace("</head>", font_links + "</head>", 1)
    head = head.replace(theme_meta_old, theme_meta_new)
    home_html = (
        head + "<body>\n" + home_body +
        '  <script src="/motion.js" defer></script>\n</body>' + tail)
    p.write_text(home_html, encoding="utf-8")

    # --- Ecosistemas: misma cabecera y pie, con el mapa completo ---
    (LANDING / "ecosistemas.html").write_text(
        build_ecosistemas(home_html, section), encoding="utf-8")
    (LANDING / "ecosistemas-detail.js").write_text(
        (PATCH / "ecosistemas-detail.js").read_text(encoding="utf-8"),
        encoding="utf-8")

    # --- Estilos: la web pública usa dos hojas (styles.css y styles-2.css).
    # styles.css se conserva tal cual llega; los parches van en styles-2.css,
    # que carga después, para mantener el orden de cascada. El bloque propio
    # sustituye al anterior (entre .eco-section y la página 404) sin duplicar.
    eco_css = (PATCH / "ecosistemas-styles.css").read_text(encoding="utf-8")
    detail_css = (PATCH / "ecosistemas-detail.css").read_text(encoding="utf-8")
    scale_css = (PATCH / "ecosistemas-detail-scale.css").read_text(encoding="utf-8")
    home_css = (PATCH / "home-v2.css").read_text(encoding="utf-8")
    header_css = (PATCH / "home-header-fix.css").read_text(encoding="utf-8")
    motion_css = (PATCH / "motion.css").read_text(encoding="utf-8")
    chunks = (
        "\n\n/* ============================================================\n"
        "   Ecosistemas — mapa central de apps, redes y agentes de IA\n"
        "   ============================================================ */\n" +
        eco_css +
        "\n\n" + detail_css +
        "\n\n" + scale_css +
        "\n\n/* Ecosistemas CTA */\n.eco-cta { display: flex; justify-content: center; margin-top: 28px; }\n" +
        "\n" + home_css +
        "\n" + header_css +
        "\n\n" + theme_css +
        "\n\n" + motion_css)
    sheet2 = LANDING / "styles-2.css"
    sheet2_src = sheet2.read_text(encoding="utf-8")
    starts = [i for i in (sheet2_src.find("\n.eco-section {"),
                          sheet2_src.find("\n/* Ecosistemas —")) if i != -1]
    assert starts, "styles-2.css: no se encontró el inicio del bloque propio"
    start = min(starts)
    end = sheet2_src.find("\n/* Página 404 */")
    if end == -1:
        end = len(sheet2_src)
    assert end > start, "styles-2.css: marcador final no válido"
    sheet2.write_text(
        sheet2_src[:start].rstrip() + "\n" + chunks + "\n" + sheet2_src[end:],
        encoding="utf-8")

    # --- Tareas: misma paleta global al final de su hoja (sin duplicar en cada rebuild) ---
    tareas_css = LANDING / "tareas.css"
    tareas_base = tareas_css.read_text(encoding="utf-8")
    theme_marker = "/* ============================================================\n   Tema global — pizarra azul profundo + cobre apagado"
    tidx = tareas_base.find(theme_marker)
    if tidx != -1:
        tareas_base = tareas_base[:tidx].rstrip()
    tareas_tune = (PATCH / "tareas-antislop.css").read_text(encoding="utf-8")
    tareas_css.write_text(tareas_base + "\n\n" + theme_css + "\n\n" + tareas_tune, encoding="utf-8")
    print("landing rebuilt")


if __name__ == "__main__":
    main()
