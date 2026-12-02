# SETUP.md : de ce dossier à un First Chat en ligne

**Si tu es une personne :** tu n'as pas besoin de cette page. Lance `npm run setup` et laisse-toi guider. Le README contient la version courte.

**Si tu es Claude (ou un autre agent de code) :** l'utilisateur a dit « installe-le ». Cette page est ton mode d'emploi. **Parle à l'utilisateur en français**, en le tutoyant. Pars du principe qu'il n'a jamais ouvert un terminal : explique chaque étape en une phrase simple avant de la faire, fais tout ce que tu peux toi-même, et ne lui confie que ce qui demande ses mains (se connecter, les codes et les conditions que Meta lui demande d'accepter, coller un secret dans `.env`, autoriser l'accès à son compte). Avec un outil de navigateur, tu fais aussi les clics dans le tableau de bord de Meta (section 3). Une chose à la fois. Coche les étapes dans le chat au fur et à mesure.

## Règles

- **C'est `npm run setup` qui fait le travail.** Ne lance pas de commandes wrangler à la main, ne modifie pas `wrangler.jsonc` ni `src/brand.ts` (ils sont générés à partir de `templates/` et de `firstchat.config.json`), et ne refais pas ses étapes toi-même. S'il s'arrête, il dit pourquoi et quoi faire : corrige ça et relance-le. Il reprend toujours là où il s'est arrêté.
- **Les secrets ne passent jamais par le chat.** L'utilisateur les colle lui-même dans `.env`. Ne fais jamais `cat .env`, ne lis jamais `MY-SETUP.md` à voix haute (il contient le mot de passe de sa console) : dis à l'utilisateur de l'ouvrir.
- **N'utilise jamais `--replace`**, sauf si l'utilisateur dit que le Worker existant est un ancien First Chat à lui.
- Tu ne peux pas répondre aux questions du script pendant qu'il tourne, donc passe les réponses en flags (voir plus bas). Lancé par un agent, il ne pose jamais de question : il se met en pause, affiche ce dont il a besoin, et s'arrête.

## 0. Avant de commencer

Vérifie, et aide pour tout ce qui manque :

- `node -v` affiche 22 ou plus. Sinon : nodejs.org, l'installateur LTS, puis rouvrir le terminal.
- Il a un **compte Instagram professionnel** (Entreprise ou Créateur). Dans l'app Instagram : Paramètres → Type de compte et outils → Passer à un compte professionnel. Gratuit.
- Il a un **compte Facebook** sur lequel il peut se connecter (pour le site développeurs de Meta).
- Un **compte Cloudflare** est créé pendant le setup s'il n'en a pas. Installer et essayer First Chat est gratuit ; pour un vrai usage, il faut Workers Paid, 5 $ par mois. Dis-le-lui dès maintenant, pour que ce ne soit pas une surprise plus tard.

## 1. Trois réponses

Demande, une par une :

1. Son nom d'utilisateur Instagram.
2. Son nom ou le nom de sa boîte. Il est affiché sur la page de confidentialité que Meta exige.
3. Un e-mail de contact. Affiché lui aussi sur cette page, donc un e-mail qu'il accepte de rendre public.

En option : son site web, et un lien que ses DM doivent pouvoir envoyer (un site, une boutique ou une communauté). Sans lien, le setup utilise son profil Instagram, et il pourra le changer plus tard dans les Réglages de la console.

## 2. Lancer le setup

```bash
npm run setup -- --handle=<username> --business="<name>" --email=<email>
```

Ajoute `--website=<site>` et `--link=<https link>` s'il les a donnés.

Un onglet de navigateur s'ouvre pour Cloudflare : dis-lui de se connecter (ou de créer un compte gratuit) et de cliquer sur **Allow**. Ensuite, le setup crée la base de données et la file d'envoi, construit les tables, génère ses mots de passe, met First Chat en ligne et écrit `MY-SETUP.md`. Il se met en pause sur « En attente de l'app Meta ».

S'il s'arrête avant :

