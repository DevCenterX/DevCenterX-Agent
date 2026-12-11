# API security and stability

## Authentication boundary

Private API operations require a Firebase Authentication ID token in the `Authorization: Bearer` header. The backend validates the token signature against Google's Firebase signing certificates and checks the Firebase project audience, issuer and expiry. The UID is derived from the verified token, never from a localStorage value.

## CORS and API boundaries

API handlers validate the complete HTTPS origin and allow only the production domains and DevCenterX Vercel preview hostnames. CORS is a browser boundary, not authentication; a valid Firebase token is required for protected operations.

## Deployments

- Deploy requests are authenticated and rate-limited per UID using a best-effort in-memory guard.
- Each project slug is namespaced with a short SHA-256-derived owner fingerprint.
- Static deployment files are validated for path traversal, duplicate paths, hidden files, server-function folders and project configuration manifests.
- File-count, individual-file and total-size limits are enforced.
- The Vercel token remains server-side and is never returned to a client.
- Project deletion is restricted to the requesting user's namespace. Existing pre-namespace projects are intentionally not deletable through the new endpoint until redeployed into the account-scoped namespace.

## Operational limits

The in-memory rate limiter protects a warm serverless instance, not the entire distributed deployment. For strict global quotas, connect Vercel KV or Upstash Redis and enforce per-user budgets there.

## Validation

Run `npm run check`, `npm test` and `npm run build`. GitHub Actions runs all three on pushes and pull requests.
