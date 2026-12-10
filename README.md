# DevCenterX Agent

Plataforma web para crear, programar, editar, documentar y publicar aplicaciones con asistencia de inteligencia artificial.

## Arquitectura actual

El proyecto mantiene una arquitectura multipágina basada en HTML, CSS y JavaScript, con endpoints serverless de Vercel y Firebase Authentication / Firestore para cuentas y persistencia.

| Área | Ubicación |
| --- | --- |
| Landing pública | `agent.html`, `agent.css`, `agent.js` |
| Dashboard | `index.html`, `style.css`, `script.js` |
| Sistema visual compartido | `styles/design-system.css`, `styles/module-polish.css` |
| Chat | `chat/` |
| Editor full-stack | `Programar/` |
| Creación de proyectos | `Programar/crear-app/` |
| Apps y archivos | `Apps/` |
| Publicaciones | `Published-apps/` |
| Consumo y uso | `Usage/` |
| Preferencias | `Ajustes/` |
| Cuenta | `account/` |
| Acceso y registro | `login/`, `create/` |
| Documentación | `docs/` |
| API de servidor | `api/` |
| Seguridad y validadores de API | `lib/api-security.js` |

Las rutas heredadas se conservan mientras se comprueba su uso. No se deben eliminar directorios duplicados ni archivos estáticos hasta confirmar todas sus referencias y los enlaces publicados.

## Requisitos

- Node.js 20 o posterior.
- npm compatible con el lockfile v3.
- Cuenta Firebase configurada para Authentication y Firestore.
- Variables de entorno server-side necesarias para las funciones que se utilicen.

## Desarrollo local

Instala dependencias usando el lockfile:

```bash
npm ci
```

Inicia Vite:

```bash
npm run dev
```

Para validar los archivos JavaScript y JSON:

```bash
npm run check
```

Para ejecutar las pruebas:

```bash
npm test
```

Para generar la compilación de Vite:

```bash
npm run build
```

Para servir la compilación local:

```bash
npm run preview
```


## Modelos Gemini

El asistente usa identificadores estables actuales para evitar depender de modelos retirados o alias que pueden cambiar: Gemini 3.8 Flash para programación, agente y tareas generales; Gemini 3.5 Flash-Lite para consultas ligeras. Los modelos los puede actualizar el equipo cuando Google publique nuevas versiones estables.

## API y seguridad

Los endpoints privados requieren un token de Firebase Authentication enviado como:

```http
Authorization: Bearer <Firebase ID token>
```

El servidor verifica la firma RS256 del token, las claims de Firebase (proyecto, emisor, expiración e identidad) y obtiene el UID desde el token validado. Un ID escrito en `localStorage` no autentica una solicitud.

| Ruta | Método | Uso |
| --- | --- | --- |
| `/api/ChatGemini` | POST | Proxy autenticado para conversaciones con Gemini |
| `/api/gemini` | POST | Generación de código y contenido |
| `/api/deploy` | POST | Despliegue de proyectos estáticos |
| `/api/delete-project` | DELETE | Eliminación de despliegues propios |
| `/api/getGeminiKey` | GET | Endpoint legado deshabilitado (410) |

La capa de servidor también controla el origen, valida esquemas y tamaños, limita solicitudes por usuario, aplica tiempo máximo a llamadas externas y normaliza errores. El limitador en memoria sirve como protección básica por instancia; para cuotas globales se necesita un almacén compartido como Redis o Vercel KV.

El servicio de publicación crea nombres de proyecto con un espacio de nombres derivado del UID autenticado. La API solo permite borrar proyectos con dicho espacio de nombres. Las publicaciones anteriores deben volver a publicarse antes de habilitar su eliminación desde la nueva interfaz.

## Variables de entorno

Configura estos valores en Vercel, nunca en el código del navegador:

- `VERCEL_TOKEN`: token utilizado exclusivamente por las funciones de servidor para crear y eliminar despliegues.
- `GEMINI_API_PG`: clave del proveedor usada por el generador.
- `GEMINI_KEY_CHAT`: clave fallback para el proxy de chat cuando el usuario no aporta su propia clave.
- `FIREBASE_PROJECT_ID`: opcional; por defecto el proyecto Firebase usado por la aplicación.

La configuración web de Firebase visible en el cliente es configuración pública del SDK. No sustituyas esta configuración por credenciales de cuenta de servicio ni publiques claves de servicio, tokens de Vercel o secretos privados.

## Despliegue y CI

Vercel sirve la aplicación desde el directorio raíz y ejecuta las funciones de `api/`. GitHub Actions ejecuta validación de sintaxis, pruebas de seguridad y build de Vite para cada push y pull request.

La vista previa se despliega desde ramas distintas de `main`. Los cambios visuales, de backend y de estructura deben verificarse en preview antes de integrarse a producción.

## Documentación de mantenimiento

- [Sistema visual](docs/UI-REDESIGN.md)
- [Seguridad de API](docs/API-SECURITY.md)

Antes de modificar rutas, autenticación, Firestore o publicación, revisa estos contratos y conserva compatibilidad con los proyectos existentes.