- **Plusieurs comptes Cloudflare** : il les liste. Demande lequel, relance avec `--account=<id>`.
- **Pas encore d'adresse workers.dev** (comptes Cloudflare tout neufs) : il choisit un sous-domaine une fois, sur dash.cloudflare.com → Workers & Pages. Puis relance le setup.
- **Un Worker de ce nom existe déjà** : demande-lui si c'est un ancien First Chat à lui. Si non, relance avec `--name=firstchat-2`.
- **Quoi que ce soit à propos de son offre** : Workers Paid, 5 $ par mois, sur dash.cloudflare.com → Workers & Pages → Plans.

## 3. L'app Meta (tu cliques quand tu peux, lui se connecte)

**Fais les clics toi-même quand tu peux.** Si tu as un outil de navigateur qui agit dans le propre navigateur de l'utilisateur (Claude in Chrome, ou computer use), fais les étapes ci-dessous toi-même, dans son navigateur où il est déjà connecté : créer l'app, vérifier que le compte Instagram est dans le portefeuille et relié à une Page Facebook (étape 3), la configuration, la redirection, les autorisations, les App settings, Publish, l'invitation de testeur (étape 9). N'en saute aucune, ne change pas leur ordre, et ne considère ni la Page ni l'invitation de testeur comme optionnelles : une installation sans elles a l'air terminée puis échoue en silence (aucun DM, ou la limite de Meta de 200 appels par heure dès le premier post qui marche). Ne lui confie que ce qui lui revient :

