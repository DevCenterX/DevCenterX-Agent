# Sistema visual de DevCenterX

## Objetivo

Unificar la experiencia visual sin mezclar estilos con lógica de negocio ni romper los flujos existentes. La primera fase introduce tokens compartidos y una nueva composición para la pantalla de inicio; las siguientes fases aplicarán el mismo lenguaje al chat, editor, autenticación y módulos restantes.

## Lenguaje visual

- **Base:** superficies oscuras azul-negruzcas, variante clara de alto contraste y fondos sin ruido visual.
- **Acentos:** azul para acciones principales y cian para estados activos, foco y detalles de identidad.
- **Tipografía:** Inter como base de interfaz; IBM Plex Sans y JetBrains Mono se conservan donde el editor lo necesita.
- **Superficies:** tarjetas con borde sutil, radios consistentes y sombras moderadas. El desenfoque se reserva para navegación flotante.
- **Movimiento:** transiciones cortas y discretas; se respeta `prefers-reduced-motion`.

## Distribución de la aplicación

| Área | Propósito | Jerarquía |
| --- | --- | --- |
| `agent.html` | Presentación pública | Navegación, propuesta principal, demostración, características, ecosistema y CTA |
| `login/` y `create/` | Acceso | Formulario como foco; marca y contexto como apoyo |
| `index.html` | Espacio de trabajo | Saludo y compositor de IA, accesos rápidos, proyectos recientes y documentos |
| `Apps/` | Proyectos | Búsqueda y filtros antes del catálogo |
| `Programar/` | Editor | Proyecto y acciones arriba; archivos y chat a la izquierda; código y preview al centro |
| `chat/` | Conversación | Historial secundario, conversación central y compositor fijo |
| `Published-apps/` | Publicaciones | Resumen, lista de despliegues y métricas |
| `Usage/` | Consumo | Uso actual, límites y actividad |
| `Ajustes/` y `account/` | Preferencias | Agrupación por tarea y acciones destructivas aisladas |

## Reglas de composición

1. Una sola acción primaria por vista.
2. Mantener el contenido principal en un ancho legible; las herramientas densas pueden usar todo el ancho.
3. El sidebar debe ser consistente en ancho, estados, espaciado y navegación entre los módulos del panel.
4. En móvil, los paneles laterales se convierten en navegación temporal y las cuadrículas pasan a una columna.
5. Los estados de foco, activo, deshabilitado, carga y error deben ser distinguibles sin depender solo del color.

## Estructura técnica propuesta

La estructura actual tiene páginas y recursos con responsabilidades repetidas. La reorganización debe hacerse después de mapear imports, rutas y despliegues:

- `styles/`: tokens, componentes base y estilos compartidos.
- `api/`: funciones de servidor y proveedores externos.
- módulos funcionales existentes: chat, editor, proyectos, publicación, cuenta y ajustes.
- `docs/`: decisiones de arquitectura, guías de interfaz y documentación de uso.
- recursos estáticos: imágenes, iconos y fuentes.
- artefactos de compilación: generados en despliegue, no editados como fuente.

## Refactor por etapas

1. **Fundación visual:** tokens compartidos, accesibilidad, navegación y composición de Inicio. Sin cambios en APIs ni persistencia.
2. **Módulos:** aplicar patrones compartidos a Apps, Ajustes, Publicaciones, Uso, Cuenta, Chat y Editor.
3. **Estructura:** unificar las dos ubicaciones de `crear-app` solo después de verificar enlaces, rewrites y referencias.
4. **Limpieza:** retirar archivos generados/versionados o duplicados únicamente después de comprobar el flujo de Vercel y el uso real de cada archivo.
5. **Validación:** build, rutas críticas, acceso, creación de app, guardado, chat, editor, publicación y pruebas responsive.

## Límite de esta fase

Los cambios de esta primera entrega son visuales. No se alteran la autenticación, las claves, los endpoints, la lógica del chat, el almacenamiento ni la publicación. La limpieza de rutas y archivos se deja para una fase separada para evitar perder funcionalidad por borrar duplicados que todavía estén en uso.
