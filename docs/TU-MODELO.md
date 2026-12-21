# Tu modelo de IA (gratis, con tu clave)

DevCenterX no cobra planes ni pone límites de apps o mensajes. La IA funciona
con el modelo que cada usuario conecta en **Ajustes → Tu modelo de IA**, y se
usa en Chat, Programar y Docs.

## Cómo funciona

- La clave se guarda **solo en el navegador del usuario** (`localStorage`,
  clave `devcenterx_byok_v1`).
- Las peticiones van **directo del navegador al proveedor elegido**.
  DevCenterX no recibe, no guarda y no puede ver esa clave.
- Por eso la clave debe usarse solo en dispositivos propios: cualquier script
  de la página podría leer `localStorage`. No pegues claves en computadoras
  compartidas y bórrala desde Ajustes cuando ya no la uses ahí.
- Los límites y costos que apliquen son los del proveedor del usuario.

## Proveedores incluidos

| Proveedor | Costo típico | Notas |
| --- | --- | --- |
| Google Gemini | Gratis sin tarjeta (AI Studio) | Recomendado para empezar |
| OpenRouter | Modelos `:free` gratis | El catálogo gratuito cambia; revisa el modelo |
| Groq | Plan gratuito sin tarjeta | Muy rápido; límites por modelo |
| Mistral / Cerebras | Según tu cuenta | Revisa si tu cuenta tiene nivel gratuito o de prueba |
| OpenAI / Anthropic | Sin nivel gratuito de API | Consume saldo de tu cuenta |
| Ollama / LM Studio | Gratis y privado | El modelo corre en tu computadora |
| Personalizado | Según tu endpoint | Compatible con OpenAI (`/chat/completions`) y con CORS |

El nombre del modelo siempre es editable: si un proveedor retira o renombra
un modelo, el usuario escribe el nuevo sin esperar una actualización.

## Modelos locales

- **Ollama:** instala Ollama, descarga un modelo (`ollama pull llama3.1`) y
  déjalo abierto. URL por defecto: `http://localhost:11434/v1`.
- **LM Studio:** carga un modelo e inicia su servidor local.
  URL por defecto: `http://localhost:1234/v1`.
- `http://` solo se acepta en `localhost` / `127.0.0.1`; los servicios en
  línea deben usar `https://`.

## Respaldo del servidor (opcional)

Si el operador configura `GEMINI_API_PG` / `GEMINI_KEY_CHAT` en Vercel, esas
claves actúan solo como respaldo para usuarios sin modelo propio. Sin esas
variables, la plataforma sigue funcionando con el modelo de cada usuario y
los mensajes guían a Ajustes. Publicar apps usa `VERCEL_TOKEN` del operador
con límite de ritmo anti-abuso; es el único costo que no pasa al usuario.
