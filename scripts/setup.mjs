#!/usr/bin/env node
// First Chat's installer. One command takes a fresh copy of this folder to a live First Chat on your own Cloudflare account:
//
//   npm run setup     the guided setup. Safe to run again at any time: it picks up where it stopped.
//   npm run check     looks at your live install and says, in plain words, what works and what doesn't.
//   npm run update    after `git pull`: applies new database changes and puts the new version live.
//
// What is yours lives in files git never touches, so updating never fights with your settings:
//   firstchat.config.json            your answers (handle, business, link) and the ids setup collected
//   .env                           your passwords and keys
//   src/prompt.ts, src/knowledge.ts  the optional AI's script, once you write it
// wrangler.jsonc and src/brand.ts are built from templates/ and firstchat.config.json every time this runs.
//
// It needs nothing but Node: no extra packages, and it runs the same on Mac, Windows and Linux.

import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => join(ROOT, ...p);
const CONFIG = at("firstchat.config.json");
const ENV_FILE = at(".env");
const SHEET = at("MY-SETUP.md");
const LOG = at(".wrangler", "setup.log");
const TRACK = "_firstchat_migrations"; // which files in migrations/ this database already has

const args = process.argv.slice(2);
const MODE = args.find((a) => !a.startsWith("-")) ?? "setup";
const flag = (name) => {
  const hit = args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  return hit === undefined ? undefined : hit.includes("=") ? hit.slice(hit.indexOf("=") + 1) : "true";
};
const TTY = Boolean(process.stdin.isTTY && process.stdout.isTTY) && !flag("no-input");
// Test hook: build the database in wrangler's local store and skip everything that needs a Cloudflare account.
const LOCAL = process.env.FIRSTCHAT_SETUP_LOCAL === "1";

// ---------------------------------------------------------------------------------------------------------- output

const color = (n) => (s) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${n}m${s}\x1b[0m` : String(s));
const bold = color(1), dim = color(2), green = color(32), red = color(31), yellow = color(33), cyan = color(36);
const say = (s = "") => console.log(s);
const ok = (s) => say(`  ${green("✓")} ${s}`);
const warn = (s) => say(`  ${yellow("!")} ${s}`);
const bad = (s) => say(`  ${red("✗")} ${s}`);
const info = (s) => say(`    ${dim(s)}`);
let stepNo = 0;
const step = (title, why) => {
  say();
  say(bold(cyan(`${++stepNo}. ${title}`)));
  if (why) say(dim(`   ${why}`));
};

// Stops the run with what to do next. Nothing is lost: running `npm run setup` again continues from here.
class Stop extends Error {
  constructor(message, { failed = false } = {}) {
    super(message);
    this.failed = failed;
  }
}
const waitFor = (lines) => new Stop([].concat(lines).join("\n"));
const fail = (lines) => new Stop([].concat(lines).join("\n"), { failed: true });

function log(text) {
  try {
    mkdirSync(dirname(LOG), { recursive: true });
    appendFileSync(LOG, `\n[${new Date().toISOString()}] ${text}\n`);
  } catch {
    // a log we can't write is not a reason to stop
  }
}

// ----------------------------------------------------------------------------------------------------------- input

let rl = null;
function ask(question, { fallback = "", check = () => null } = {}) {
  return new Promise((resolve) => {
    rl ??= createInterface({ input: process.stdin, output: process.stdout });
    const again = () =>
      rl.question(`  ${question}${fallback ? dim(` [${fallback}]`) : ""}\n  › `, (raw) => {
        const value = raw.trim() || fallback;
        const problem = check(value);
        if (problem) {
          say(`  ${red(problem)}`);
          return again();
        }
        resolve(value);
      });
    again();
  });
}
// A secret typed or pasted into the terminal: what goes in is never shown.
function askHidden(question) {
  return new Promise((resolve) => {
    rl?.close();
    rl = null;
    const hidden = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    hidden._writeToOutput = (text) => {
      if (text.includes(question)) process.stdout.write(text);
    };
    hidden.question(`  ${question}\n  › `, (raw) => {
      hidden.close();
      process.stdout.write("\n");
      resolve(raw.trim());
    });
  });
}
const enter = (what) => ask(`${what} ${dim("(appuie sur Entrée)")}`);
function openInBrowser(url) {
  if (!TTY) return;
  const [cmd, cmdArgs] = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  try {
    spawnSync(cmd, cmdArgs, { stdio: "ignore", timeout: 5000 });
  } catch {
    // the address is printed too
  }
}

// ------------------------------------------------------------------------------------- your settings, kept in JSON

const BLANK = {
  instagram_handle: "",
  business_name: "",
  contact_email: "",
  website: "",
  link: "",
  community_name: "",
  skool_slugs: [],
  worker_name: "firstchat",
  cloudflare_account_id: "",
  database_id: "",
  instagram_app_id: "",
  // "unified" (every Meta app created since late October 2026) or "instagram" (older apps that still offer
  // API setup with Instagram login). Empty = decided by basics(): an install that already has an app id is "instagram".
  login: "",
  login_config_id: "",
  url: "",
};
// A copy of First Chat from before this installer kept its settings inside wrangler.jsonc and src/brand.ts themselves.
// Read them out once, so an older install carries on without answering anything again.
function adopt() {
  const c = { ...BLANK };
  const read = (f) => (existsSync(at(f)) ? readFileSync(at(f), "utf8") : "");
  const w = read("wrangler.jsonc"), b = read(join("src", "brand.ts"));
  if (/BUILT by/.test(w + b)) return c;
  const real = (v) => (v && !/REPLACE/.test(v) ? v : "");
  const fromW = (key) => real(w.match(new RegExp(`"${key}":\\s*"([^"]*)"`))?.[1]);
  const fromB = (key) => real(b.match(new RegExp(`export const ${key} = "([^"]*)"`))?.[1]);
  c.worker_name = fromW("name") || c.worker_name;
  c.cloudflare_account_id = fromW("account_id");
  c.database_id = fromW("database_id");
  c.instagram_app_id = fromW("META_IG_APP_ID");
  c.link = fromW("MON_LIEN");
  c.url = fromB("ORIGIN");
  c.instagram_handle = fromB("IG_HANDLE");
  c.business_name = fromB("BUSINESS");
  c.website = fromB("SITE");
  c.contact_email = fromB("CONTACT_EMAIL");
  c.community_name = fromB("COMMUNITY");
  c.skool_slugs = [...(b.match(/export const SKOOL_GROUPS[^=]*= \[([^\]]*)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]).filter(real);
  if (c.instagram_handle || c.database_id) saveConfig(c);
  return c;
}
function readConfig() {
  if (!existsSync(CONFIG)) return adopt();
  try {
    return { ...BLANK, ...JSON.parse(readFileSync(CONFIG, "utf8")) };
  } catch (e) {
    throw fail([`firstchat.config.json n'est pas un JSON valide (${e.message}).`, "Corrige la faute de frappe, ou supprime le fichier et relance `npm run setup` pour répondre de nouveau aux questions."]);
  }
}
function saveConfig(c) {
  writeFileSync(CONFIG, `${JSON.stringify(c, null, 2)}\n`);
}

