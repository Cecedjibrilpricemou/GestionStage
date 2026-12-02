# ---------------------------------------------------------------------------
# Front Angular — image de production (Dokploy / tout hébergeur Docker)
# 1. construction de l'application (Node 22) : partie navigateur + serveur
# 2. exécution du serveur Node (rendu serveur des pages publiques), port 8080
# Traefik (Dokploy) envoie /api vers le conteneur de l'API et le reste ici.
# Variables d'exécution :
#   SITE_URL    adresse publique, ex. https://emploistage.com (liens canoniques,
#               aperçus de partage, domaine autorisé pour le rendu serveur)
#   API_INTERNE adresse de l'API sur le réseau Docker, ex. http://api:8080
#   INDEXATION  « non » en préproduction : robots exclus, aucune page indexée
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

FROM node:22-alpine
ENV NODE_ENV=production PORT=8080
WORKDIR /app
# Le serveur est autonome (dépendances incluses dans le build) : seul dist/ est copié
COPY --from=construction --chown=node:node /app/dist/myfront ./dist/myfront
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD wget -qO /dev/null http://127.0.0.1:8080/robots.txt || exit 1
CMD ["node", "dist/myfront/server/server.mjs"]
