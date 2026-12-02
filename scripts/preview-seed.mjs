// Données d'exemple pour l'aperçu local (scripts/preview.sh) : environ 45 jours de DM de personnes inventées, six
// automatisations, des tags, des accusés de lecture, des clics sur les boutons et les liens. Affiche du SQL.
// Toujours identique, à part l'horloge.
let x = 42; const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const now = Date.now(), DAY = 864e5, HOUR = 36e5, MIN = 6e4;
const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const out = [];
const firsts = ["Léa","Hugo","Camille","Yanis","Manon","Théo","Inès","Lucas","Chloé","Nathan","Sarah","Maxime","Jade","Rayan","Clara","Louis","Emma","Antoine","Zoé","Malik"];
const lasts = ["Martin","Bernard","Dubois","Moreau","Laurent","Girard","Roux","Fournier","Lambert","Fontaine","Chevalier","Mercier"];
const autos = [
  [1, "comment", "GUIDE", "Guide pour lancer ton compte", 0.34],
  [2, "comment", "PLAN", "Plan de contenu 30 jours", 0.26],
  [3, "comment", "VIRAL", "Checklist du reel viral", 0.18],
  [4, "story", "*", "Réponse à la story : envoi du modèle", 0.14],
  [5, "dm", "PRIX", "Question sur le prix", 0.08],
];
for (const [id, source, kw, name] of autos)
  out.push(`INSERT INTO triggers (id, source, keyword, name, dm, enabled, created_at, published_at, updated_at) VALUES (${id}, ${q(source)}, ${q(kw)}, ${q(name)}, 'et voilà', ${id === 5 ? 0 : 1}, ${now - 50 * DAY}, ${now - 50 * DAY}, ${now - id * DAY});`);
out.push(`INSERT INTO triggers (id, source, keyword, name, dm, enabled, created_at) VALUES (6, 'comment', 'HOOK', 'Banque de hooks viraux (brouillon)', 'x', 0, ${now - 2 * DAY});`);
const tags = ["guide lancement", "plan de contenu", "checklist viral", "member", "chaud", "agence"];
let mid = 0, sendId = 0, lead = 100;
for (let d = 44; d >= 0; d--) {
  const dow = new Date(now - d * DAY).getUTCDay();
  const base = 6 + (44 - d) * 0.45 + (dow === 0 || dow === 6 ? -3 : 2) + (d === 12 || d === 5 ? 22 : 0); // growth, weekdays, two viral days
  const n = Math.max(1, Math.round(base * (0.7 + rnd() * 0.6)));
  for (let i = 0; i < n; i++) {
    const id = String(++lead), at = now - d * DAY - Math.floor(rnd() * 20 * HOUR) - HOUR;
    if (at > now - 5 * MIN) continue;
    const first = pick(firsts), last = pick(lasts), named = rnd() < 0.75;
    const user = (first + (rnd() < 0.5 ? "." : "_") + last).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() + (rnd() < 0.4 ? Math.floor(rnd() * 90) : "");
    out.push(`INSERT INTO leads (subscriber_id, username, first_name, created_at, last_inbound_at) VALUES (${q(id)}, ${q(user)}, ${named ? q(first + " " + last) : "NULL"}, ${at}, ${at});`);
    const r = rnd(); let acc = 0; const auto = autos.find((a) => (acc += a[4]) > r) ?? null;
    const msg = (role, text, t) => out.push(`INSERT INTO messages (subscriber_id, role, text, created_at, mid) VALUES (${q(id)}, ${q(role)}, ${q(text)}, ${t}, 'm${++mid}');`);
    if (auto && rnd() < 0.85) {
      const [tid, source, kw] = auto;
      if (source === "comment") out.push(`INSERT INTO comments (comment_id, subscriber_id, username, media_id, text, trigger_id, status, created_at) VALUES ('c${mid}', ${q(id)}, ${q(user)}, 'reel${tid}', ${q(kw + " stp")}, ${tid}, ${rnd() < 0.03 ? "'failed'" : "'sent'"}, ${at});`);
      else msg("lead", source === "story" ? "[replying to your story] je veux bien" : "c'est combien ?", at);
      out.push(`INSERT INTO flow_starts (trigger_id, subscriber_id, status, created_at) VALUES (${tid}, ${q(id)}, 'sent', ${at + 2000});`);
      const seen = rnd() < 0.62, tapped = seen && rnd() < 0.7, linked = tapped && rnd() < 0.55, replied = rnd() < (tapped ? 0.45 : 0.12);
      out.push(`INSERT INTO flow_sends (id, trigger_id, subscriber_id, status, node_id, part, urls, seen_at, created_at) VALUES (${++sendId}, ${tid}, ${q(id)}, 'sent', 'm0', 0, NULL, ${seen ? at + 3 * MIN : "NULL"}, ${at + 2000});`);
      msg("bot", "hello ! voilà ce que tu m'as demandé 👇\n[buttons: Envoie-moi le lien]", at + 2000);
      if (tapped) {
        out.push(`INSERT INTO flow_taps (send_id, port, created_at) VALUES (${sendId}, 'nx', ${at + 4 * MIN});`);
        msg("lead", "[tapped] Envoie-moi le lien", at + 4 * MIN);
        out.push(`INSERT INTO flow_sends (id, trigger_id, subscriber_id, status, node_id, part, urls, seen_at, created_at) VALUES (${++sendId}, ${tid}, ${q(id)}, 'sent', 'm1', 0, '{"go":"https://example.com/guide"}', ${at + 5 * MIN}, ${at + 4 * MIN + 2000});`);
        msg("bot", "et voilà\n[buttons: Ouvrir le guide (https://example.com/guide)]", at + 4 * MIN + 2000);
        if (linked) out.push(`INSERT INTO flow_taps (send_id, port, created_at) VALUES (${sendId}, 'go', ${at + 6 * MIN});`);
      }
      if (replied) { msg("lead", pick(["trop bien merci", "attends, je le mets en place comment ?", "merci beaucoup !!", "t'as la même chose pour TikTok ?"]), at + 20 * MIN); if (rnd() < 0.6) msg("bot", "avec plaisir, dis-moi ce que ça donne", at + 40 * MIN); }
      if (rnd() < 0.8) out.push(`INSERT INTO lead_tags (subscriber_id, tag, created_at) VALUES (${q(id)}, ${q(tags[tid - 1] ?? "hot")}, ${at});`);
    } else {
      msg("lead", pick(["salut, j'ai vu ton reel", "je commence par où ?", "j'adore ton contenu", "tu peux m'aider pour mon compte ?"]), at);
      if (rnd() < 0.5) { msg("bot", "hello ! tu bosses sur quoi en ce moment ?", at + 30 * MIN); if (rnd() < 0.5) msg("lead", "j'essaie de faire grandir mon compte", at + 50 * MIN); }
    }
    if (rnd() < 0.08) out.push(`INSERT OR IGNORE INTO lead_tags (subscriber_id, tag, created_at) VALUES (${q(id)}, ${q(pick(["member", "chaud", "agence"]))}, ${at});`);
  }
}
out.push(`INSERT INTO settings (key, value) VALUES ('ig_profile', ${q(JSON.stringify({ username: "toncompte", name: "Alex Durand", pic: null, at: now + 365 * DAY }))});`);
console.log(out.join("\n"));