// .env: KEY=value lines. Read without ever printing; written back with every comment and unknown line kept.
function readEnv() {
  const out = {};
  if (!existsSync(ENV_FILE)) return out;
  for (const line of readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return out;
}
function setEnv(key, value) {
  if (!existsSync(ENV_FILE)) copyFileSync(at(".env.example"), ENV_FILE);
  const lines = readFileSync(ENV_FILE, "utf8").split(/\r?\n/);
  const i = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
  writeFileSync(ENV_FILE, lines.join("\n").replace(/\n*$/, "\n"));
}
const SECRET_NAMES = ["INBOUND_SECRET", "ADMIN_PASSWORD", "META_VERIFY_TOKEN", "META_APP_SECRET", "ANTHROPIC_API_KEY", "REVIEW_PASSWORD", "SKOOL_AUTH_TOKEN", "ALERT_TOPIC", "MANYCHAT_API_KEY"];
const hex = (bytes) => randomBytes(bytes).toString("hex");
// A password a person can read and type: four groups, no look-alike characters.
function password() {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  const pick = () => Array.from(randomBytes(4), (b) => letters[b % letters.length]).join("");
  return [pick(), pick(), pick(), pick()].join("-");
}

// --------------------------------------------------------------------- the files built from templates/ + your settings

const cleanHandle = (s) => s.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?].*$/, "").toLowerCase();
const cleanSite = (s) => s.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
const skoolSlug = (link) => link.match(/skool\.com\/([a-z0-9-]+)/i)?.[1]?.toLowerCase() ?? null;
const ts = (s) => JSON.stringify(String(s)); // a safe TypeScript / JSON string literal

// Writes wrangler.jsonc and src/brand.ts from their templates. A value you haven't given yet stays a REPLACE marker,
// which is what `npm run deploy` looks for before it lets anything go live.
function build(c) {
  const name = c.worker_name || "firstchat";
  let w = readFileSync(at("templates", "wrangler.jsonc"), "utf8");
  w = w
    .replace('"name": "firstchat"', `"name": ${ts(name)}${c.cloudflare_account_id ? `,\n  "account_id": ${ts(c.cloudflare_account_id)}` : ""}`)
    .replace('"database_name": "firstchat"', `"database_name": ${ts(name)}`)
    .replaceAll('"queue": "firstchat-send"', `"queue": ${ts(`${name}-send`)}`);
  if (c.database_id) w = w.replace("REPLACE_D1_DATABASE_ID", c.database_id);
  if (c.instagram_app_id) w = w.replace("REPLACE_INSTAGRAM_APP_ID", c.instagram_app_id);
  if (c.login === "unified") w = w.replace('"META_LOGIN_CONFIG_ID": ""', `"META_LOGIN_CONFIG_ID": ${ts(c.login_config_id || "REPLACE_LOGIN_CONFIG_ID")}`);
  if (c.link) w = w.replace("https://REPLACE_YOUR_LINK", c.link);
  writeIfChanged(at("wrangler.jsonc"), `// BUILT by \`npm run setup\` (fichier généré) à partir de templates/wrangler.jsonc et firstchat.config.json. Modifie ces deux-là, pas ce fichier.\n${w}`);

  let b = readFileSync(at("templates", "brand.ts"), "utf8");
  const handle = c.instagram_handle;
  const set = (marker, value) => {
    if (value) b = b.replace(`"${marker}"`, ts(value));
  };
  set("https://firstchat.REPLACE-SUBDOMAIN.workers.dev", c.url);
  set("REPLACE_IG_HANDLE", handle);
  set("REPLACE_BUSINESS_NAME", c.business_name);
  set("REPLACE_WEBSITE", c.website || (handle ? `instagram.com/${handle}` : ""));
  set("REPLACE_CONTACT_EMAIL", c.contact_email);
  set("REPLACE_COMMUNITY_NAME", c.community_name || c.business_name);
  if (handle) b = b.replace('["REPLACE-SKOOL-SLUG"]', JSON.stringify(c.skool_slugs ?? []));
  writeIfChanged(at("src", "brand.ts"), `// BUILT by \`npm run setup\` (fichier généré) à partir de templates/brand.ts et firstchat.config.json. Modifie ces deux-là, pas ce fichier.\n${b}`);

  // The optional AI's script: yours to write, so it is only ever copied in once.
  for (const f of ["prompt.ts", "knowledge.ts"]) if (!existsSync(at("src", f))) copyFileSync(at("templates", f), at("src", f));
}
function writeIfChanged(file, text) {
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
}
// What still has to be filled in before a deploy makes sense.
function placeholders() {
  const left = [];
  for (const f of ["wrangler.jsonc", join("src", "brand.ts")]) {
    readFileSync(at(f), "utf8").split("\n").forEach((line, i) => {
      if (/REPLACE[_-]/.test(line)) left.push(`${f}:${i + 1}: ${line.trim().slice(0, 100)}`);
    });
  }
  return left;
}
const aiScriptReady = () => ["prompt.ts", "knowledge.ts"].every((f) => existsSync(at("src", f)) && !/<<FILL/.test(readFileSync(at("src", f), "utf8")));

// ------------------------------------------------------------------------------------------------------ Cloudflare

