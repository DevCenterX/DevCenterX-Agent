# DevCenterX Agent

Plataforma web **gratuita** para crear, programar, editar, documentar y publicar aplicaciones con asistencia de inteligencia artificial. Sin planes ni límites de apps o mensajes: cada usuario conecta **su propio modelo** (clave gratuita de Gemini, Groq u OpenRouter, otro proveedor, u Ollama/LM Studio en su computadora) y su clave nunca pasa por los servidores de DevCenterX.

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
| Tu modelo (BYOK) | `scripts/byok-models.js`, `scripts/byok-settings.js`, [docs/TU-MODELO.md](docs/TU-MODELO.md) |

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


## Tu modelo de IA (BYOK)

En **Ajustes → Tu modelo de IA** cada usuario elige proveedor y modelo:
Gemini, OpenRouter (modelos `:free`), Groq, Mistral, Cerebras, OpenAI,
Anthropic Claude, Ollama y LM Studio locales, o cualquier endpoint compatible
con OpenAI. La clave se guarda solo en su navegador y las peticiones van
directo a su proveedor; se usa en Chat, Programar y Docs. Detalle y límites
de cada proveedor en [docs/TU-MODELO.md](docs/TU-MODELO.md).

Las claves Gemini del servidor (`GEMINI_API_PG`, `GEMINI_KEY_CHAT`) son solo
un respaldo opcional del operador para usuarios sin modelo propio. Sin ellas,
la plataforma sigue funcionando con el modelo de cada usuario.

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

- `VERCEL_TOKEN`: token utilizado exclusivamente por las funciones de servidor para crear y eliminar despliegues (único costo del operador, con límite de ritmo anti-abuso).
- `GEMINI_API_PG` (opcional): respaldo de generación para usuarios sin modelo propio.
- `GEMINI_KEY_CHAT` (opcional): respaldo de chat para usuarios sin modelo propio.

Ver `.env.example`.
- `FIREBASE_PROJECT_ID`: opcional; por defecto el proyecto Firebase usado por la aplicación.

La configuración web de Firebase visible en el cliente es configuración pública del SDK. No sustituyas esta configuración por credenciales de cuenta de servicio ni publiques claves de servicio, tokens de Vercel o secretos privados.

## Despliegue y CI

Vercel sirve la aplicación desde el directorio raíz y ejecuta las funciones de `api/`. GitHub Actions ejecuta validación de sintaxis, pruebas de seguridad y build de Vite para cada push y pull request.

La vista previa se despliega desde ramas distintas de `main`. Los cambios visuales, de backend y de estructura deben verificarse en preview antes de integrarse a producción.

## Documentación de mantenimiento

- [Sistema visual](docs/UI-REDESIGN.md)
- [Seguridad de API](docs/API-SECURITY.md)

Antes de modificar rutas, autenticación, Firestore o publicación, revisa estos contratos y conserva compatibilidad con los proyectos existentes.