- **Se connecter** à Facebook, et tout mot de passe que Meta demande en chemin (il le redemande à la création d'une app). Ne tape jamais un mot de passe.
- **S'inscrire comme développeur Meta** (étape 1) : Meta envoie des codes sur son téléphone ou son e-mail et lui demande d'accepter ses conditions.
- **Créer un portefeuille business** s'il n'en a pas (étape 2) : son nom et son e-mail pro.
- **Ajouter son compte Instagram au portefeuille** s'il n'y est pas (étape 3) : on lui demande ses identifiants Instagram.
- **Une nouvelle Page Facebook**, seulement si le compte Instagram n'en a aucune à relier (étape 3) : demande-lui comment l'appeler, puis crée-la une fois qu'il a dit oui. Relier une Page qu'il a déjà, c'est un clic que tu fais.
- **Accepter l'invitation de testeur** dans Instagram (étape 9) : tu ajoutes le testeur côté Meta ; le bouton Accept est sur son compte Instagram, donc c'est lui qui clique, ou toi seulement après qu'il a dit oui à exactement ça.
- **L'App secret** : il le colle dans `.env` après `META_APP_SECRET=` (c'est toi qui lances le setup, donc rien ne le lui demande ; s'il lance `npm run setup` dans son propre terminal, le script le demande avec la saisie masquée). Ne le lis pas toi-même sur la page. L'App ID et le Configuration ID ne sont pas secrets : lis-les et passe-les avec `--app-id` / `--config-id`.
- **Le dernier écran de partage de Meta** (portefeuille business, Page, compte Instagram, Confirm) quand il se connecte à First Chat : il donne accès à son compte, donc c'est lui qui clique, ou toi seulement après qu'il a dit oui à exactement ça.

Tu ne règles pas le webhook : `npm run setup` le règle par l'API de Meta dès qu'il a l'App ID et l'App secret (apps en Unified login), après avoir attendu que la nouvelle adresse réponde. Si Meta refuse, relance le setup ; s'il refuse encore, l'utilisateur le règle à la main (API setup with Unified login → 3. Configure webhooks) et copie lui-même le verify token depuis la ligne `META_VERIFY_TOKEN=` de `.env` (ne le répète pas dans le chat). Sur une ancienne app en connexion Instagram, le webhook est l'étape 5 et le verify token est dans `MY-SETUP.md` : l'utilisateur le copie depuis là.

Sans outil de navigateur : dis à l'utilisateur d'ouvrir `MY-SETUP.md` dans ce dossier. Il contient les étapes avec ses propres adresses déjà remplies, à copier-coller. Accompagne-le une étape à la fois et attends son « c'est fait » après chacune. Son adresse est la valeur `url` de `firstchat.config.json`, si tu as besoin d'y faire référence.

**Deux sortes d'apps Meta.** Toute app créée depuis fin octobre 2026 ne propose que **API setup with Unified login** : c'est le cas par défaut, et ce sont les étapes ci-dessous. Une ancienne app qui affiche encore **API setup with Instagram login** suit les anciennes étapes : lance `npm run setup -- --login=instagram` et `MY-SETUP.md` est réécrit avec celles-là (leurs numéros diffèrent de ceux-ci). La valeur `login` de `firstchat.config.json` dit laquelle une installation utilise.

Les étapes (Unified login), pour que tu puisses répondre à ses questions (dans chaque adresse, `<url>` est la sienne) :

1. developers.facebook.com/apps, connecté avec le compte Facebook qui gère le compte Instagram. S'inscrire comme développeur si c'est demandé.
2. **Create app** → n'importe quel nom → cas d'usage **Content management → Manage messaging & content on Instagram** → son portefeuille business (ou un nouveau) → **Create app**.
3. Le compte Instagram doit être dans ce portefeuille business (business.facebook.com/settings → Accounts → Instagram accounts ; c'est comme ça qu'il est choisi à la connexion, sans mot de passe Instagram) **et relié à une Page Facebook du même portefeuille** : clique sur le compte → **Connected assets** doit afficher une Page. S'il n'y en a aucune, relies-en une à cet endroit ; s'il n'a pas de Page, crées-en une d'abord (Accounts → Pages → Add → Create a new Facebook Page ; n'importe quel nom, elle peut rester vide). Obligatoire, pas optionnel : voir « La Page » plus bas.
4. Tableau de bord → **Customize the Manage messaging & content on Instagram use case** → **API setup with Unified login** (« API setup with Instagram login is not available for newer apps » est normal) → **Create new configuration** → **Create from template**. Note le **Configuration ID** (son token n'expire jamais).
5. **Register a new redirect URL**, sur la même page : `<url>/auth/callback`, Save.
6. **Use cases → Customize → Permissions and features** : **Add** sur `business_management` et `pages_show_list`. La configuration ne propose que les autorisations que le cas d'usage possède.
7. **Facebook Login for Business → Configurations → Edit** : assets **Pages** activé, **Ad accounts** désactivé ; autorisations `business_management`, `pages_show_list`, `instagram_basic`, `instagram_manage_messages`, `instagram_manage_comments` (celles des pubs et content_publish désactivées). Save.
8. **App settings → Basic** : domaine de l'app (l'adresse sans `https://`), confidentialité `<url>/privacy`, conditions `<url>/terms`, suppression des données `<url>/data-deletion`, une catégorie ; note l'**App ID** et l'**App secret**. Puis **Publish** dans le menu de gauche → **Publish**. Pas besoin d'icône ni d'App Review. (Ces réglages ne peuvent pas passer par l'API, sauf si le propriétaire de l'app l'active dans App settings → Advanced, donc ils restent des clics.)
9. **App roles → Roles** : ajoute son compte Instagram comme **Instagram tester**, puis accepte l'invitation dans Instagram : Settings → Website permissions → Apps and websites → Tester invites (les mêmes menus, traduits, si son Instagram est en français). Tous les comptes n'en ont pas besoin, mais quand c'est nécessaire, rien ne le signale : la connexion marche, puis les conversations reviennent vides et aucun DM n'arrive jamais par webhook tant que l'invitation n'est pas acceptée. Donc fais-le toujours.

Le webhook n'est pas une étape : le setup le règle (`connectWebhook` dans `scripts/setup.mjs`, `POST /<app id>/subscriptions` avec le token propre de l'app), et `npm run check` confirme qu'il pointe vers son adresse. Si Meta refuse, le setup affiche la méthode manuelle (API setup with Unified login → 3. Configure webhooks).

