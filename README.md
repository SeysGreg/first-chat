# 💬 First Chat

**L'automatisation de tes DM Instagram, chez toi.** Quelqu'un commente un mot-clé sous ton reel, et il reçoit ton DM avec le lien en une seconde. Réponses aux stories, mots-clés en DM, éditeur visuel, messagerie en direct et tes chiffres : tout est inclus.

C'est open source et ça tourne sur ton propre compte Cloudflare, avec l'API officielle d'Instagram. Tes contacts et tes conversations restent dans ta base de données à toi, et tu ne paies pas au nombre de contacts. Si tu as déjà utilisé Manychat, tu vas retrouver tes repères : First Chat, c'est la même chose, mais hébergée chez toi, pour un compte Instagram.

**Pas besoin de savoir coder.** Une seule commande installe tout et te dit où cliquer.

> [!NOTE]
> **Faire tourner First Chat coûte 5 $ par mois.** Le logiciel est gratuit, l'installer et le tester aussi. Mais pour l'utiliser pour de vrai, il te faut l'offre Workers Paid de Cloudflare. Tout est expliqué dans [Combien ça coûte](#combien-ça-coûte).

> [!TIP]
> **Tu veux aller plus loin ?** Un outil de DM, c'est bien. Mais ce qui te ramène des clients, c'est ce que tu dis dedans et ce qui se passe après. Si tu veux qu'on regarde ça ensemble, [réserve ton appel](https://personal-ascension.com/canal).

