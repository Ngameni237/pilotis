# Image de production : Node.js 22 (SQLite intégré), utilisateur non root, données dans /data.
FROM node:22-alpine
WORKDIR /srv/pilotis
ENV NODE_ENV=production MODE=production HOST=0.0.0.0 PORT=3000 DATA_DIR=/data HTTPS=1 TRUST_PROXY=1
COPY server/ ./server/
COPY modules/ ./modules/
COPY public/ ./public/
COPY package.json ./
RUN mkdir -p /data && chown -R node:node /data /srv/pilotis
USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