const WRANGLER = at("node_modules", "wrangler", "bin", "wrangler.js");
// Runs one wrangler command. Quiet by default (the output goes to .wrangler/setup.log); `show` hands it the terminal,
// for the steps where Cloudflare needs to talk to you (logging in, picking a workers.dev address).
function wrangler(wArgs, { show = false, input, timeout = 300_000 } = {}) {
  const r = spawnSync(process.execPath, [WRANGLER, ...wArgs], {
    cwd: ROOT,
    encoding: "utf8",
    input,
    timeout,
    maxBuffer: 64 * 1024 * 1024,
    stdio: show ? "inherit" : ["pipe", "pipe", "pipe"],
    env: { ...process.env, WRANGLER_SEND_METRICS: "false", FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (!show) log(`wrangler ${wArgs.join(" ")}\nexit ${r.status}\n${out}`);
  return { ok: r.status === 0, out };
}
// The useful part of a wrangler error: its own message, without the banner and the log-file footer.
function reason(out) {
  const lines = out
    .replace(/\x1b\[[0-9;]*m/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^⛅|^─+$|^🪵|Logs were written|open an issue|update available/.test(l));
  const error = lines.findIndex((l) => /\bERROR\b/.test(l));
  return (error >= 0 ? lines.slice(error) : lines.slice(-6)).slice(0, 6).join("\n      ");
}

function accounts(out) {
  return [...out.matchAll(/│\s*(.+?)\s*│\s*([0-9a-f]{32})\s*│/g)].map((m) => ({ name: m[1], id: m[2] }));
}
async function signIn(c) {
  let who = wrangler(["whoami"]);
  if (!who.ok || /not authenticated|not logged in/i.test(who.out)) {
    say("  Un onglet de ton navigateur va s'ouvrir. Connecte-toi à Cloudflare (ou crée un compte gratuit), puis clique sur " + bold("Allow") + ".");
    info("Cloudflare, c'est là que First Chat tourne. Se connecter ne coûte rien.");
    wrangler(["login"], { show: true });
    who = wrangler(["whoami"]);
    if (!who.ok || /not authenticated|not logged in/i.test(who.out)) {
      throw fail(["La connexion à Cloudflare n'est pas allée au bout.", "Relance `npm run setup` et clique sur Allow dans l'onglet qui s'ouvre."]);
    }
  }
  ok("Connecté à Cloudflare");
  const list = accounts(who.out);
  if (c.cloudflare_account_id || process.env.CLOUDFLARE_ACCOUNT_ID || list.length <= 1) return;
  // More than one Cloudflare account on this login: First Chat has to know which one to live in.
  const wanted = flag("account");
  let pick = list.find((a) => a.id === wanted || a.name === wanted);
  if (!pick && TTY) {
    say("  Ta connexion donne accès à plusieurs comptes Cloudflare :");
    list.forEach((a, i) => say(`    ${i + 1}. ${a.name}`));
    const n = await ask("Dans lequel First Chat doit tourner ? Tape son numéro.", { check: (v) => (list[Number(v) - 1] ? null : `Tape un numéro entre 1 et ${list.length}.`) });
    pick = list[Number(n) - 1];
  }
  if (!pick) {
    throw waitFor(["Ta connexion Cloudflare donne accès à plusieurs comptes. Relance le setup avec celui à utiliser :", ...list.map((a) => `  npm run setup -- --account=${a.id}    (${a.name})`)]);
  }
  c.cloudflare_account_id = pick.id;
  saveConfig(c);
  build(c);
  ok(`Compte Cloudflare utilisé : "${pick.name}"`);
}

function workerExists(name) {
  const r = wrangler(["deployments", "list", "--name", name]);
  if (/10007|does not exist/i.test(r.out)) return false;
  return r.ok;
}

function d1List() {
  const r = wrangler(["d1", "list", "--json"]);
  if (!r.ok) throw fail(["Impossible de lire tes bases de données Cloudflare :", `      ${reason(r.out)}`]);
  return JSON.parse(r.out.slice(r.out.indexOf("[")));
}
function ensureDatabase(c) {
  const name = c.worker_name;
  if (LOCAL) {
    c.database_id ||= "00000000-0000-0000-0000-000000000000";
    return;
  }
  const mine = d1List().find((d) => d.name === name);
  if (c.database_id && mine?.uuid === c.database_id) return ok(`La base de données "${name}" est en place`);
  if (mine) {
    c.database_id = mine.uuid;
    return ok(`Base de données "${name}" trouvée et branchée`);
  }
  const made = wrangler(["d1", "create", name]);
  const created = made.ok ? d1List().find((d) => d.name === name) : null;
  if (!created) throw fail([`Cloudflare n'a pas créé la base de données "${name}" :`, `      ${reason(made.out)}`]);
  c.database_id = created.uuid;
  ok(`Base de données "${name}" créée`);
}
function ensureQueue(c) {
  if (LOCAL) return;
  const name = `${c.worker_name}-send`;
  const r = wrangler(["queues", "create", name]);
  if (r.ok) return ok(`File d'envoi "${name}" créée`);
  if (/already (exists|taken)|11009/i.test(r.out)) return ok(`La file d'envoi "${name}" est en place`);
  throw fail([
    `Cloudflare n'a pas créé la file d'envoi "${name}" :`,
    `      ${reason(r.out)}`,
    "Si le message dit que les queues ne sont pas incluses dans ton offre : ouvre dash.cloudflare.com → Workers & Pages → Plans, passe sur Workers Paid (5 $ par mois), puis relance `npm run setup`.",
  ]);
}

// One SQL statement against the database, as rows. Never printed.
function sql(c, query) {
  const r = wrangler(["d1", "execute", c.worker_name, LOCAL ? "--local" : "--remote", "--json", "--command", query]);
  if (!r.ok) return { ok: false, rows: [], out: r.out };
  try {
    const parsed = JSON.parse(r.out.slice(r.out.indexOf("[")));
    return { ok: true, rows: parsed.flatMap((p) => p.results ?? []), out: r.out };
  } catch {
    return { ok: false, rows: [], out: r.out };
  }
}
function runSqlFile(c, file) {
  return wrangler(["d1", "execute", c.worker_name, LOCAL ? "--local" : "--remote", "--file", file, "-y"], { timeout: 600_000 });
}
const migrationFiles = () => readdirSync(at("migrations")).filter((f) => f.endsWith(".sql")).sort();
// Several SQL files as one upload. Cloudflare refuses an empty statement, so they are joined with nothing in between
// (every file ends its last statement itself).
const joined = (...texts) => texts.map((t) => t.trim()).filter(Boolean).join("\n\n") + "\n";
const record = (names) => `CREATE TABLE IF NOT EXISTS ${TRACK} (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL);\n` + names.map((n) => `INSERT OR IGNORE INTO ${TRACK} (name, applied_at) VALUES ('${n}', ${Date.now()});`).join("\n") + "\n";

// Brings the database up to this folder's version: everything on a new one, only what's new on an existing one.
function migrate(c) {
  const seen = sql(c, `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('leads', '${TRACK}')`);
  if (!seen.ok) throw fail(["Impossible de lire la base de données :", `      ${reason(seen.out)}`]);
  const has = new Set(seen.rows.map((r) => r.name));
  const all = migrationFiles();
  const scratch = at(".wrangler", "setup.sql");
  mkdirSync(dirname(scratch), { recursive: true });

  if (!has.has("leads")) {
    // New database: the base tables, every change since, and the list of what's in, as one upload.
    writeFileSync(scratch, joined(readFileSync(at("schema.sql"), "utf8"), ...all.map((f) => readFileSync(at("migrations", f), "utf8")), record(all)));
    const r = runSqlFile(c, scratch);
    if (!r.ok) throw fail(["La création des tables de la base a échoué :", `      ${reason(r.out)}`, "Relance `npm run setup`. Si ça échoue encore, les détails sont dans .wrangler/setup.log."]);
    return ok(`Tables de la base créées (${all.length + 1} fichiers)`);
  }

  let applied;
  if (has.has(TRACK)) {
    applied = new Set(sql(c, `SELECT name FROM ${TRACK}`).rows.map((r) => r.name));
  } else {
    // A database from before this installer kept track. Try each change: one that is already in says so ("duplicate
    // column", "already exists") and is ticked off; anything else is a real error.
    applied = new Set();
    for (const f of all) {
      const r = runSqlFile(c, at("migrations", f));
      if (!r.ok && !/duplicate column name|already exists/i.test(r.out)) throw fail([`La modification de la base ${f} a échoué :`, `      ${reason(r.out)}`]);
      applied.add(f);
    }
    writeFileSync(scratch, record(all));
    runSqlFile(c, scratch);
    return ok("Base créée avant cet installateur : chaque modification a été vérifiée et notée");
  }
  const fresh = all.filter((f) => !applied.has(f));
  if (!fresh.length) return ok("La base de données est à jour");
  for (const f of fresh) {
    writeFileSync(scratch, joined(readFileSync(at("migrations", f), "utf8"), record([f])));
    const r = runSqlFile(c, scratch);
    if (!r.ok) throw fail([`La modification de la base ${f} a échoué :`, `      ${reason(r.out)}`, "Rien n'a été mis en ligne. Les détails sont dans .wrangler/setup.log."]);
  }
  ok(`${fresh.length} nouvelle${fresh.length === 1 ? "" : "s"} modification${fresh.length === 1 ? "" : "s"} appliquée${fresh.length === 1 ? "" : "s"} à la base`);
}

function pushSecrets(c) {
  const env = readEnv();
  const values = Object.fromEntries(SECRET_NAMES.filter((k) => env[k]).map((k) => [k, env[k]]));
  const r = wrangler(["secret", "bulk", "--name", c.worker_name], { input: JSON.stringify(values) });
  if (!r.ok) throw fail(["Impossible d'enregistrer tes mots de passe et clés dans le Worker :", `      ${reason(r.out)}`]);
  ok(`${Object.keys(values).length} mots de passe et clés enregistrés dans le Worker ${dim("(chiffrés : personne ne peut les relire)")}`);
}

async function deploy(c, label) {
  let r = wrangler(["deploy"]);
  if (!r.ok && /workers\.dev subdomain|register a workers\.dev/i.test(r.out)) {
    if (!TTY) {
      throw waitFor([
        "Ton compte Cloudflare n'a pas encore d'adresse workers.dev (chaque compte en choisit une, une seule fois).",
        "Ouvre dash.cloudflare.com → Workers & Pages. On te demande de choisir un sous-domaine : mets le nom que tu veux, enregistre, puis relance `npm run setup`.",
      ]);
    }
    say("  Cloudflare te demande de choisir ton adresse workers.dev (une seule fois par compte). Réponds à sa question juste en dessous :");
    wrangler(["deploy"], { show: true });
    r = wrangler(["deploy"]);
  }
  if (!r.ok) {
    const hints = [];
    if (/verify your email|email.*verif/i.test(r.out)) hints.push("Cloudflare veut d'abord que tu confirmes ton adresse e-mail : clique sur le lien de l'e-mail qu'il t'a envoyé, puis relance `npm run setup`.");
    if (/durable objects|paid plan|10097|plan/i.test(r.out)) hints.push("Si le message parle de ton offre : dash.cloudflare.com → Workers & Pages → Plans → Workers Paid (5 $ par mois), puis relance `npm run setup`.");
    throw fail([`La mise en ligne de First Chat a échoué (${label}) :`, `      ${reason(r.out)}`, ...hints]);
  }
  const url = r.out.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/i)?.[0] ?? null;
  return url;
}

// ------------------------------------------------------------------------------------------------- checks from outside

async function get(url, { timeout = 15_000, headers } = {}) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeout), headers, redirect: "manual" });
    return { status: res.status, text: await res.text() };
  } catch (e) {
    return { status: 0, text: String(e) };
  }
}
// Acts like Meta checking your webhook address: proves the Worker is up and has its verify token.
async function webhookAnswers(c) {
  const token = readEnv().META_VERIFY_TOKEN;
  if (!c.url || !token) return false;
  const q = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": token, "hub.challenge": "firstchat-ok" });
  for (let i = 0; i < 6; i++) {
    const r = await get(`${c.url}/meta?${q}`);
    if (r.status === 200 && r.text === "firstchat-ok") return true;
    await new Promise((res) => setTimeout(res, 5000)); // a brand-new workers.dev address takes a moment to answer
  }
  return false;
}
function settings(c) {
  const r = sql(c, `SELECT key, value FROM settings WHERE key IN ('ig_token', 'ig_token_at', 'ig_account_id', 'webhook_at', 'ig_profile', 'page_id')`);
  return r.ok ? Object.fromEntries(r.rows.map((x) => [x.key, x.value])) : null;
}
// Unified login's token only works on graph.facebook.com, with the account's id in place of "me" (src/meta.ts).
async function instagram(c, s, path) {
  const url = c.login === "unified" ? `https://graph.facebook.com/v26.0${path.replace(/^\/me(?=[/?]|$)/, `/${s.ig_account_id}`)}` : `https://graph.instagram.com/v26.0${path}`;
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${s.ig_token}` }, signal: AbortSignal.timeout(15_000) });
    return await res.json();
  } catch {
    return null;
  }
}
const ago = (ms) => {
  const min = Math.round((Date.now() - ms) / 60_000);
  return min < 2 ? "à l'instant" : min < 120 ? `il y a ${min} min` : min < 48 * 60 ? `il y a ${Math.round(min / 60)} h` : `il y a ${Math.round(min / 1440)} jours`;
};

// ------------------------------------------------------------------------------------- your own page of instructions

const WEBHOOK_FIELDS = ["messages", "messaging_postbacks", "messaging_seen", "messaging_referral", "message_reactions", "message_edit", "comments", "live_comments"];
// Unified login also needs standby: a thread another app owns (Manychat's, say) sends our app its events there.
const UNIFIED_FIELDS = [...WEBHOOK_FIELDS, "standby"];
// Where MY-SETUP.md covers publishing the app, and what to do about a webhook that isn't set: the two usual causes.
const notLive = (c) => (c.login === "unified" ? "étape 8" : "étape 9");
const noHook = (c) =>
  c.login === "unified" ? "son webhook n'est pas en place (`npm run setup` le remet), ou ton compte Instagram n'a pas accepté l'invitation de testeur Instagram (étape 9)" : "son webhook n'a pas été enregistré (étape 5)";
// Unified login without the account's Facebook Page: what it costs, and the way back.
const NO_PAGE = "Sans elle, tes DM peuvent arriver en retard ou pas du tout, et Meta limite tes messages à environ 200 appels par heure.";
const pageFix = (c) => `Relie une Page à ton compte Instagram (étape 3 de MY-SETUP.md), puis ouvre ${c.url}/auth/start et choisis cette Page quand Meta te le demande. Cette connexion l'enregistre tout de suite.`;
function metaSteps(c) {
  const host = c.url.replace(/^https:\/\//, "");
  const webhook = `   - Callback URL : \`${c.url}/meta\`\n   - Verify token : \`${readEnv().META_VERIFY_TOKEN ?? "(dans .env : META_VERIFY_TOKEN)"}\`\n   - Champs : ${WEBHOOK_FIELDS.map((f) => `\`${f}\``).join(", ")}`;
  const basic = `   - **App domains** : \`${host}\`\n   - **Privacy policy URL** : \`${c.url}/privacy\`\n   - **Terms of service URL** : \`${c.url}/terms\`\n   - **User data deletion** → **Data deletion callback URL** : \`${c.url}/data-deletion\`\n   - **Category** : celle qui te correspond (par exemple **Business and pages**)\n   - **App icon** : n'importe quelle image carrée (assets/icon.png dans ce dossier fait l'affaire)`;
  const tester = `Dans le menu de gauche, ouvre **App roles → Roles**, clique sur **Add people**, choisis **Instagram tester** et ajoute @${c.instagram_handle}. Ensuite, dans l'app Instagram ou sur instagram.com : **Settings → Website permissions → Apps and websites → Tester invites → Accept** (si ton Instagram est en français, ce sont les mêmes menus, traduits).`;
  const live = `En haut de la page de l'app, passe **App mode** de Development à **Live**. (Si Meta te demande d'abord un « data use checkup » ou des infos sur ton entreprise, remplis-les. Tu n'as **pas** besoin d'App Review pour ton propre compte.)`;
  if (c.login === "unified") {
    return [
      `1. Ouvre https://developers.facebook.com/apps et connecte-toi avec le compte Facebook qui gère ton Instagram. S'il te propose de t'inscrire comme développeur, accepte (c'est gratuit).`,
      `2. Clique sur **Create app**. Donne-lui le nom que tu veux (par exemple « First Chat »). Sur l'écran **Use cases**, choisis **Content management** à gauche, puis **Manage messaging & content on Instagram**. Sur l'écran **Business**, choisis ton portefeuille business (ou crée-en un : c'est gratuit). Puis **Next** jusqu'à **Create app**.`,
      `3. Ton compte Instagram doit être dans ce portefeuille business **et relié à une Page Facebook de ce même portefeuille**. Ouvre https://business.facebook.com/settings → **Accounts → Instagram accounts**. Si @${c.instagram_handle} n'est pas dans la liste, clique sur **Add** (on te demande tes identifiants Instagram). Clique ensuite sur le compte et regarde **Connected assets** : une Page Facebook doit y apparaître. S'il n'y en a pas, ajoutes-en une à cet endroit. Tu n'as aucune Page ? Crée-en une d'abord dans **Accounts → Pages → Add → Create a new Facebook Page** (n'importe quel nom, elle peut rester vide), puis relie-la.\n\n   Ne saute pas la Page. First Chat envoie tes DM par elle : sans elle, Instagram risque de ne jamais transmettre tes DM à First Chat, et Meta limite tes messages à environ 200 appels par heure, qu'un seul post qui marche bien suffit à épuiser.`,
      `4. Sur le tableau de bord de l'app, clique sur **Customize the Manage messaging & content on Instagram use case**. Tu arrives sur **API setup with Unified login** (Meta affiche « API setup with Instagram login is not available for newer apps » : c'est normal). Sous **1. Configure your app**, clique sur **Create new configuration**, puis **Create from template**. Copie le **Configuration ID** affiché : le setup te le demande à la fin.`,
      `5. Sous **Register a new redirect URL**, sur la même page, colle \`${c.url}/auth/callback\` et clique sur **Save**.`,
      `6. Dans le menu de gauche, ouvre **Use cases**, puis **Customize**, puis **Permissions and features**. Trouve \`business_management\` et clique sur **Add** (sans elle, la connexion marche mais First Chat ne voit pas ton compte), puis fais pareil pour \`pages_show_list\`.`,
      `7. Dans le menu de gauche, ouvre **Facebook Login for Business → Configurations**, clique sur **Edit** sur la configuration, puis sur **Next** jusqu'au bout :\n   - Assets : coche **Pages** et décoche **Ad accounts**. (À la connexion, tu partageras la Page Facebook de l'étape 3 : sans elle, Instagram envoie tes commentaires à First Chat mais **pas tes DM**.)\n   - Permissions : coche \`business_management\` et \`pages_show_list\` ; garde \`instagram_basic\`, \`instagram_manage_messages\` et \`instagram_manage_comments\` ; décoche celles liées aux pubs et \`instagram_content_publish\`. **Save**.`,
      `8. Dans le menu de gauche, ouvre **App settings → Basic**, remplis ces champs, puis **Save changes** :\n${basic}\n   En haut de cette page se trouvent l'**App ID** et l'**App secret** (clique sur Show). Le setup te demande les deux à la fin. Clique ensuite sur **Publish** dans le menu de gauche, puis encore sur **Publish**. (Pas d'App Review : ton propre compte suffit.)\n\n   Le webhook (là où Instagram envoie tes DM et tes commentaires) n'est pas une étape : le setup le règle tout seul sur ton app dès qu'il a l'App ID et l'App secret.`,
      `9. ${tester} (Certains comptes marchent sans ça, mais quand c'est nécessaire, Meta n'affiche aucune erreur : ta Messagerie reste simplement vide. Donc fais-le dans tous les cas.)`,
    ];
  }
  return [
    `1. Ouvre https://developers.facebook.com/apps et connecte-toi avec le compte Facebook qui gère ton Instagram. S'il te propose de t'inscrire comme développeur, accepte (c'est gratuit).`,
    `2. Clique sur **Create app**. Donne-lui le nom que tu veux (par exemple « First Chat »). Quand on te demande à quoi sert l'app, choisis **Other**, puis le type **Business**.`,
    `3. Sur la page de l'app, trouve **Instagram** dans la liste des produits et clique sur **Set up**. Choisis **API setup with Instagram login**.`,
    `4. Cette page affiche un **Instagram app ID** et un **Instagram app secret** (clique sur Show). Le setup te demande les deux à la fin : garde l'onglet ouvert.`,
    `5. Sous **Configure webhooks**, colle ces deux valeurs, clique sur **Verify and save**, puis active chaque champ de la liste en dessous :\n${webhook}`,
    `6. Sous **Set up Instagram business login** (déplie d'abord cette section : le bouton ne fait rien tant qu'elle est repliée), clique sur **Business login settings** et colle :\n   - **OAuth redirect URI** : \`${c.url}/auth/callback\`\n   - **Deauthorize callback URL** : \`${c.url}/deauthorize\`\n   - **Data deletion request URL** : \`${c.url}/data-deletion\``,
    `7. Dans le menu de gauche, ouvre **App settings → Basic**, remplis ces champs, puis **Save changes** :\n${basic}`,
    `8. ${tester}`,
    `9. ${live}`,
  ];
}
function writeSheet(c) {
  const env = readEnv();
  const text = `# Mon installation First Chat

**Garde ce fichier pour toi.** Il contient le mot de passe de ta console. Git l'ignore, donc il ne quitte jamais cet ordinateur.
Il est réécrit à chaque fois que tu lances \`npm run setup\`.

## Ta console

- Adresse : ${c.url}/login
- Connecte-toi avec le bouton **Se connecter avec Instagram** (sur ordinateur), ou avec ce mot de passe :
- Mot de passe : \`${env.ADMIN_PASSWORD ?? ""}\`

## L'app Meta (environ 15 minutes, une seule fois)

Instagram ne laisse une app envoyer des DM à ta place que si tu enregistres cette app chez Meta. C'est gratuit, et elle n'est qu'à toi.
Colle les valeurs exactement comme elles sont écrites ici.

Les écrans de Meta sont en anglais : les libellés **en gras** sont ceux que tu verras à l'écran.

**Tu utilises Claude Code avec un navigateur (Claude in Chrome) ?** Dis-lui « fais les étapes Meta pour moi » : il fait tous ces clics dans
ton navigateur. Toi, tu te connectes seulement quand Meta demande ton mot de passe, et tu colles toi-même l'App secret dans le terminal.

${metaSteps(c).join("\n\n")}

Quand c'est fait, relance \`npm run setup\` : il te demande ${c.login === "unified" ? "l'App ID, l'App secret et le Configuration ID" : "l'Instagram app ID et l'Instagram app secret"}, puis termine tout seul.

## Connecter ton compte Instagram (après l'app Meta)

1. Sur un ordinateur, ouvre ${c.url}/login et clique sur **Se connecter avec Instagram**.
2. ${c.login === "unified" ? `Meta s'ouvre sur ton compte Facebook : choisis ton portefeuille business, **la Page Facebook reliée à ton Instagram** (celle de l'étape 3), et seulement @${c.instagram_handle}. Puis **Next**, **Confirm**, **Finish**.` : `Connecte-toi avec @${c.instagram_handle} et accepte les trois autorisations.`} Ton compte est connecté.
3. Lance \`npm run check\` : il te dit si tout marche${c.login === "unified" ? ", y compris si la Page a bien été partagée" : ""}.

Si le bouton affiche une erreur, connecte-toi plutôt avec le mot de passe et clique sur **Connecter Instagram** en haut à gauche.

## Utile pour plus tard

- \`npm run check\` : est-ce que tout marche ? Ce qui ne va pas, en clair.
- \`npm run update\` : récupère la dernière version de First Chat.
- Tes réglages : \`firstchat.config.json\`. Tes mots de passe et clés : \`.env\`. Modifie l'un ou l'autre, puis lance \`npm run setup\`.
`;
  writeFileSync(SHEET, text);
}