**La Page : chaque installation en relie une et la partage à la connexion.** Deux choses en dépendent. (1) L'arrivée des DM : à la connexion, Meta demande un portefeuille business, une Page (Meta la marque optionnelle ; pour First Chat elle ne l'est pas) et le compte Instagram. Si le compte Instagram est relié à une Page Facebook et que cette Page n'est pas partagée, les commentaires arrivent quand même par webhook, mais les DM jamais (Meta documente ça comme une limitation temporaire ; confirmé en conditions réelles le 2026-11-27) ; la synchro des DM manqués les enregistre avec une minute de retard, donc les automatisations et l'IA répondent en retard. (2) Les limites de Meta : First Chat envoie chaque message par la Page, que Meta compte sur le budget propre de la Page. Sans Page partagée, les messages sortent du budget propre de l'app Meta, environ 200 appels par heure pour une app à un seul utilisateur, et un post qui marche bien tombe sur « Application request limit reached » (code 4) en quelques minutes. `npm run check` a une ligne pour ça (« Ta Page Facebook est partagée »). La correction quand elle manque : relier une Page (étape 3), se reconnecter sur `<url>/auth/start` et la partager.

Les anciennes étapes (connexion Instagram) :

1. et 2. comme au-dessus, mais le cas d'usage est **Other** → type **Business**.
3. Ajoute le produit **Instagram** → **API setup with Instagram login**.
4. Note l'**Instagram app ID** et l'**Instagram app secret** sur cette page.
5. **Configure webhooks** : callback URL `<url>/meta`, verify token depuis `MY-SETUP.md`. Verify and save, puis active les champs `messages`, `messaging_postbacks`, `messaging_seen`, `messaging_referral`, `message_reactions`, `message_edit`, `comments`, `live_comments`.
6. **Set up Instagram business login** (déplie d'abord cette section : le bouton ne fait rien tant qu'elle est repliée) → Business login settings : OAuth redirect URI `<url>/auth/callback`, deauthorize callback `<url>/deauthorize`, data deletion request URL `<url>/data-deletion`.
7. **App settings → Basic** : domaine de l'app (l'adresse sans `https://`), privacy policy URL `<url>/privacy`, terms URL `<url>/terms`, data deletion callback `<url>/data-deletion`, une catégorie, une icône d'app (`assets/icon.png` fait l'affaire). Save.
8. **App roles → Roles** : ajoute son compte Instagram comme **Instagram tester**, puis accepte l'invitation dans Instagram : Settings → Website permissions → Apps and websites → Tester invites.
9. Passe l'app de Development à **Live**. Meta peut d'abord demander un data use checkup ou des infos sur l'entreprise. **L'App Review n'est pas nécessaire** pour un compte qu'il possède.

Meta déplace souvent ses menus. Si un libellé n'est pas là où l'étape l'indique, cherche ce qui s'en rapproche le plus sur la même page avant d'envoyer l'utilisateur ailleurs.

Ensuite :

- Fais coller à l'utilisateur l'**App secret** (anciennes apps : l'**Instagram app secret**) dans `.env`, après `META_APP_SECRET=`, et attends qu'il te dise que c'est fait.
- Demande l'**App ID** et le **Configuration ID** (des nombres, pas des secrets ; anciennes apps : seulement l'**Instagram app ID**) et lance :

```bash
npm run setup -- --app-id=<App ID> --config-id=<Configuration ID>
```

Il enregistre le secret, met la version finale en ligne et se met en pause sur « Connecte ton compte Instagram ».

## 4. Connecter Instagram

