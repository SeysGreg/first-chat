#!/usr/bin/env node
// fc : pilote les automatisations de First Chat depuis le terminal. Les modifications passent par les routes de la
// console (mêmes vérifications que l'éditeur), connecté avec ADMIN_PASSWORD de .env ; les listes lisent D1 via wrangler.
// L'adresse du Worker est ORIGIN dans src/brand.ts (FIRSTCHAT_URL dans .env la remplace).
//
//   node scripts/fc.mjs list                      toutes les automatisations (ajoute --all pour inclure la Corbeille)
//   node scripts/fc.mjs show <id> [--json]        déclencheur, messages, chiffres clés (--json : le graphe complet)
//   node scripts/fc.mjs posts                     tes posts et reels récents avec leurs id
//   node scripts/fc.mjs comments [<media id>]     les derniers commentaires et ce qui s'est passé pour chacun
//   node scripts/fc.mjs copy <id> [options]       duplique en brouillon ; avec --publish, la copie passe active
//   node scripts/fc.mjs set <id> [options]        modifie le déclencheur ; enregistré en brouillon sauf avec --publish
//   node scripts/fc.mjs publish <id>              publie le brouillon en cours
//   node scripts/fc.mjs on|off <id>               active ou coupe une automatisation publiée
//   node scripts/fc.mjs test <id>                 un code à 3 chiffres : envoie-le en DM au compte pour tester sur toi
//   node scripts/fc.mjs trash <id>                la met à la Corbeille (restauration depuis l'onglet Corbeille de la console)
//   node scripts/fc.mjs broadcast <id> [options]  lance l'automatisation <id> pour une liste de personnes, quelques-unes
//                                                 par minute, seulement dans la fenêtre de 24 h (src/broadcast.ts).
//                                                 Créé en pause ; --go le démarre
//   node scripts/fc.mjs broadcasts                chaque envoi groupé : statut, envoyés, combien il peut toucher maintenant
//
// Options de copy / set : --post next|any|<media id>  --keyword "A,B"  --name "..."  --replies "un|deux|trois"  --publish
//                         --graph <fichier.json> (le graphe complet, tel que fc show <id> --json l'affiche)
// Options de broadcast : --from <id d'automatisations, séparés par des virgules> | any  --not-from <ids>  --tag "..."
//                        --skip "member,..."  --per-min 8  --cap 200  --at 2026-11-27T15:00:00Z  --go | --pause
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const readFileOr = (f) => { try { return readFileSync(root + f, "utf8"); } catch { return ""; } };
const env = { ...Object.fromEntries(readFileOr(".env").split("\n").map((l) => l.match(/^([A-Z_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")])), ...process.env };
const BASE = (env.FIRSTCHAT_URL ?? readFileOr("src/brand.ts").match(/ORIGIN\s*=\s*"([^"]+)"/)?.[1] ?? "").replace(/\/$/, "");
const DB = readFileOr("wrangler.jsonc").match(/"database_name"\s*:\s*"([^"]+)"/)?.[1];
const die = (msg) => (console.error(msg), process.exit(1));
if (!/^https:\/\/[^<]+$/.test(BASE) || BASE.includes("REPLACE") || !env.ADMIN_PASSWORD || !DB) die("Termine d'abord l'installation : il faut ORIGIN dans src/brand.ts (ou FIRSTCHAT_URL dans .env), ADMIN_PASSWORD dans .env et la base D1 dans wrangler.jsonc");

const [cmd, ...rest] = process.argv.slice(2);
const flags = {}, args = [];
for (let i = 0; i < rest.length; i++) rest[i].startsWith("--") ? (flags[rest[i].slice(2)] = rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[++i] : true) : args.push(rest[i]);

const sql = (q) => JSON.parse(execFileSync("npx", ["wrangler", "d1", "execute", DB, "--remote", "--json", "--command", q], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }))[0].results;
const auth = { Authorization: "Basic " + Buffer.from("cli:" + env.ADMIN_PASSWORD).toString("base64"), "User-Agent": "curl/8 firstchat-cli" };
async function call(path, body) {
  const r = await fetch(BASE + path, { method: "POST", redirect: "manual", headers: { ...auth, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body ?? {}) });
  const text = await r.text();
  if (r.status >= 400) die(`${path}: ${r.status} ${text.slice(0, 300)}`);
  try { return JSON.parse(text); } catch { return { ok: r.status < 400 }; }
}
async function boot(id) {
  const r = await fetch(`${BASE}/admin/flows/${id}`, { headers: auth });
  if (!r.ok) die(`automatisation ${id} : ${r.status}`);
  const m = (await r.text()).match(/<script type="application\/json" id="fe-data">([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]) : die(`automatisation ${id} : pas de données d'éditeur sur la page`);
}
const num = (s) => (/^\d+$/.test(s ?? "") ? Number(s) : die("Donne un id d'automatisation (fc list les affiche)"));
const postOf = (m) => (m === "next" ? "prochain post" : m ? `post ${m}` : "tous les posts");

function patch(g) {
  if (flags.graph) g = JSON.parse(readFileSync(String(flags.graph), "utf8"));
  const t = g.trigger;
  if (flags.post) t.media_id = flags.post === "any" ? null : String(flags.post);
  if (flags.keyword) t.keyword = String(flags.keyword);
  if (flags.replies) t.public_reply = String(flags.replies).split("|").map((s) => s.trim()).filter(Boolean).join("\n");
  return g;
}
async function save(id, g) {
  if (flags.name) await call(`/admin/automations/${id}/rename`, { name: String(flags.name) });
  if (!flags.publish) return void (await call(`/admin/flows/${id}/draft`, { graph: g }), console.log(`#${id} enregistrée en brouillon (fc publish ${id} pour l'activer)`));
  const r = await fetch(`${BASE}/admin/flows/${id}/publish`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ graph: g }) });
  const res = await r.json().catch(() => ({}));
  res.ok ? console.log(`#${id} est active : ${g.trigger.source} "${g.trigger.keyword}" sur ${postOf(g.trigger.media_id)}`) : die(`#${id} non publiée :\n  ${(res.problems ?? [r.status]).join("\n  ")}`);
}

switch (cmd) {
  case "list": {
    const rows = sql(`SELECT t.id, t.name, t.keyword, t.source, t.media_id, t.enabled, t.published_at, t.deleted_at, t.more, (SELECT COUNT(*) FROM flow_starts s WHERE s.trigger_id = t.id) runs
      FROM triggers t WHERE t.id > 0 ${flags.all ? "" : "AND t.deleted_at IS NULL"} ORDER BY t.id`);
    for (const t of rows) {
      const st = (t.deleted_at ? "CORBEILLE" : t.enabled ? "ACTIVE" : t.published_at ? "OFF" : "BROUILLON").padEnd(9);
      const more = (t.more ? JSON.parse(t.more) : []).map((x) => ` +${x.source} ${x.keyword}`).join("");
      console.log(`#${String(t.id).padEnd(4)} ${st} ${String(t.runs).padStart(5)} lancements  ${t.source.padEnd(7)} ${String(t.keyword || "-").padEnd(12)} ${postOf(t.media_id).padEnd(23)} ${t.name ?? ""}${more}`);
    }
    break;
  }
  case "show": {
    const b = await boot(num(args[0]));
    if (flags.json) { console.log(JSON.stringify(b.graph, null, 2)); break; }
    const t = b.graph.trigger;
    console.log(`#${b.id} ${b.name}  [${({ live: "ACTIVE", off: "OFF", draft: "BROUILLON" })[b.status] ?? b.status.toUpperCase()}${b.hasDraft ? ", brouillon non publié" : ""}]`);
    console.log(`Quand : ${t.source} "${t.keyword}" sur ${postOf(t.media_id)}${t.public_reply ? `\nRéponses publiques : ${t.public_reply.split("\n").join(" | ")}` : ""}`);
    for (const x of b.graph.more ?? []) console.log(`  ou : ${x.source} "${x.keyword}"${x.source === "story" && x.media_id ? ` sur la story ${x.media_id}` : ""}${x.auto ? " (ajouté automatiquement)" : ""}  [${x.id}]`);
    for (const n of b.graph.nodes.filter((n) => n.kind !== "trigger")) {
      const s = b.stats?.[n.id];
      const head = `- ${n.id} ${n.kind}${s?.sent != null ? ` (envoyés ${s.sent}${s.clicked != null ? `, cliqués ${s.clicked}` : ""})` : ""}`;
      if (n.kind === "message") console.log(head + "\n" + n.data.bubbles.map((x) => "    " + x.text.replace(/\n/g, "\n    ") + x.buttons.map((y) => `\n    [${y.title}${y.url ? " -> " + y.url : ""}]`).join("")).join("\n"));
      else console.log(`${head} ${JSON.stringify(n.data)}`);
    }
    console.log(`Chiffres clés : ${b.metrics.sends} envoyés, ${b.metrics.contacts} contacts, ${b.metrics.opened} ouverts, ${b.metrics.clicked} cliqués`);
    break;
  }
  case "posts": {
    const first = sql(`SELECT id FROM triggers WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 1`)[0];
    const b = first ? await boot(first.id) : die("aucune automatisation pour l'instant");
    for (const m of b.media) console.log(`${m.id}  ${m.label}`);
    break;
  }
  case "comments": {
    const where = args[0] ? `WHERE c.media_id = '${args[0].replace(/\D/g, "")}'` : "";
    const rows = sql(`SELECT datetime(c.created_at/1000,'unixepoch') at, c.username, c.text, c.status, c.trigger_id, c.error FROM comments c ${where} ORDER BY c.created_at DESC LIMIT ${Number(flags.limit) || 20}`);
    for (const c of rows.reverse()) console.log(`${c.at}  ${String(c.status).padEnd(7)} ${c.trigger_id ? "#" + c.trigger_id : "  -"}  @${c.username ?? "?"}: ${c.text.replace(/\s+/g, " ").slice(0, 70)}${c.error ? `  (${c.error.slice(0, 80)})` : ""}`);
    break;
  }
  case "copy": {
    const src = num(args[0]);
    const before = sql(`SELECT COALESCE(MAX(id), 0) m FROM triggers`)[0].m;
    await call(`/admin/automations/${src}/duplicate`);
    const copy = sql(`SELECT id FROM triggers WHERE id > ${before} ORDER BY id LIMIT 1`)[0]?.id ?? die("la copie n'est pas apparue");
    console.log(`#${src} copiée en #${copy}`);
    await save(copy, patch((await boot(copy)).graph));
    break;
  }
  case "set": {
    const id = num(args[0]);
    await save(id, patch((await boot(id)).graph));
    break;
  }
  case "publish": {
    const id = num(args[0]);
    flags.publish = true;
    await save(id, (await boot(id)).graph);
    break;
  }
  case "on":
  case "off": {
    const id = num(args[0]);
    const b = await boot(id);
    if (b.status === "draft") die(`#${id} n'a jamais été publiée : fc publish ${id}`);
    const want = cmd === "on" ? "live" : "off";
    const status = b.status === want ? want : (await call(`/admin/automations/${id}/toggle`)).status;
    const label = (s) => ({ live: "active", off: "coupée" })[s] ?? s;
    status === want ? console.log(`#${id} est ${label(want)}`) : die(`#${id} est restée ${label(status)} (une autre automatisation attend peut-être déjà le prochain post)`);
    break;
  }
  case "test": {
    const r = await call(`/admin/flows/${num(args[0])}/test`);
    console.log(`Envoie "${r.code}" en DM à @${r.handle ?? "ton compte"} dans les 15 minutes pour la tester sur toi${r.comment ? " (le premier message arrive comme un simple DM)" : ""}`);
    break;
  }
  case "trash": {
    const id = num(args[0]);
    await call(`/admin/automations/${id}/delete`);
    console.log(`#${id} est dans la Corbeille`);
    break;
  }
  case "broadcast": {
    const id = num(args[0]);
    const t = sql(`SELECT name, enabled FROM triggers WHERE id = ${id} AND deleted_at IS NULL`)[0] ?? die(`#${id} n'existe pas`);
    const key = `broadcast:${id}`;
    const cur = sql(`SELECT value FROM settings WHERE key = '${key}'`)[0];
    const b = cur ? JSON.parse(cur.value) : { per_min: 8, cap: 200, skip: ["member"], status: "paused" };
    const list = (v) => String(v).split(",").map((x) => x.trim()).filter(Boolean);
    if (flags.from) b.from = flags.from === "any" ? "any" : list(flags.from).map(Number).filter(Boolean);
    if (flags["not-from"]) b.not_from = list(flags["not-from"]).map(Number).filter(Boolean);
    if (flags.tag) b.tag = String(flags.tag);
    if (flags.skip) b.skip = list(flags.skip);
    if (flags["per-min"]) b.per_min = Number(flags["per-min"]);
    if (flags.cap) b.cap = Number(flags.cap);
    if (flags.at) b.start_at = Date.parse(String(flags.at)) || die("--at attend une heure comme 2026-11-27T15:00:00Z");
    if (flags.pause) b.status = "paused";
    if (flags.go) {
      if (!t.enabled) die(`#${id} n'est pas active : lance d'abord fc publish ${id}`);
      Object.assign(b, { status: "running", idle: 0 });
      delete b.note;
    }
    if (!b.from?.length && !b.tag) die("Dis qui le reçoit : --from <id d'automatisations> ou --tag <tag>");
    sql(`INSERT INTO settings (key, value) VALUES ('${key}', '${JSON.stringify(b).replace(/'/g, "''")}') ON CONFLICT (key) DO UPDATE SET value = excluded.value`);
    const who = [b.from === "any" ? "les personnes passées par n'importe quelle automatisation" : b.from?.length && `les personnes passées par #${b.from.join(", #")}`, b.not_from?.length && `sauf #${b.not_from.join(", #")}`, b.tag && `avec le tag "${b.tag}"`].filter(Boolean).join(", ");
    console.log(`#${id} ${t.name ?? ""} : ${({ running: "en cours", paused: "en pause", done: "terminé" })[b.status] ?? b.status}, pour ${who}, sauf ${["friend", ...(b.skip ?? [])].join(", ")}, ${b.per_min} par minute, plafond ${b.cap}${b.start_at ? `, à partir de ${new Date(b.start_at).toISOString()}` : ""}`);
    if (b.status !== "running") console.log(`D'ici une minute, fc broadcasts affiche combien de personnes il peut toucher. fc broadcast ${id} --go le démarre.`);
    break;
  }
  case "broadcasts": {
    const rows = sql(`SELECT s.key, s.value, t.name, (SELECT COUNT(*) FROM flow_starts f WHERE f.trigger_id = t.id AND f.status = 'sent') sent,
      (SELECT COUNT(*) FROM flow_starts f WHERE f.trigger_id = t.id AND f.status = 'failed') failed
      FROM settings s LEFT JOIN triggers t ON t.id = CAST(substr(s.key, 11) AS INTEGER) WHERE s.key LIKE 'broadcast:%' ORDER BY s.key`);
    if (!rows.length) console.log("Aucun envoi groupé pour l'instant : fc broadcast <id> --from <ids> en prépare un");
    for (const r of rows) {
      const b = JSON.parse(r.value);
      console.log(`#${r.key.slice(10).padEnd(4)} ${(({ running: "EN COURS", paused: "EN PAUSE", done: "TERMINÉ" })[b.status] ?? b.status.toUpperCase()).padEnd(8)} ${String(r.sent).padStart(5)} envoyés  ${String(r.failed).padStart(3)} échoués  ${String(b.left ?? "?").padStart(5)} joignables maintenant  plafond ${b.cap}, ${b.per_min}/min  ${r.name ?? ""}${b.note ? `\n      ${b.note}` : ""}`);
    }
    break;
  }
  default:
    console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
}