// ----------------------------------------------------------------------------------------------------------- setup

async function basics(c) {
  const given = { instagram_handle: flag("handle"), business_name: flag("business"), contact_email: flag("email"), website: flag("website"), link: flag("link"), worker_name: flag("name"), instagram_app_id: flag("app-id"), login: flag("login"), login_config_id: flag("config-id") };
  for (const [k, v] of Object.entries(given)) if (v && v !== "true") c[k] = v;
  if (c.login && !/^(unified|instagram)$/.test(c.login)) throw fail(`--login vaut unified ou instagram, pas "${c.login}".`);
  c.login ||= c.instagram_app_id ? "instagram" : "unified"; // an install from before Unified login keeps its Instagram login
  const need = ["instagram_handle", "business_name", "contact_email"].filter((k) => !c[k]);
  if (need.length && !TTY) {
    throw waitFor([
      "Il me faut trois réponses avant de commencer. Passe-les comme ça (avec des guillemets autour de tout ce qui contient une espace) :",
      '  npm run setup -- --handle=toncompte --business="Ton nom ou ta boîte" --email=toi@exemple.com',
      "En option : --website=exemple.com   --link=https://le-lien-que-tes-dm-envoient",
    ]);
  }
  if (need.length) {
    say("  Trois petites questions. Tes réponses sont enregistrées dans firstchat.config.json et tu pourras les changer plus tard.");
    say();
  }
  if (!c.instagram_handle) c.instagram_handle = await ask("Quel est ton nom d'utilisateur Instagram ?", { check: (v) => (/^@?[a-z0-9._]{1,30}$/i.test(cleanHandle(v)) ? null : "Ça ne ressemble pas à un nom d'utilisateur Instagram. Tape-le sans espace, par exemple toncompte.") });
  c.instagram_handle = cleanHandle(c.instagram_handle);
  if (!c.business_name) c.business_name = await ask("Ton nom ou le nom de ta boîte ? " + dim("(affiché sur ta page de confidentialité, que Meta exige)"), { check: (v) => (v ? null : "Tape un nom.") });
  if (!c.contact_email) c.contact_email = await ask("Un e-mail où on peut te joindre ? " + dim("(affiché lui aussi sur cette page de confidentialité)"), { check: (v) => (/^\S+@\S+\.\S+$/.test(v) ? null : "Ça ne ressemble pas à une adresse e-mail.") });
  if (!c.website && TTY && need.length) c.website = await ask("Ton site web ? " + dim("(appuie sur Entrée pour passer)"));
  c.website = cleanSite(c.website || "");
  if (!c.link) {
    const profile = `https://www.instagram.com/${c.instagram_handle}/`;
    c.link = TTY && need.length ? await ask("Un lien que tes DM peuvent envoyer en un clic : ton site, ta boutique ou ta communauté. " + dim("(modifiable à tout moment dans Réglages)"), { fallback: profile, check: (v) => (/^https:\/\/\S+\.\S+$/.test(v) ? null : "Colle le lien complet, qui commence par https://") }) : profile;
  }
  if (!c.skool_slugs?.length && skoolSlug(c.link)) c.skool_slugs = [skoolSlug(c.link)];
  if (!/^[a-z0-9][a-z0-9-]{0,50}$/.test(c.worker_name)) throw fail(`"${c.worker_name}" ne peut pas être un nom de Worker : utilise des minuscules, des chiffres et des tirets.`);
  saveConfig(c);
  build(c);
  ok(`Configuré pour @${c.instagram_handle} (${c.business_name})`);
}

