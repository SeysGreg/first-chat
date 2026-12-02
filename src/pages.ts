// Public pages Meta requires before the app can go Live (privacy policy, terms, data deletion instructions).
import { BUSINESS, CONTACT_EMAIL, IG_HANDLE, SITE } from "./brand";
import { FAVICON } from "./theme";

const PRIVACY = `<h1>Politique de confidentialité</h1>
<p>Dernière mise à jour : 28 octobre 2026.</p>
<p>Cette application est exploitée par ${BUSINESS} (${SITE}) pour gérer les messages privés et les commentaires Instagram du compte @${IG_HANDLE}. Elle n’est proposée à aucune autre entreprise ni à aucun autre utilisateur.</p>
<h2>Ce que nous recueillons</h2>
<p>Quand tu envoies un message privé à @${IG_HANDLE}, ou que tu commentes un de ses posts, reels ou lives, nous recevons par l’API officielle d’Instagram le texte du message ou du commentaire, ton identifiant Instagram propre à cette application, ainsi que ton nom d’utilisateur et ton nom publics.</p>
<h2>Ce que nous en faisons</h2>
<p>Uniquement lire tes messages et y répondre, et t’envoyer la ressource que tu as demandée quand ton commentaire contient un mot-clé annoncé par le compte (par exemple « Commente IA et je t’envoie le guide »). Les réponses peuvent être rédigées par un modèle d’intelligence artificielle (Claude, d’Anthropic), et une personne peut les relire avant l’envoi. Nous ne vendons pas tes données, nous ne les utilisons pas pour de la publicité et nous ne les partageons avec personne d’autre.</p>
<h2>Durée de conservation</h2>
<p>L’historique de la conversation est conservé aussi longtemps que nécessaire pour poursuivre la conversation, et il est supprimé sur demande.</p>
<h2>Contact</h2>
<p>${CONTACT_EMAIL}</p>`;

const DELETION = `<h1>Suppression des données</h1>
<p>Pour supprimer tout ce que cette application a enregistré sur toi (tes messages, ton nom d’utilisateur et ton identifiant), écris à ${CONTACT_EMAIL} depuis n’importe quelle adresse, ou envoie le message privé « supprime mes données » à @${IG_HANDLE}, en indiquant ton nom d’utilisateur Instagram. Nous les supprimons sous 7 jours et te le confirmons par retour de message.</p>`;

const TERMS = `<h1>Conditions d’utilisation</h1>
<p>Dernière mise à jour : 28 octobre 2026.</p>
<p>First Chat est un outil interne exploité par ${BUSINESS} (${SITE}) pour le compte Instagram @${IG_HANDLE}. Il n’est proposé à aucune autre entreprise ni à aucun autre utilisateur, et il n’y a rien à quoi s’inscrire.</p>
<p>Si tu envoies un message ou un commentaire à @${IG_HANDLE}, tu peux recevoir des réponses écrites ou préparées avec l’aide de l’intelligence artificielle et relues par une personne. Ces réponses sont données à titre d’information et ne constituent pas un conseil professionnel, financier ou juridique. Tu peux arrêter à tout moment en ne répondant plus, ou demander qu’une personne prenne le relais en le disant.</p>
<p>Tes données sont traitées comme décrit dans notre <a href="/privacy">Politique de confidentialité</a>. Pour les faire supprimer, consulte la page <a href="/data-deletion">Suppression des données</a>.</p>
<p>Questions : ${CONTACT_EMAIL}</p>`;

const PAGES: Record<string, [string, string]> = {
  "/privacy": ["Politique de confidentialité", PRIVACY],
  "/terms": ["Conditions d’utilisation", TERMS],
  "/data-deletion": ["Suppression des données", DELETION],
};

export function legalPage(path: string): Response {
  const [title, body] = PAGES[path] ?? PAGES["/privacy"];
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>${FAVICON}
<style>body{margin:0;background:#fff;color:#1b1b1b;font:16px/1.6 system-ui,sans-serif}main{max-width:680px;margin:0 auto;padding:24px 16px}</style>
</head><body><main>${body}</main></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
