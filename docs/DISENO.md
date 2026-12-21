# Diseño DevCenterX — simple y profesional

Sistema en `styles/simple.css` (se carga al final) y `styles/mobile.css` (celular).
Para pantallas nuevas, seguir estas reglas antes de inventar estilos:

1. **Una acción principal por pantalla.** Lo demás, secundario o fuera.
2. **Un acento**: rojo DevCenterX `#e63b32`. El resto, neutros.
   El color comunica estado o categoría, nunca decora.
3. **Espaciado en múltiplos de 4.** Aire antes que bordes.
4. **Superficies planas**: borde de 1px, sin brillos ni degradados.
   Sombra solo en lo que flota: menús, modales, barra móvil.
5. **Dos radios**: 12px controles, 16px tarjetas.
6. **Texto corto**: un tamaño por nivel, títulos con peso, secundario
   gris. Si un texto no ayuda a decidir, se quita.
7. **Movimiento útil**: 160ms al tocar. Sin animaciones infinitas
   decorativas; solo carga y estado.
8. **Iconos uniformes**: mismo tamaño y trazo, contenedor neutro.
9. **Celular primero en lo esencial**: botones de 44px, campos de
   16px (sin zoom), zonas seguras y navegación inferior en la app.
10. **Tema claro y oscuro** con los mismos tokens; probar ambos.

Al añadir una pantalla: reutilizar botones, tarjetas y campos del
sistema. Si algo necesita un estilo nuevo, primero preguntarse qué
se puede quitar.
