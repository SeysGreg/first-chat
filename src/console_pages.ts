// My Profile, at the bottom of the sidebar (the connected Instagram account, light / dark, a link to Help, log out), and
// Help, reached from it (the questions that come up running DM automations on Instagram, a line or two each).

import { me, meAvatar, esc, page, type Role } from "./admin";
import type { Env } from "./setter";
import { icon } from "./theme";

export async function profilePage(env: Env, who: Role): Promise<Response> {
  const acct = await me(env);
  const account = acct?.username
    ? `<div class="acct">${meAvatar(acct)}<div><b>${esc(acct.name || acct.username)}</b><br><small>@${esc(acct.username)} · le compte Instagram d’où First Chat envoie les messages</small></div></div>`
    : `<div class="acct">${meAvatar(null)}<div><b>Aucun compte Instagram connecté</b><br><small>Connecte-en un pour commencer à recevoir les DM et les commentaires.</small></div></div>`;
  return page(
    "Profile",
    `<div class="card"><div class="ph"><div><h2>Compte Instagram</h2></div>${who === "admin" ? `<a href="/auth/start">${acct?.username ? "Reconnecter" : "Connecter Instagram"}</a>` : ""}</div>${account}</div>
<div class="card"><div class="ph"><div><h2>Apparence</h2><p>Enregistrée dans ce navigateur.</p></div></div>
<div class="seg" role="group" aria-label="Thème"><button type="button" data-theme-btn="" onclick="setTheme('')">Comme le système</button><button type="button" data-theme-btn="light" onclick="setTheme('light')">Clair</button><button type="button" data-theme-btn="dark" onclick="setTheme('dark')">Sombre</button></div></div>
<div class="card"><div class="ph"><div><h2>Aide et session</h2><p>${who === "admin" ? "Tu es connecté en tant que propriétaire." : "Tu es connecté avec l’accès de relecture : conversations de test uniquement."}</p></div></div>
<a class="li" href="/admin/help" style="margin:0 -12px">${icon("help", 20, 1.8)}<div class="grow"><div class="t">Aide</div><div class="s">Les questions fréquentes sur les DM et les automatisations</div></div>${icon("chevron")}</a>
<a class="li" href="/logout" style="margin:0 -12px">${icon("logout", 20, 1.8)}<div class="grow"><div class="t">Se déconnecter</div></div></a></div>`,
    who,
    env,
  );
}

const HELP: [q: string, a: string][] = [
  [
    "Pourquoi un DM n’est pas parti ?",
    "Instagram ne laisse une automatisation écrire à quelqu’un que dans les 24 h qui suivent son dernier message, commentaire ou clic sur un bouton. Après, la fenêtre est fermée jusqu’à ce que la personne réécrive. Tu peux toujours répondre à la main depuis l’appli Instagram, là il n’y a pas de limite.",
  ],
  [
    "Pourquoi le chiffre Ouverts paraît bas ?",
    "Ouverts compte les confirmations de lecture, et Instagram ne les envoie que pour les gens qui les partagent. Vois-le comme un minimum : au moins ce nombre de personnes l’ont ouvert.",
  ],
  ["Pourquoi je ne vois pas mes boutons sur ordinateur ?", "Instagram n’affiche les boutons et les réponses rapides que dans son appli mobile. Sur instagram.com, le message s’affiche en texte simple. Teste tes automatisations depuis un téléphone."],
  [
    "Comment tester une automatisation sans toucher à ses stats ?",
    "Ouvre-la, clique sur Tester, puis envoie le code à 3 chiffres en DM à ton compte depuis un autre compte Instagram. Ça lance la version affichée à l’écran, autant de fois que tu veux, sur une copie cachée.",
  ],
  [
    "Que comptent les chiffres de l’Accueil ?",
    "Messages reçus ne compte pas les clics sur les boutons. La portée des automatisations compte les personnes qui ont reçu un DM d’automatisation, pas les messages. Le taux de réponse, c’est la part de ces personnes qui ont répondu ensuite. Le taux de clic, c’est la part qui a cliqué sur un bouton ou un lien. Les flèches comparent avec le même nombre de jours juste avant la période.",
  ],
  ["Je peux envoyer un DM aux nouveaux abonnés ?", "Pas avec l’API d’Instagram : elle n’a pas d’événement « nouvel abonné ». Les déclencheurs qui existent : mots-clés en commentaire, réponses à ta story, mots-clés en DM et le premier message."],
  [
    "Un commentaire n’a pas reçu de DM. Que s’est-il passé ?",
    "Chaque personne reçoit un seul DM par automatisation, donc un deuxième commentaire est ignoré. Instagram limite aussi les réponses privées par heure : au-delà, elles attendent dans une file et partent dès qu’il y a de la place. Les échecs s’affichent dans Problèmes d’envoi, sur l’Accueil.",
  ],
  ["Où est passé l’interrupteur de l’IA ?", "Le setter IA a maintenant sa propre page. Active-le ou coupe-le là, pour tout le compte, ou depuis n’importe quelle conversation de la Messagerie pour cette conversation seulement."],
];

export async function helpPage(env: Env, who: Role): Promise<Response> {
  return page("Help", `<div class="card">${HELP.map(([q, a]) => `<div class="qa"><h3>${q}</h3><p>${a}</p></div>`).join("")}</div>`, who, env);
}
