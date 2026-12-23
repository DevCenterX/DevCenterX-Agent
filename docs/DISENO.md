# Diseño DevCenterX — estilo oficial

Orden de Justin (2026-12-22): el estilo oficial es obligatorio en todas las
pantallas de todos sus proyectos. No cambiar la paleta ni la tipografía sin
que Justin lo pida.

La capa oficial vive en `styles/theme-2026.css` (se carga al final de cada
página, después de `styles/simple.css` y `styles/mobile.css`) y el movimiento
de la portada en `scripts/theme-motion.js`. Los tokens oficiales se declaran
en la sección 1–3 de esa hoja y el resto de hojas (incluida `landing-patch/`
de la landing pública) solo se consume a través de ellos.

## Paleta oficial

| Uso | Oscuro | Claro |
| --- | --- | --- |
| Fondo | `#0a0f16` | `#eef1f4` |
| Fondo elevado / bandas | `#0d131c` | `#e7ebf0` |
| Tarjetas y superficies | `#111823` | `#fbfcfe` |
| Superficie alta (hover, inputs) | `#151d2a` | `#e3e8ee` |
| Texto principal | `#e9eef5` | `#16212e` |
| Texto secundario | `#9aa6b6` | `#4a5767` |
| Acento (acción principal) | `#ff6257` | `#b3261e` |
| Acento hover | `#ff7b70` | `#8f1c16` |
| Texto sobre acento | `#0a0f16` | `#ffffff` |
| Cobre (solo marcos de marca) | `#c99578` | `#8a5a3e` |
| Error / peligro | `#e09a94` | `#a5473f` |
| Éxito | `#6aa391` | `#246050` |

- Contraste mínimo 4.5:1 en texto y controles. Nada de gris sobre gris.
- El cobre solo se usa en marcos de marca (por ejemplo, el marco del logo en
  el cierre de la portada). No se usa como color de texto ni de botones.
- Las hojas de estilo heredadas no deben declarar colores nuevos: si hace
  falta un color, se añade un token en `styles/theme-2026.css`.

## Tipografía

- **Instrument Sans** en toda la interfaz (titulares, texto, botones y
  controles). Se carga en el `<head>` de la portada y en la hoja oficial.
- **IBM Plex Mono** solo para cifras, contadores, índices, código y
  etiquetas técnicas cortas. Nunca para párrafos ni titulares.

## Modo claro y oscuro

- Automático según `prefers-color-scheme` cuando el usuario no eligió tema.
- La elección explícita del usuario (clase `light-theme` / `dark-theme` o
  `data-theme="light"` / `"dark"`) manda sobre el sistema.
- Las páginas nuevas deben cargar `styles/theme-2026.css` al final del
  `<head>` y no fijar `data-theme="dark"` ni clases de tema en el HTML.

## Reglas

1. **Una acción principal por pantalla.** Lo demás, secundario o fuera.
2. **Un acento**: el rojo oficial de la tabla. El resto, neutros.
   El color comunica estado o categoría, nunca decora.
3. **Espaciado en múltiplos de 4.** Aire antes que bordes.
4. **Superficies planas**: borde de 1px, sin brillos ni degradados.
   Sombra solo en lo que flota: menús, modales, barra móvil.
5. **Dos radios**: 12px controles, 16px tarjetas.
6. **Texto corto**: un tamaño por nivel, títulos con peso, secundario
   legible. Nada de gris sobre gris, texto cortado ni scroll horizontal.
7. **Movimiento sobrio**: 150–700 ms, solo con `transform` y `opacity`,
   respetando `prefers-reduced-motion`. Revelado escalonado al scroll,
   titulares con máscara, línea que se dibuja, halo al cursor en puntero
   fino y micro-interacciones. Nada que parpadee o gire sin parar (salvo
   indicadores de carga reales).
8. **Iconos grandes y uniformes**: mismo tamaño y trazo, contenedor
   neutro. Logos oficiales sin fondo.
9. **Celular**: sin panel lateral, navegación inferior, botones de
   44px, campos de 16px (sin zoom) y zonas seguras.
10. **Tema claro y oscuro** con los mismos tokens; probar ambos.

Al añadir una pantalla: reutilizar botones, tarjetas y campos del
sistema. Si algo necesita un estilo nuevo, primero preguntarse qué
se puede quitar. No tocar `landing/` ni `landing-patch/` (la landing
pública se genera desde ahí) salvo lo mínimo compartido y sin romper sus
pruebas.
