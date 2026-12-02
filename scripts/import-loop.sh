#!/bin/zsh
# Charge dans la base D1 en ligne les morceaux .sql numérotés du backfill au fur et à mesure qu'ils arrivent, du plus
# ancien au plus récent, pour que la Messagerie se remplisse pendant la récupération. Chaque morceau est d'abord testé sur
# une base locale jetable ; un morceau qui échoue reste en place et est retenté au passage suivant (chaque requête peut
# être rejouée sans risque). D1 bloque les écritures pendant chaque import de fichier, donc les morceaux sont espacés ;
# ce que le trafic en direct perd pendant ce temps est rattrapé par la synchro des DM manqués (src/sync.ts). Les morceaux
# chargés vont dans <out>/loaded/. S'arrête quand la récupération est finie et qu'il ne reste rien.
# Utilisation : scripts/import-loop.sh .backfill/out
set -u
cd "$(dirname "$0")/.."
out=$1
mkdir -p "$out/loaded"
while true; do
  for f in $(ls "$out"/*.sql 2>/dev/null | sort); do
    node -e '
      const { DatabaseSync } = require("node:sqlite"); const fs = require("fs");
      const db = new DatabaseSync(":memory:");
      db.exec(fs.readFileSync("schema.sql", "utf8"));
      for (const m of fs.readdirSync("migrations").filter((x) => x.endsWith(".sql")).sort()) db.exec(fs.readFileSync("migrations/" + m, "utf8"));
      db.exec(fs.readFileSync(process.argv[1], "utf8"));' "$f" || { echo "$(date +%T) SQL invalide $f"; continue; }
    if npx wrangler d1 execute firstchat --remote --file "$f" -y > "$out/last.log" 2>&1 && grep -q "Executed" "$out/last.log"; then
      mv "$f" "$out/loaded/" && echo "$(date +%T) chargé $(basename $f)"
      sleep 4 # D1 blocks other writes while a file import runs: leave the webhook and cron clean gaps
    else
      echo "$(date +%T) nouvel essai plus tard $(basename $f) : $(grep -m1 -i error "$out/last.log")"
      break
    fi
  done
  if grep -q '"phase":"done"' "$out/state.json" 2>/dev/null && ! ls "$out"/*.sql >/dev/null 2>&1; then
    echo "$(date +%T) tous les morceaux sont chargés"; exit 0
  fi
  sleep 20
done
