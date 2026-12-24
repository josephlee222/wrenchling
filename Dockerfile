# Publishes the game as a plain website. Coolify builds this for https://wrench.cat2.link
FROM node:22-alpine AS pack
WORKDIR /game
COPY site site
COPY deploy deploy
RUN node deploy/pack.js site dist

FROM nginx:1.29-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=pack /game/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/version.txt || exit 1