Sur un ordinateur (le bouton n'est pas affiché sur téléphone). Avec un outil de navigateur, ouvre la page et clique toi-même sur le bouton ; l'écran de partage de Meta lui revient (section 3) :

1. Ouvre `<url>/login` et clique sur **Se connecter avec Instagram**.
2. Connecte-toi avec le compte donné à l'étape 1 et accepte. Sur une app en Unified login, Meta demande quels éléments partager : son portefeuille business, **la Page Facebook reliée au compte Instagram** (étape 3 ; Meta la marque optionnelle, choisis-la quand même), et seulement ce compte Instagram. La première connexion relie le compte ; tout autre compte Instagram est refusé.

Si Meta affiche une erreur à la place, elle donne la cause (l'URL de redirection de l'étape 5, ou l'invitation de testeur : étape 9, anciennes apps étape 8). Les erreurs propres à First Chat disent quoi corriger (« Meta n'a partagé aucun compte Instagram » = `business_management` manque dans la configuration). Il peut toujours entrer avec le mot de passe de `MY-SETUP.md` sur la même page, puis cliquer sur **Connecter Instagram** en haut à gauche.

Ensuite, lance :

```bash
npm run check
```

Chaque ligne doit avoir un ✓, sauf « Rien n'est encore jamais arrivé d'Instagram », qui vient juste après. Sur une app en Unified login, ne continue pas tant que « Ta Page Facebook est partagée » n'a pas son ✓ : sinon, relie la Page (étape 3), ouvre `<url>/auth/start`, partage-la, et relance la vérification.

## 5. Le prouver

Depuis un **deuxième** compte Instagram (celui d'un ami ou un compte secondaire ; un message à soi-même ne compte pas) :

1. **Un DM.** Envoie un DM au compte. Il doit apparaître dans la Messagerie de la console en quelques secondes, et `npm run check` affiche maintenant le dernier envoi d'Instagram. Si rien n'arrive, c'est dans presque tous les cas que l'app n'est pas publiée (étape 8 ; anciennes apps 9) ou que le webhook n'est pas réglé (`npm run check` le dit ; `npm run setup` le remet) ; sur une app en Unified login, ça peut aussi être que l'invitation de testeur Instagram n'a pas été acceptée (étape 9). Si le DM n'arrive qu'au bout d'une minute environ (par la synchro, pas par le webhook) sur une app en Unified login, la Page Facebook reliée n'a pas été partagée à la connexion : reconnecte-toi sur `<url>/auth/start` et choisis-la.
2. **Une automatisation sur commentaire.** Dans la console : Automatisations → Nouvelle automatisation → le modèle **Mot-clé en commentaire → lien en DM** → choisis un post, un mot-clé de test et son lien → **Publier**. Commente le mot-clé depuis le deuxième compte : le DM arrive en quelques secondes.

C'est fini quand les deux ont marché. Montre-lui où sont les choses : l'adresse de la console, `MY-SETUP.md`, `npm run check`, `npm run update`.

Ensuite, l'offre Cloudflare : si son compte est encore sur l'offre gratuite, dis-lui que First Chat a besoin de Workers Paid (5 $ par mois) avant de compter dessus ou d'y déplacer des automatisations depuis un autre outil : dash.cloudflare.com → Workers & Pages → Plans. Sur l'offre gratuite, Cloudflare coupe chaque tâche de fond après 10 millisecondes de calcul, donc les délais de plus de 15 secondes, les relances, les nouvelles tentatives, les envois groupés et les alertes téléphone ne marchent plus.

## 6. Proposer les extras, une question à la fois

- **Alertes sur téléphone** (recommandé) : installer l'app gratuite ntfy, s'abonner à un long sujet aléatoire, le mettre dans `.env` en `ALERT_TOPIC=`, lancer `npm run setup`.
- **Réponses IA (bêta)** : docs/AI.md. Quand il dit « aide-moi à écrire le script de l'IA » : interroge-le avec une petite question à la fois (ce qu'il vend, le prix, ce qu'il y a dedans, les vrais résultats de ses clients, qui achète), et demande-lui de coller 10 à 20 messages qu'il a vraiment écrits à des gens en DM. Construis la voix à partir de ces messages, pas à partir d'adjectifs. Remplis chaque `<<FILL: ...>>` de `src/prompt.ts` et `src/knowledge.ts`, garde le framework, les objections et les actions tels qu'ils sont écrits, puis `npm run setup`. Il ajoute lui-même `ANTHROPIC_API_KEY=` dans `.env`.
- **Il utilise aussi Manychat sur ce compte ?** Lis CLAUDE.md, section « Manychat », avant de déplacer le moindre mot-clé.
- **Les anciennes conversations** : `scripts/backfill.mjs` importe l'historique des DM (CLAUDE.md, Lab Notes). 90 jours suffisent largement.
