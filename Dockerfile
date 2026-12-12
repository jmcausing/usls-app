# One small image: build the web app, serve it with a zero-dependency Node server. No database needed.
FROM node:22-alpine AS web
WORKDIR /w
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund --legacy-peer-deps
COPY web/ ./
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production PORT=8080 WEB_DIR=/app/web TZ=Asia/Manila
WORKDIR /app
COPY server/server.mjs ./server.mjs
COPY --from=web /w/dist ./web
USER node
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server.mjs"]