async function metaApp(c) {
  const env = readEnv();
  const unified = c.login === "unified";
  if (c.instagram_app_id && env.META_APP_SECRET && (!unified || c.login_config_id)) return true;
  const n = metaSteps(c).length;
  say("  Instagram ne laisse une app envoyer des DM à ta place que si tu enregistres cette app chez Meta. C'est gratuit et ça prend environ 15 minutes.");
  say(`  Chaque clic, avec tes propres adresses déjà remplies, est dans ${bold("MY-SETUP.md")} dans ce dossier. Ouvre-le et suis les ${n} étapes.`);
  say(dim("  Tu utilises Claude Code avec un navigateur (Claude in Chrome) ? Demande-lui de faire ces étapes pour toi : tu te connectes seulement quand Meta le demande."));
  say();
  if (!TTY) {
    throw waitFor([
      `En attente de l'app Meta. Quand les ${n} étapes de MY-SETUP.md sont faites :`,
      ...(unified
        ? ["  1. Mets l'App secret (App settings → Basic) dans .env, sur la ligne META_APP_SECRET=  (jamais dans le chat)", "  2. Lance : npm run setup -- --app-id=<l'App ID> --config-id=<le Configuration ID>"]
        : ["  1. Mets l'Instagram app secret dans .env, sur la ligne META_APP_SECRET=  (jamais dans le chat)", "  2. Lance : npm run setup -- --app-id=<l'Instagram app ID>"]),
    ]);
  }
  openInBrowser("https://developers.facebook.com/apps");
  const ready = await ask("Tape " + bold("fini") + ` quand tu as terminé les ${n} étapes, ou ` + bold("plus tard") + " pour t'arrêter ici et revenir après.", { check: (v) => (/^(fini|done|plus tard|later)$/i.test(v) ? null : "Tape fini ou plus tard.") });
  if (/^(plus tard|later)$/i.test(ready)) throw waitFor(["Pas de souci. Quand l'app Meta est prête, relance `npm run setup` : il reprend ici."]);
  const id = unified ? "App ID" : "Instagram app ID", secretName = unified ? "App secret" : "Instagram app secret";
  if (!c.instagram_app_id) c.instagram_app_id = await ask("Colle l'" + bold(id) + " (un long nombre).", { check: (v) => (/^\d{8,20}$/.test(v) ? null : `L'${id} ne contient que des chiffres. Tu le trouves dans ${unified ? "App settings → Basic" : "Instagram → API setup with Instagram login"}.`) });
  if (unified && !c.login_config_id) c.login_config_id = await ask("Colle le " + bold("Configuration ID") + " de l'étape 4 (un long nombre).", { check: (v) => (/^\d{6,24}$/.test(v) ? null : "Le Configuration ID ne contient que des chiffres. Il est sous API setup with Unified login → 1. Configure your app.") });
  if (!env.META_APP_SECRET) {
    const secret = await askHidden("Colle l'" + bold(secretName) + " (il reste masqué pendant que tu le colles), puis appuie sur Entrée.");
    if (!/^[0-9a-f]{20,64}$/i.test(secret)) throw fail([`Ça ne ressemble pas à un ${secretName} (des lettres de a à f et des chiffres, environ 32 caractères).`, `Relance \`npm run setup\` et colle celui qui se cache derrière **Show**, à côté de l'${id}.`]);
    setEnv("META_APP_SECRET", secret);
  }
  saveConfig(c);
  build(c);
  return true;
}

