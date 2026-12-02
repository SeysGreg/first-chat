#!/usr/bin/env bash
# Un aperçu local de la console avec des données d'exemple, pour travailler sur l'interface sans toucher au Worker en
# ligne ni à sa base. La première fois, crée une base D1 jetable dans .wrangler/preview (schéma + toutes les migrations
# + scripts/preview-seed.mjs), puis lance `wrangler dev --local`. Connecte-toi sur http://localhost:8791/login avec le
# mot de passe de .dev.vars (créé ici s'il manque ; uniquement pour l'aperçu, ignoré par git).
#
#   bash scripts/preview.sh           # démarre (crée la base d'exemple si elle n'existe pas)
#   bash scripts/preview.sh --reset   # recrée d'abord la base d'exemple
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules ] || npm install --no-audit --no-fund
DIR=.wrangler/preview
DB="$(node -e 'console.log(require("fs").readFileSync("wrangler.jsonc","utf8").match(/"database_name":\s*"([^"]+)"/)[1])')"
if [ "${1:-}" = "--reset" ] || [ ! -f "$DIR/seeded" ]; then
  rm -rf "$DIR" && mkdir -p "$DIR"
  run() { npx wrangler d1 execute "$DB" --local --persist-to "$DIR" -y "$@" >/dev/null; }
  run --file schema.sql
  for f in $(ls migrations/*.sql | sort); do run --file "$f"; done
  node scripts/preview-seed.mjs > "$DIR/seed.sql"
  run --file "$DIR/seed.sql"
  touch "$DIR/seeded"
fi
if [ ! -f .dev.vars ]; then
  printf 'ADMIN_PASSWORD=preview-%s\nREVIEW_PASSWORD=preview-review\nINBOUND_SECRET=dev\nMETA_VERIFY_TOKEN=dev\nMETA_APP_SECRET=dev-app-secret\nANTHROPIC_API_KEY=dev\n' "$(openssl rand -hex 6)" > .dev.vars
  echo "Fichier .dev.vars créé : le mot de passe de l'aperçu est la valeur ADMIN_PASSWORD qu'il contient."
fi
exec npx wrangler dev --local --port "${PORT:-8791}" --persist-to "$DIR"
