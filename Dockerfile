# ---------------------------------------------------------------------------
# Front Angular — image de production (Dokploy / tout hébergeur Docker)
# 1. construction de l'application (Node 22)
# 2. service des fichiers par Nginx (non-root, port 8080)
# L'API est appelée sur le même domaine (/api) : Dokploy (Traefik) envoie
# /api vers le conteneur de l'API et le reste vers celui-ci.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Clé Sentry du front (publique, facultative) : argument de construction dans Dokploy
ARG SENTRY_DSN=""
RUN if [ -n "$SENTRY_DSN" ]; then sed -i "s|sentryDsn: ''|sentryDsn: '$SENTRY_DSN'|" src/environments/environment.ts; fi \
    && npx ng build --configuration production

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=construction /app/dist/myfront/browser /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