// Unified login: the webhook is set through Meta's API with the app's own token (App ID|App secret), so nobody pastes a
// callback URL and verify token or flips 8 switches. Meta calls the Worker to check the verify token, so it has to be live.
// Older Instagram-login apps set it on their own page (MY-SETUP.md).
async function graphApp(c, method, path, params = {}) {
  const env = readEnv();
  const body = new URLSearchParams({ ...params, access_token: `${c.instagram_app_id}|${env.META_APP_SECRET}` });
  const url = `https://graph.facebook.com/v26.0${path}`;
  try {
    const res = await fetch(method === "GET" ? `${url}?${body}` : url, { method, ...(method === "GET" ? {} : { body }), signal: AbortSignal.timeout(20_000) });
    return await res.json();
  } catch (e) {
    return { error: { message: e.message } };
  }
}
const webhookSet = (subs) => {
  const ig = (subs?.data ?? []).find((s) => s.object === "instagram");
  const fields = (ig?.fields ?? []).map((f) => f.name);
  return Boolean(ig?.active && fields.includes("messages") && fields.includes("comments"));
};
async function connectWebhook(c) {
  if (c.login !== "unified") return;
  // Meta checks the address the moment it's set, and a brand-new workers.dev address can take a few minutes to answer
  // (webhookAnswers already retries for about half a minute).
  if (!(await webhookAnswers(c))) return warn("Ton adresse First Chat ne répond pas encore, donc le webhook ne peut pas être réglé. Relance `npm run setup` dans quelques minutes : il reprend ici.");
  const verifyToken = readEnv().META_VERIFY_TOKEN ?? "";
  const res = await graphApp(c, "POST", `/${c.instagram_app_id}/subscriptions`, { object: "instagram", callback_url: `${c.url}/meta`, verify_token: verifyToken, fields: UNIFIED_FIELDS.join(",") });
  if (!res.success) {
    warn(`Meta n'a pas accepté le webhook (${res.error?.message ?? "pas de réponse"}). Relance \`npm run setup\` : c'est sans risque. Si Meta refuse encore, règle-le une fois à la main :`);
    return info(`API setup with Unified login → 3. Configure webhooks : callback ${c.url}/meta, verify token ${verifyToken}, Verify and save, puis active ${UNIFIED_FIELDS.join(", ")}.`);
  }
  const back = await graphApp(c, "GET", `/${c.instagram_app_id}/subscriptions`);
  if (webhookSet(back)) return ok("Webhook réglé sur ton app Meta (tes DM et tes commentaires arrivent ici)");
  warn(`Meta a accepté le webhook mais ne le renvoie pas (${back.error?.message ?? "champs manquants"}). Lance \`npm run check\` dans une minute.`);
}