![L'accueil de First Chat : messages, portée, taux de réponse et meilleures automatisations](assets/screenshots/home.png)

<sub>Les captures montrent des données d'exemple inventées. Tu peux ouvrir la même console sur ton ordi avec `npm run preview`.</sub>

## Ce que ça fait

- **Commentaire → DM.** Quelqu'un commente ton mot-clé sous un post ou un reel, il reçoit ton DM, avec en option une réponse publique sous son commentaire. Ça marche sur un post, sur tous tes posts, ou sur le prochain que tu publies.
- **Stories et DM.** Ça se déclenche sur une réponse à ta story, une mention en story, un mot-clé en DM ou le premier message de quelqu'un.
- **Un éditeur visuel.** Des messages avec boutons et réponses rapides, des délais, des conditions, des tests A/B et des tags, posés comme des cartes sur un tableau. Le brouillon s'enregistre tout seul, et « Publier » le met en ligne.
- **Une messagerie.** Toutes tes conversations en direct au même endroit, avec les photos, les vocaux et les réactions. Tu peux répondre à la main quand tu veux.
- **Contacts et tags.** Tous ceux qui t'ont écrit ou ont commenté, avec une recherche.
- **Tes chiffres.** Messages, personnes touchées, taux de réponse, taux de clic et tes meilleures automatisations.
- **Des envois fiables.** Les messages attendent leur tour sous la limite horaire d'Instagram et repartent en cas d'échec, les commentaires ratés sont rattrapés, et ton téléphone peut te prévenir si quelque chose bloque.
- **Réponses IA (bêta, en option).** Un assistant qui répond à tes DM avec ta voix. Il est éteint par défaut. Tout le reste marche sans lui.

| Tes automatisations | Une automatisation, avec ses chiffres |
| --- | --- |
| ![La liste des automatisations avec leurs envois et leurs taux de clic](assets/screenshots/automations.png) | ![Une automatisation publiée : le déclencheur, le message et ses chiffres clés](assets/screenshots/automation.png) |

![La messagerie : toutes les conversations, avec les tags et la fenêtre de réponse](assets/screenshots/inbox.png)

## Ce qu'il te faut

| | Prix | À savoir |
| --- | --- | --- |
| Un compte Instagram **professionnel** | Gratuit | Créateur ou entreprise. Ça se change dans l'app Instagram : Paramètres → Type de compte et outils. |
| Un compte Facebook | Gratuit | Il sert une fois, pour créer ta propre app chez Meta. Instagram l'impose pour tous les outils de DM. |
| Une page Facebook liée à ton Instagram | Gratuit | Tes DM partent par elle, ce qui t'évite la limite la plus serrée de Meta. L'installation en lie une, ou en crée une vide si tu n'en as pas. |
| Un compte Cloudflare | 5 $ par mois | C'est là que First Chat tourne. L'installation crée le compte avec toi. L'installer et le tester, c'est gratuit ; l'utiliser pour de vrai demande Workers Paid. Voir [Combien ça coûte](#combien-ça-coûte). |
| Un ordi avec Node.js 22 ou plus | Gratuit | Mac, Windows ou Linux. Tu le trouves sur [nodejs.org](https://nodejs.org) (le gros bouton « LTS »). |

Prévois environ 45 minutes. La plupart du temps, tu cliques sur le site développeur de Meta, et l'installation te donne une page avec chaque clic et tes propres valeurs déjà remplies.

## Combien ça coûte

First Chat est gratuit et open source. Pour le faire tourner, il te faut **l'offre Workers Paid de Cloudflare, à 5 $ par mois**. Instagram et Meta ne facturent rien, et les réponses IA (en option) coûtent quelques centimes par conversation, payés à Anthropic.

**Pourquoi l'offre gratuite de Cloudflare ne suffit pas.** Elle coupe chaque exécution après 10 millisecondes de calcul. La tâche que First Chat lance chaque minute (délais de plus de 15 secondes, relances, nouveaux essais, envois groupés, alertes sur ton téléphone, rattrapage des messages ratés) a besoin de plus dès qu'un compte tourne pour de vrai. Cloudflare la coupe, et ces fonctions s'arrêtent sans prévenir. L'offre gratuite limite aussi la base de données à 5 millions de lignes lues et 100 000 écrites par jour, et une vraie messagerie dépasse ça.

**Comparé à Manychat** (prix US sur [manychat.com/pricing](https://manychat.com/pricing), novembre 2026) :

- L'offre payante la moins chère de Manychat, Essential, coûte 14 $ par mois en annuel, ou 17 $ au mois, pour 250 contacts actifs (les gens avec qui tu échanges dans le mois).
- Le prix de Manychat monte avec tes contacts actifs. Au mois, 7 500 contacts coûtent 99 $, 25 000 coûtent 199 $ et 50 000 coûtent 299 $, à chaque fois sur l'offre la moins chère.
- Cloudflare ne facture pas au contact. Workers Paid inclut 10 millions de requêtes et 25 milliards de lignes lues par mois, et au-delà tu paies à l'usage, pas au contact.

Pour passer à l'offre payante : [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Plans** → **Workers Paid**.

## L'installer

### 1. Récupère le code

Ouvre un terminal. Sur Mac, c'est l'app **Terminal** ; sur Windows, **PowerShell**. Colle ça :

```bash
git clone https://github.com/SeysGreg/first-chat.git
```

```bash
cd first-chat
```

Pas de `git` ? Installe-le depuis [git-scm.com](https://git-scm.com) et relance les deux lignes. (Le bouton vert **Code** → **Download ZIP** marche aussi, mais `npm run update` a besoin de git pour récupérer les nouvelles versions.)

### 2. Lance l'installation

**Le plus simple, c'est avec [Claude Code](https://claude.com/claude-code).** Lance-le dans le dossier :

```bash
claude
```

Puis écris **installe-le**. Claude fait tout, t'explique chaque étape avec des mots simples et te guide sur les moments où il a besoin de toi.

**Ou fais-le toi-même.** Il te pose trois questions et fait le reste :

```bash
npm run setup
```

Dans les deux cas, tu peux t'arrêter quand tu veux. Relance-le, il reprend là où il s'était arrêté.

### Ce que fait l'installation, et ce que tu fais

| L'installation fait ça pour toi | Toi, tu fais ça |
| --- | --- |
| Installe les outils de First Chat | Réponds à trois questions : ton nom d'utilisateur Instagram, ton nom ou ta marque, un e-mail de contact |
| Crée ta base de données et ta file d'envoi sur Cloudflare | Clique sur **Allow** quand Cloudflare s'ouvre dans ton navigateur |
| Construit toutes les tables | |
| Crée tes mots de passe et les range en sécurité | |
| Met First Chat en ligne, à ta propre adresse | |
| Écrit **MY-SETUP.md** : l'adresse de ta console, ton mot de passe, et chaque clic à faire chez Meta avec tes valeurs déjà remplies | Suis ses étapes sur le site de Meta (environ 15 minutes ; avec Claude dans ton navigateur, Claude clique pour toi), puis recolle l'App secret |
| Vérifie qu'Instagram arrive à joindre ton First Chat | Clique sur **Se connecter avec Instagram** dans ta nouvelle console |
| Attend que ton premier message de test arrive | Envoie un DM à ton compte depuis un autre compte |

### 3. Vérifie

```bash
npm run check
```

Il regarde ton installation en ligne et te dit, avec des mots simples, ce qui marche et ce qu'il faut corriger.

## Ta première automatisation

1. Ouvre ta console (l'adresse est dans `MY-SETUP.md`) et clique sur **Automatisations** → **Nouvelle automatisation**.
2. Prends le modèle **Mot-clé en commentaire → lien en DM** (ou **Partir de zéro**, avec le déclencheur **Quelqu'un commente ton post ou ton reel**). Choisis le post et tape un mot-clé, par exemple `GUIDE`.
3. Clique sur la carte du message et écris ton DM. Mets ton lien sur son bouton.
4. Clique sur **Tester**. Tu reçois un code à 3 chiffres : envoie-le en DM à ton compte depuis un autre compte pour voir tout le parcours, autant de fois que tu veux.
5. Clique sur **Publier**. À partir de là, tous ceux qui commentent le mot-clé reçoivent le DM.

## Comment ça marche, en clair

```mermaid
flowchart LR
  A["Quelqu'un commente ou t'écrit<br/>sur Instagram"] -->|"Instagram prévient<br/>ton First Chat"| B["Ton First Chat<br/>(sur Cloudflare)"]
  B -->|"envoie ta réponse"| A
  B <--> C[("Ta base de données")]
  D["Toi, dans la console"] <--> B
```

- **Instagram prévient ton First Chat** dès que quelqu'un commente ou t'écrit. Cette notification, ça s'appelle un *webhook*.
- **Ton First Chat**, c'est un petit programme qui tourne chez Cloudflare (eux appellent ça un *Worker*). Il est toujours allumé. Ton ordi, lui, peut être éteint.
- Il cherche l'automatisation qui correspond et **envoie ta réponse** avec l'API officielle d'Instagram.
- Tout est enregistré dans **ta base de données**, elle aussi sur ton compte Cloudflare.
- **La console**, c'est le site où tu construis tes automatisations, où tu lis tes messages et où tu vois tes chiffres.

La visite complète, avec un lexique : [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## Les commandes du quotidien

À lancer dans le dossier `first-chat`.

| Commande | Ce qu'elle fait |
| --- | --- |
| `npm run check` | Est-ce que tout marche ? Te dit ce qui cloche et comment le réparer. |
| `npm run update` | Récupère la dernière version de First Chat et la met en ligne. Tes réglages ne sont jamais touchés. |
| `npm run setup` | Relance-le après avoir changé un réglage ou ajouté une clé. C'est toujours sans risque. |
| `npm run preview` | Ouvre une console d'entraînement sur ton ordi, avec des données inventées. Rien n'est envoyé. |

## Où sont tes affaires

Ces fichiers sont à toi. Git les ignore : les mises à jour ne les écrasent jamais et ils ne partent jamais en ligne par erreur.

| Fichier | Ce qu'il contient |
| --- | --- |
| `firstchat.config.json` | Tes réponses : ton Instagram, le nom de ta marque, ton lien |
| `.env` | Tes mots de passe et tes clés. Ne le partage jamais. |
| `MY-SETUP.md` | L'adresse de ta console, ton mot de passe et tes étapes Meta. Ne le partage jamais. |
| `src/prompt.ts`, `src/knowledge.ts` | Le script de l'IA, si tu l'allumes |

## Les mises à jour

```bash
npm run update
```

Ça récupère la dernière version de First Chat, applique les changements de base de données qui vont avec et met la nouvelle version en ligne. Les fichiers du dessus ne sont jamais touchés.

**Tu l'as forké sur GitHub ?** Ton dossier prend ses mises à jour sur ton fork, pas sur ce dépôt. Ouvre ton fork sur GitHub et clique d'abord sur **Sync fork**, puis lance `npm run update`. Si tu n'as pas synchronisé, `npm run update` te dit juste « Already up to date ».

**Tu as modifié le code toi-même ?** Quand une mise à jour touche un fichier que tu as changé, `npm run update` s'arrête avant de toucher à quoi que ce soit. Tu verras « Not possible to fast-forward » ou « Your local changes would be overwritten ». Ton First Chat en ligne continue de tourner sur ta version. Pour mélanger tes changements et la mise à jour :

```bash
git add -A && git commit -m "Mes changements"
```

```bash
git pull --no-rebase
```

Puis relance `npm run update`. Git mélange les deux tout seul et ne s'arrête que sur les lignes que vous avez changées tous les deux, pour que tu choisisses ce qui reste. Avec Claude Code, demande-lui juste de « fusionner la dernière mise à jour de First Chat en gardant mes changements ».

**Le script de l'IA reste à toi.** `src/prompt.ts` et `src/knowledge.ts` ont été copiés depuis `templates/` à l'installation, donc les mises à jour n'y touchent jamais. Quand `templates/prompt.ts` s'améliore, compare-le avec ta copie et reprends ce que tu veux.

## Questions

**Je dois savoir coder ?** Non. L'installation, c'est une commande, et les automatisations se construisent en cliquant dans la console.

**Ça coûte combien ?** 5 $ par mois pour l'offre Workers Paid de Cloudflare, dont First Chat a besoin pour tourner pour de vrai. Le logiciel est gratuit, et tu peux l'installer et le tester avec l'offre gratuite de Cloudflare. Les réponses IA (en option) coûtent quelques centimes par conversation, payés à Anthropic. Le détail est dans [Combien ça coûte](#combien-ça-coûte).

**Instagram l'autorise ?** First Chat utilise seulement l'API officielle d'Instagram, la même que les autres outils de DM, et respecte ses règles dès sa conception (voir plus bas). Rester dans les clous, ça reste ta responsabilité.

**Où sont mes données ?** Dans une base de données sur ton propre compte Cloudflare. Personne d'autre ne les voit, nous compris.

**Je peux gérer plusieurs comptes Instagram ?** Un compte par installation. Pour un deuxième compte, refais l'installation dans un deuxième dossier avec `npm run setup -- --name=firstchat-deux`.

**Ça peut envoyer un DM à mes nouveaux abonnés ?** Non. Instagram ne prévient pas les apps extérieures quand quelqu'un s'abonne à toi.

**Quelque chose ne marche pas.** Lance `npm run check`, puis regarde [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md).

## Réponses IA (bêta)

En option, un assistant peut répondre à tes DM avec ta voix grâce à Claude, à partir d'un script et d'infos que tu écris. Il est éteint par défaut, il ne peut pas s'allumer tant que son script n'est pas écrit, et il est encore en rodage. Pour l'allumer : [docs/AI.md](docs/AI.md).

## Les règles d'Instagram

- Les messages automatiques ne partent que dans les 24 heures qui suivent le dernier message, commentaire ou clic de la personne. À la main, depuis l'app Instagram, tu peux toujours répondre.
- Pour un compte qui t'appartient, l'accès standard de Meta suffit. Pas besoin d'App Review, mais ton app Meta doit être passée en **Live**.
- Les boutons et les réponses rapides s'affichent dans l'app Instagram sur téléphone, pas sur ordi.
- À certains endroits, la loi oblige à dire aux gens qu'un robot leur répond. Si tu allumes les réponses IA, active `DISCLOSE` dans `src/autonomy.ts` si ça te concerne.
- Les photos, vocaux et vidéos sont chargés quand tu les regardes et jamais stockés, comme le demandent les conditions de Meta.

## Pour les développeurs

```bash
npm test            # tous les tests, avec du vrai SQL via une base D1 locale
npm run typecheck
npm run deploy      # refuse tant que l'installation n'est pas finie
npx wrangler tail   # les logs en direct
node scripts/fc.mjs # gérer les automatisations depuis le terminal (liste, copie sur ton prochain post, publication, on/off, stats, envois groupés)
```

`wrangler.jsonc` et `src/brand.ts` sont construits à partir de `templates/` et de `firstchat.config.json` par `npm run setup` (et à chaque `npm install`). Ils sont ignorés par git, comme `src/prompt.ts` et `src/knowledge.ts`. Tu veux garder ta propre version dans git ? Supprime ces lignes du `.gitignore`. [CLAUDE.md](CLAUDE.md) explique comment le code est organisé.

Quand tu signales un problème, joins ce qu'affiche `npm run check`. Ne poste jamais ton `.env` ni ton `MY-SETUP.md`.

## Licence et marques

Partagé par Evann Chatraix, fondateur de [Personal Ascension](https://personal-ascension.com/canal). Code sous licence [MIT](LICENSE).

First Chat est un projet indépendant. Il n'est ni affilié, ni soutenu, ni sponsorisé par Manychat, Meta, Instagram, Cloudflare, Anthropic ou Skool. Leurs noms sont des marques de leurs propriétaires et ne servent ici qu'à dire avec quoi First Chat fonctionne, ou de quoi il est une alternative.
