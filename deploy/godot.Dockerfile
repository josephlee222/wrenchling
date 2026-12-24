# Builds the Godot version from godot/ and publishes it as a plain website, in place of the first browser game.
# Not in use yet: Coolify builds the file named Dockerfile. The switch is `cp deploy/godot.Dockerfile Dockerfile` on main, see NOTES.md.
# Try it: docker build -f deploy/godot.Dockerfile -t wrenchling . && docker run --rm -p 8080:80 wrenchling
FROM python:3.13-slim AS godot
COPY deploy/get_godot.py /
RUN python3 /get_godot.py /usr/local/bin /root/.local/share/godot/export_templates
WORKDIR /game
COPY godot godot
RUN godot --headless --path godot --import && godot/tools/build.sh Browser

FROM node:22-alpine AS pack
WORKDIR /game
COPY deploy deploy
COPY --from=godot /game/godot/build/web web
# The two big files are squeezed once, here, instead of again for every visitor
RUN node deploy/pack.js web dist && gzip -9 -k dist/index.wasm dist/game.txt dist/index.js

FROM nginx:1.29-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=pack /game/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/version.txt || exit 1