async function connectInstagram(c) {
  let s = settings(c);
  if (!s?.ig_token) {
    say(`  Dernière étape. Sur cet ordinateur, ouvre ${bold(`${c.url}/login`)}`);
    say(`  Clique sur ${bold("Se connecter avec Instagram")}, ${c.login === "unified" ? `choisis la Page Facebook reliée à ton Instagram et @${c.instagram_handle} quand Meta te le demande, puis Next, Confirm, Finish.` : `connecte-toi avec @${c.instagram_handle} et accepte les trois autorisations.`}`);
    if (!TTY) throw waitFor(["J'attends que tu connectes Instagram (voir ci-dessus). Ensuite, lance `npm run check`."]);
    openInBrowser(`${c.url}/login`);
    await enter("Quand Instagram est connecté, reviens ici.");
    s = settings(c);
    if (!s?.ig_token) throw waitFor(["Instagram n'est pas encore connecté.", `Ouvre ${c.url}/login, clique sur Se connecter avec Instagram, puis lance \`npm run check\`. Si Instagram affiche une erreur, la cause habituelle est ${c.login === "unified" ? "l'étape 5, 7 ou 9" : "l'étape 6 ou 8"} de MY-SETUP.md.`]);
  }
  const me = await instagram(c, s, "/me?fields=username");
  ok(`Instagram est connecté${me?.username ? ` en tant que @${me.username}` : ""}`);
  if (c.login === "unified") {
    if (s.page_id) ok("Ta Page Facebook est partagée (tes messages partent par elle)");
    else {
      warn("Ta Page Facebook n'a pas été partagée à la connexion. " + NO_PAGE);
      info(pageFix(c));
    }
  }
  if (s.webhook_at) return ok(`Instagram envoie bien tes messages à First Chat (dernier reçu ${ago(Number(s.webhook_at))})`);
  if (!TTY) return warn("Aucun message n'est encore arrivé d'Instagram. Envoie un DM à ton compte depuis un autre compte, puis lance `npm run check`.");
  say("  Maintenant, le vrai test : depuis un " + bold("autre") + " compte Instagram (celui d'un ami, ou un compte secondaire), envoie un DM à ton compte.");
  await enter("C'est envoyé ?");
  for (let i = 0; i < 12; i++) {
    if (settings(c)?.webhook_at) return ok("Il est arrivé. Ouvre la Messagerie de ta console : le message y est.");
    await new Promise((res) => setTimeout(res, 5000));
  }
  warn(`Rien n'est arrivé depuis une minute. Les causes habituelles : l'app Meta n'est pas publiée (${notLive(c)}), ou ${noHook(c)}.`);
  info("Corrige ça avec MY-SETUP.md, renvoie un DM, puis lance `npm run check`.");
}

async function setup() {
  say();
  say(bold("💬 Installation de First Chat"));
  say(dim("   Installe tout sur ton propre compte Cloudflare. Tu peux t'arrêter et relancer sans risque : ça reprend là où ça s'est arrêté."));

  step("Préparation de ce dossier");
  const c = readConfig();
  build(c);
  ok("Outils installés");

  step("À propos de toi");
  await basics(c);

  if (LOCAL) {
    step("Base de données (mode test local)");
    ensureDatabase(c);
    saveConfig(c);
    build(c);
    migrate(c);
    return;
  }

  step("Ton compte Cloudflare", "Cloudflare fait tourner First Chat pour toi. L'installer et l'essayer est gratuit ; pour un vrai usage, il faut Workers Paid, 5 $ par mois.");
  await signIn(c);
  if (!c.url && workerExists(c.worker_name) && !flag("replace")) {
    throw fail([
      `Ton compte Cloudflare a déjà un Worker qui s'appelle "${c.worker_name}", et ce n'est pas ce dossier qui l'a créé.`,
      "Continuer le remplacerait. Choisis :",
      `  • Un autre nom pour cette installation :   npm run setup -- --name=${c.worker_name}-2`,
      "  • C'est un ancien First Chat que tu veux continuer à utiliser depuis ce dossier :   npm run setup -- --replace",
    ]);
  }

  step("Base de données et file d'envoi", "La base garde tes conversations et tes automatisations. La file envoie les messages dans l'ordre.");
  ensureDatabase(c);
  saveConfig(c);
  build(c);
  ensureQueue(c);
  migrate(c);

  step("Mots de passe et clés", "Créés sur cet ordinateur, enregistrés dans .env, et stockés chiffrés dans ton Worker.");
  const env = readEnv();
  let made = 0;
  for (const [k, make] of [["INBOUND_SECRET", () => hex(16)], ["META_VERIFY_TOKEN", () => hex(16)], ["ADMIN_PASSWORD", password]]) {
    if (!env[k]) {
      setEnv(k, make());
      made++;
    }
  }
  ok(made ? `${made} créé${made === 1 ? "" : "s"} et enregistré${made === 1 ? "" : "s"} dans .env` : "Déjà dans .env");

  step("Mise en ligne de First Chat");
  const first = !c.url;
  const url = await deploy(c, "première mise en ligne");
  if (url && url !== c.url) {
    c.url = url;
    saveConfig(c);
    build(c);
  }
  if (!c.url) {
    if (!TTY) throw fail(["First Chat est en ligne, mais je n'ai pas pu lire son adresse chez Cloudflare.", 'Trouve-la sur dash.cloudflare.com → Workers & Pages → ton Worker (elle se termine par .workers.dev), mets-la dans firstchat.config.json à la ligne "url", puis relance `npm run setup`.']);
    c.url = await ask("First Chat est en ligne, mais je n'ai pas pu lire son adresse. Colle-la depuis dash.cloudflare.com → Workers & Pages (elle se termine par .workers.dev).", { check: (v) => (/^https:\/\/[a-z0-9.-]+$/i.test(v) ? null : "Colle l'adresse complète, qui commence par https://") });
    saveConfig(c);
    build(c);
  }
  pushSecrets(c);
  if (first) await deploy(c, "deuxième mise en ligne"); // the first one told us the address; this one puts it into First Chat's own links
  ok(`En ligne sur ${bold(c.url)}`);
  writeSheet(c);
  if (await webhookAnswers(c)) ok("Il répond au test de webhook d'Instagram");
  else warn("Il ne répond pas encore au test de webhook. Une nouvelle adresse workers.dev peut mettre quelques minutes : lance `npm run check` d'ici peu.");

  step("L'app Meta", "La partie que toi seul peux faire : quelques écrans sur le site développeurs de Meta.");
  await metaApp(c);
  pushSecrets(c);
  const left = placeholders();
  if (left.length) throw fail(["Il reste quelque chose à remplir :", ...left.map((l) => `  ${l}`)]);
  await deploy(c, "mise en ligne finale");
  writeSheet(c);
  ok("App Meta branchée à First Chat");
  await connectWebhook(c);

  step("Connecte ton compte Instagram");
  await connectInstagram(c);

  say();
  say(bold(green("🎉 First Chat est installé.")));
  say(`   Console :      ${c.url}/admin/dashboard`);
  say(`   Ensuite :      crée ta première automatisation (le README.md t'explique comment)`);
  say(`   À tout moment : npm run check   ${dim("(est-ce que tout marche ?)")}`);
  if (!aiScriptReady()) say(dim("   Les réponses IA (bêta) restent coupées tant que tu n'as pas écrit leur script : voir docs/AI.md. Tout le reste marche sans elles."));
}

// ----------------------------------------------------------------------------------------------------------- check

