# Diseño DevCenterX — estilo oficial

Orden de Justin (2026-12-22): estilo oficial obligatorio en todos los
proyectos. No cambiar paleta ni tipografía sin que Justin lo pida.
Sistema en `styles/simple.css` (se carga al final; la capa oficial va
al final de esa hoja) y `styles/mobile.css` (celular).

## Paleta oficial

- Oscura: fondo `#0a0f16`, tarjetas `#111823`, texto `#e9eef5`,
  secundario `#9aa6b6`, acento `#ff6257` (hover `#ff7b70`).
- Clara: fondo `#eef1f4`, tarjetas `#fbfcfe`, texto `#16212e`,
  secundario `#4a5767`, acento `#b3261e` (hover `#8f1c16`).
- Cobre `#c99578` (oscuro) / `#8a5a3e` (claro): solo marcos de marca.
- Claro/oscuro automático según el sistema, con elección del usuario.

## Tipografía

- Instrument Sans en toda la interfaz.
- IBM Plex Mono solo para cifras y código.

## Reglas

1. **Una acción principal por pantalla.** Lo demás, secundario o fuera.
2. **Un acento**: el rojo oficial de arriba. El resto, neutros.
   El color comunica estado o categoría, nunca decora.
3. **Espaciado en múltiplos de 4.** Aire antes que bordes.
4. **Superficies planas**: borde de 1px, sin brillos ni degradados.
   Sombra solo en lo que flota: menús, modales, barra móvil.
5. **Dos radios**: 12px controles, 16px tarjetas.
6. **Texto corto**: un tamaño por nivel, títulos con peso, secundario
   legible. Nada de gris sobre gris, texto cortado ni scroll horizontal.
7. **Movimiento sobrio**: 150–700 ms, respetando
   `prefers-reduced-motion`.
8. **Iconos grandes y uniformes**: mismo tamaño y trazo, contenedor
   neutro. Logos oficiales sin fondo.
9. **Celular**: sin panel lateral, navegación inferior, botones de
   44px, campos de 16px (sin zoom) y zonas seguras.
10. **Tema claro y oscuro** con los mismos tokens; probar ambos.

Al añadir una pantalla: reutilizar botones, tarjetas y campos del
sistema. Si algo necesita un estilo nuevo, primero preguntarse qué
se puede quitar.
