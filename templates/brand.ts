// Pour qui tourne ce First Chat : le seul fichier qui nomme le compte et le business. Tout le reste le lit.
// `npm run setup` construit src/brand.ts à partir de ce modèle et de tes réponses dans firstchat.config.json ; une valeur
// que tu n'as pas encore donnée reste un marqueur REPLACE, et `npm run deploy` refuse tant qu'il en reste un.

// L'adresse publique de ton Worker : les liens suivis, les liens des boutons et les alertes pointent ici.
export const ORIGIN = "https://firstchat.REPLACE-SUBDOMAIN.workers.dev";
export const IG_HANDLE = "REPLACE_IG_HANDLE"; // le compte Instagram, sans @
export const BUSINESS = "REPLACE_BUSINESS_NAME"; // qui fait tourner l'appli, affiché dans la politique de confidentialité et les conditions (ta société, ou ton nom)
export const SITE = "REPLACE_WEBSITE"; // ex. example.com
export const CONTACT_EMAIL = "REPLACE_CONTACT_EMAIL"; // demandes de confidentialité et de suppression de données
export const COMMUNITY = "REPLACE_COMMUNITY_NAME"; // ce que vend l'IA (optionnelle), tel que la console l'appelle
// Seulement si tu vends une communauté Skool : le ou les identifiants de son adresse, ex. skool.com/mon-groupe → "mon-groupe".
// Le premier est celui en service (lecture des inscriptions et des membres) ; ajoute les anciens après si tu as déjà
// renommé le groupe. Laisse vide si tu n'utilises pas Skool.
export const SKOOL_GROUPS: string[] = ["REPLACE-SKOOL-SLUG"];

// "skool.com/<identifiant>" pour n'importe lequel des identifiants, plus nos propres liens suivis /l/.
export const LINK_RE = new RegExp(SKOOL_GROUPS.length ? `skool\\.com\\/(${SKOOL_GROUPS.join("|")})|\\/l\\/` : "\\/l\\/", "i");
// SQL : est-ce que m.text (ou text) contient un lien Skool vers l'un des identifiants ? Jamais, s'il n'y en a aucun.
export const skoolLinkSql = (col: string) => SKOOL_GROUPS.map((g) => `instr(${col}, 'skool.com/${g}') > 0`).join(" OR ") || "0";