async function check() {
  say();
  say(bold("💬 Vérification de First Chat"));
  const c = readConfig();
  build(c);
  let problems = 0;
  const no = (what, fix) => {
    problems++;
    bad(what);
    info(fix);
  };

  const left = placeholders();
  if (left.length) no("L'installation n'est pas terminée", "Lance `npm run setup` : il reprend là où il s'est arrêté.");
  else ok(`Configuré pour @${c.instagram_handle}`);

  const who = wrangler(["whoami"]);
  if (!who.ok || /not authenticated|not logged in/i.test(who.out)) {
    no("Pas connecté à Cloudflare sur cet ordinateur", "Lance `npm run setup` et clique sur Allow dans l'onglet du navigateur.");
    return done(problems);
  }
  ok("Connecté à Cloudflare");
  if (!c.url || !c.database_id) {
    no("First Chat n'est pas encore en ligne", "Lance `npm run setup`.");
    return done(problems);
  }

  const page = await get(`${c.url}/privacy`);
  if (page.status === 200) ok(`En ligne sur ${c.url}`);
  else no(`${c.url} ne répond pas (${page.status || "pas de connexion"})`, "Lance `npm run setup` pour le remettre en ligne. Si ta connexion internet est coupée, c'est ça la cause.");

  if (await webhookAnswers(c)) ok("Répond au test de webhook d'Instagram");
  else no("Le test de webhook échoue", "Ton Worker n'a pas ses clés. Lance `npm run setup` : il les enregistre de nouveau.");

  const env = readEnv();
  const listed = wrangler(["secret", "list", "--name", c.worker_name]);
  const missing = ["INBOUND_SECRET", "ADMIN_PASSWORD", "META_VERIFY_TOKEN", "META_APP_SECRET"].filter((k) => !listed.out.includes(`"${k}"`));
  if (listed.ok && missing.length) no(`Manquant dans le Worker : ${missing.join(", ")}`, missing.includes("META_APP_SECRET") && !env.META_APP_SECRET ? "L'app Meta n'est pas terminée. Lance `npm run setup`." : "Lance `npm run setup` : il les enregistre de nouveau.");
  else if (listed.ok) ok("Mots de passe et clés enregistrés");

  const pending = (() => {
    const t = sql(c, `SELECT name FROM ${TRACK}`);
    return t.ok ? migrationFiles().filter((f) => !t.rows.some((r) => r.name === f)) : null;
  })();
  if (pending === null) no("Impossible de lire la base de données", "Lance `npm run setup`.");
  else if (pending.length) no(`La base a ${pending.length} modification${pending.length === 1 ? "" : "s"} de retard sur ce dossier`, "Lance `npm run update`.");
  else ok("La base de données est à jour");

  // The Meta app's webhook needs only the app's own id and secret, so it's checked before Instagram is connected too.
  if (c.login === "unified" && c.instagram_app_id && env.META_APP_SECRET) {
    const hook = await graphApp(c, "GET", `/${c.instagram_app_id}/subscriptions`);
    const mine = (hook?.data ?? []).find((x) => x.object === "instagram")?.callback_url === `${c.url}/meta`;
    if (webhookSet(hook) && mine) ok("Le webhook de l'app Meta pointe bien ici");
    else if (hook?.error) no(`Impossible de lire le webhook de l'app Meta (${hook.error.message})`, "Vérifie l'App ID dans firstchat.config.json et l'App secret dans .env, puis relance `npm run check`.");
    else no("Le webhook de l'app Meta ne pointe pas vers cette adresse", "Lance `npm run setup` : il le règle de nouveau.");
  }

  const s = settings(c);
  if (!s?.ig_token) {
    no("Instagram n'est pas connecté", `Ouvre ${c.url}/login sur un ordinateur et clique sur Se connecter avec Instagram.`);
    return done(problems);
  }
  const me = await instagram(c, s, "/me?fields=username");
  if (me?.username) ok(`Instagram connecté en tant que @${me.username}`);
  else no("Instagram refuse la connexion enregistrée", `Elle a expiré ou a été révoquée. Ouvre ${c.url}/auth/start et accepte de nouveau.`);

  const subs = await instagram(c, s, "/me/subscribed_apps");
  const fields = subs?.data?.[0]?.subscribed_fields ?? [];
  if (fields.includes("messages") && fields.includes("comments")) ok("Abonné à tes DM et à tes commentaires");
  else if (subs) no("Instagram n'est pas réglé pour envoyer tes DM et tes commentaires ici", `Ouvre ${c.url}/auth/start et accepte de nouveau : ça les active.`);

  if (c.login === "unified") {
    if (s.page_id) ok("Ta Page Facebook est partagée (tes messages partent par elle)");
    else no("Ta Page Facebook n'est pas partagée avec First Chat", `${NO_PAGE} ${pageFix(c)}`);
  }

  if (!s.webhook_at) {
    no("Rien n'est encore jamais arrivé d'Instagram", `Envoie un DM à ton compte depuis un autre compte. Toujours rien ? L'app Meta n'est pas publiée (${notLive(c)} de MY-SETUP.md), ou ${noHook(c)}.`);
  } else if (Date.now() - Number(s.webhook_at) > 24 * 3600_000) {
    warn(`Rien reçu d'Instagram depuis plus de 24 h (dernier envoi ${ago(Number(s.webhook_at))})`);
    info("Normal sur un compte calme. Si des gens t'ont bien écrit, vérifie que l'app Meta est toujours en Live et que son webhook pointe toujours vers ton adresse.");
  } else ok(`Dernier envoi d'Instagram : ${ago(Number(s.webhook_at))}`);

  const errors = sql(c, `SELECT kind, COUNT(*) n FROM errors WHERE created_at > ${Date.now() - 24 * 3600_000} GROUP BY kind ORDER BY n DESC LIMIT 5`);
  if (errors.ok && errors.rows.length) {
    warn(`Problèmes enregistrés ces dernières 24 h : ${errors.rows.map((r) => `${r.kind} (${r.n})`).join(", ")}`);
    info("Quelques-uns, c'est normal (commentaires supprimés, comptes disparus). Beaucoup du même type : voir docs/TROUBLESHOOTING.md.");
  } else if (errors.ok) ok("Aucun problème enregistré ces dernières 24 h");

  if (aiScriptReady() && env.ANTHROPIC_API_KEY) ok("Les réponses IA (bêta) sont prêtes : tu peux les activer dans la console");
  else info("Les réponses IA (bêta) sont coupées : c'est optionnel, voir docs/AI.md.");
  done(problems);
}
function done(problems) {
  say();
  say(problems ? bold(red(`${problems} point${problems === 1 ? "" : "s"} à corriger (ci-dessus).`)) : bold(green("Tout est bon.")));
  process.exitCode = problems ? 1 : 0;
}

// ---------------------------------------------------------------------------------------------------------- update

async function update() {
  say();
  say(bold("💬 Mise à jour de First Chat"));
  const c = readConfig();
  build(c);
  if (!c.url || !c.database_id || placeholders().length) throw fail("First Chat n'est pas encore installé dans ce dossier. Lance `npm run setup`.");
  step("Base de données");
  migrate(c);
  step("Mise en ligne de la nouvelle version");
  await deploy(c, "mise à jour");
  ok(`En ligne sur ${c.url}`);
  say();
  say(bold(green("Mis à jour.")) + dim("  Lance `npm run check` si tu veux en être sûr."));
}

// ------------------------------------------------------------------------------------------------------------ main

const major = Number(process.versions.node.split(".")[0]);
if (major < 22) {
  console.error(`First Chat a besoin de Node 22 ou plus récent (tu as la ${process.versions.node}). Installe la version actuelle depuis https://nodejs.org, puis relance cette commande.`);
  process.exit(1);
}

try {
  if (MODE === "prepare") {
    // Runs after every `npm install`: makes sure the built files exist, so tests, typecheck and the preview work on a
    // fresh copy. Never asks anything, never touches the network.
    build(readConfig());
  } else {
    if (!existsSync(WRANGLER)) {
      say("Installation des outils de First Chat (environ une minute, une seule fois)…");
      // `npm ci` installs exactly what package-lock.json lists and never rewrites it, so the folder stays clean for updates.
      const r = spawnSync(existsSync(at("package-lock.json")) ? "npm ci --no-audit --no-fund" : "npm install --no-audit --no-fund", { cwd: ROOT, stdio: "inherit", shell: true });
      if (r.status !== 0) throw fail("L'installation des outils a échoué (voir ci-dessus). Vérifie ta connexion internet et relance `npm run setup`.");
    }
    if (MODE === "setup") await setup();
    else if (MODE === "check") await check();
    else if (MODE === "update") await update();
    else if (MODE === "preflight") {
      build(readConfig());
      const left = placeholders();
      if (left.length) throw fail(["L'installation n'est pas terminée, donc rien n'a été mis en ligne. Lance `npm run setup`.", ...left.map((l) => `  ${l}`)]);
    } else throw fail(`Commande inconnue "${MODE}". Utilise : npm run setup, npm run check ou npm run update.`);
  }
} catch (e) {
  if (!(e instanceof Stop)) throw e;
  say();
  say(e.failed ? red(bold("Arrêté : ")) + e.message : yellow(bold("En pause : ")) + e.message);
  if (e.failed) say(dim("\nRien n'est perdu. Corrige ce qui est indiqué ci-dessus et relance `npm run setup` : il reprend d'ici."));
  process.exitCode = e.failed ? 1 : 0;
} finally {
  rl?.close();
}
