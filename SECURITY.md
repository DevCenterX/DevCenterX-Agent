# Seguridad de DevCenterX Agent

## Modelo de seguridad

- **Tu clave, tu navegador.** El modelo de IA de cada usuario (BYOK) se
  guarda solo en su navegador y las peticiones van directo a su proveedor.
  DevCenterX no recibe ni almacena claves de usuarios.
- **Vista previa aislada.** El código generado se ejecuta en un `iframe`
  con `sandbox` sin `allow-same-origin`: no puede leer `localStorage`,
  tokens de sesión ni la clave del usuario.
- **API privada autenticada.** Los endpoints de servidor exigen token de
  Firebase verificado (firma RS256, audiencia, emisor y expiración), origen
  exacto, límite de ritmo y payload reconstruido (solo texto, sin tools ni
  archivos remotos). El respaldo Gemini del servidor solo acepta modelos
  conocidos de bajo costo.
- **Publicación acotada.** Los despliegues van en un espacio de nombres por
  usuario, solo archivos estáticos validados, con escaneo anti-suplantación
  y anti-mineros. Solo el dueño puede borrar su proyecto.
- **Firestore cerrado.** `firestore.rules`: cada usuario solo lee/escribe lo
  suyo, nadie puede auto-asignarse plan o límites, y todo lo demás se deniega.
- **Cabeceras y CSP** en `vercel.json`, CDN con versión fija e integridad
  SRI, y `.vercelignore` para que código interno, pruebas, respaldos y notas
  nunca se publiquen en la web.

## Acciones del operador (consolas, no código)

1. **Firestore:** desplegar `firestore.rules` (Firebase Console > Firestore
   > Reglas, o `firebase deploy --only firestore:rules`).
2. **Firebase Auth:** dejar solo los dominios autorizados reales
   (`devcenterx-agent.vercel.app` y tu dominio), activar protección contra
   enumeración de correos y valorar App Check.
3. **Clave web de Firebase:** en Google Cloud, restringirla por referrer
   HTTP a tus dominios y solo a las APIs de Firebase que usas. Es un
   identificador público, pero restringida deja de servir en otros sitios.
4. **Vercel:** token con el alcance mínimo posible, variables de entorno
   solo en producción y rotación si alguna vez se compartió.
5. **GitHub:** Dependabot activo (`.github/dependabot.yml`), rama `main`
   protegida y alertas de secretos activadas.

## Límites honestos

Ninguna app web puede prometer “cero vulnerabilidades para siempre”. Quedan
riesgos conocidos y acotados: los scripts inline heredados obligan a
`'unsafe-inline'` en la CSP, la clave BYOK en `localStorage` depende de que
no haya XSS (por eso la vista previa va aislada y el markdown se escapa), y
el límite de ritmo en memoria es por instancia. La defensa es capas +
pruebas (`npm test`) + actualizaciones semanales de dependencias.

## Reportar un problema

Abre un issue privado en GitHub o contacta al mantenedor. No publiques
claves ni datos de usuarios en el reporte.

## Backend y cookies (2026-12-21)

- Sesión con cookie `__Host-dcx_session`: HttpOnly, Secure,
  SameSite=Strict, Path=/, 12 horas, firmada con HMAC-SHA256
  (`SESSION_SECRET` recomendado en Vercel). JavaScript no puede leerla.
- Mutaciones con cookie exigen cabecera `X-DCX-Request: 1` (CSRF),
  además de origen exacto permitido y CORS con credenciales solo ahí.
- Sin cookies de rastreo ni publicidad: solo la cookie esencial de
  sesión. Preferencias (tema, modelo BYOK) viven en el navegador.
- API: límite de tamaño y tipo JSON, ritmo por usuario/IP con
  cabeceras `X-RateLimit-*` y `Retry-After`, `X-Request-Id` en cada
  respuesta y registro estructurado sin secretos ni correos.
- Claves de proveedores en cabecera, nunca en la URL. Peticiones
  salientes sin redirecciones y sin referrer.
- `GET /api/health` para monitoreo y `/.well-known/security.txt`.
