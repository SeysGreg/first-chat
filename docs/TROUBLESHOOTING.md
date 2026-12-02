# Dépannage

**Commence toujours par là :**

```bash
npm run check
```

Il regarde ton First Chat en ligne et liste ce qui marche et ce qui ne marche pas, avec la correction à côté de chaque problème. La plus grande partie de cette page, c'est la version longue de ce qu'il te dit.

Relancer `npm run setup` est toujours sans risque. Il ne supprime jamais rien et reprend là où il s'est arrêté.

## Pendant le setup

| Ce que tu vois | Ce qu'il faut faire |
| --- | --- |
| `npm: command not found` ou `node: command not found` | Node.js n'est pas installé. Télécharge-le sur nodejs.org (le bouton « LTS »), ferme et rouvre ton terminal, réessaie. |
| « First Chat a besoin de Node 22 ou plus récent » | Installe la version actuelle depuis nodejs.org par-dessus l'ancienne. |
| L'onglet Cloudflare ne s'est jamais ouvert | Relance `npm run setup`. S'il ne s'ouvre toujours pas, copie dans ton navigateur le lien que le terminal affiche. |
| « Cloudflare veut d'abord que tu confirmes ton adresse e-mail » | Clique sur le lien de l'e-mail que Cloudflare t'a envoyé à l'inscription, puis relance le setup. |
| « n'a pas encore d'adresse workers.dev » | Chaque compte Cloudflare choisit un nom, une seule fois. Ouvre dash.cloudflare.com → Workers & Pages, choisis un sous-domaine, puis relance le setup. |
| « a déjà un Worker qui s'appelle firstchat » | Il y a déjà quelque chose de ce nom sur ton compte Cloudflare. Le setup s'arrête au lieu de le remplacer et affiche les deux façons de continuer. |
| Un message sur ton offre, ou sur les queues | Ouvre dash.cloudflare.com → Workers & Pages → Plans et passe sur Workers Paid (5 $ par mois), puis relance le setup. |
| Autre chose | Tous les détails sont dans `.wrangler/setup.log`. Il peut contenir l'id et l'e-mail de ton compte Cloudflare, donc relis-le avant de le partager. |

## L'app Meta

Ce sont les étapes de `MY-SETUP.md`. Le numéro d'étape te dit où regarder.

| Problème | Cause habituelle |
| --- | --- |
| Meta dit que la callback URL ou le verify token n'ont pas pu être validés | Sur une app récente (Unified login), le setup règle le webhook lui-même : relance `npm run setup`. Sur une ancienne app en connexion Instagram, c'est l'étape 5 : une espace en trop ou une mauvaise valeur collée, donc recopie les deux. Lance `npm run check` : si « Répond au test de webhook d'Instagram » a un ✓, ton côté est bon. |
| Une erreur sur la redirect URI quand tu te connectes | Étape 5 (anciennes apps : étape 6) : l'URL de redirection doit correspondre exactement et se terminer par `/auth/callback`. |
| Une erreur sur ton rôle de développeur, ou parce que tu n'es pas testeur | Étape 9 (anciennes apps : étape 8) : ajoute ton compte Instagram comme Instagram tester, **et** accepte l'invitation dans Instagram. Il faut les deux. |
| Le bouton **Business login settings** ne fait rien | Déplie d'abord cette section de la page, puis clique dessus. |
| Meta dit « API setup with Instagram login is not available for newer apps » | C'est normal pour toute app créée depuis fin octobre 2026. Les étapes par défaut de First Chat sont faites pour ce type d'app (Unified login). Seule une ancienne app qui propose encore la connexion Instagram a besoin de `npm run setup -- --login=instagram`. |
| « Meta n'a partagé aucun compte Instagram avec First Chat » après la connexion | Il manque `business_management` dans la configuration de connexion (étapes 6 et 7), ou tu n'as pas coché ton compte quand Meta l'a demandé. Ajoute-la, puis reconnecte-toi. |
| `npm run check` dit « Ta Page Facebook n'est pas partagée avec First Chat » | Ton compte Instagram doit être relié à une Page Facebook (étape 3 : business.facebook.com/settings → Instagram accounts → ton compte → Connected assets), et cette Page doit être choisie quand tu te connectes. Relie-la, ouvre `<ton adresse>/auth/start`, et coche la Page en plus de ton compte Instagram. Sans elle, les DM arrivent en retard ou pas du tout, et Meta limite tes messages à environ 200 appels par heure. |
| Ton compte Instagram n'est pas dans la liste de Meta à la connexion | Il n'est pas encore dans ton portefeuille business : business.facebook.com/settings → Instagram accounts → Add (étape 3). |
| Meta refuse que tu publies (ou que tu passes en Live) | Il liste ce qui manque, en général la privacy policy URL, l'icône de l'app ou la catégorie, dans App settings → Basic. |
| Meta parle d'App Review | Tu peux l'ignorer. Pour un compte Instagram qui t'appartient, l'accès standard suffit. |

## Les messages n'arrivent pas

`npm run check` dit « Rien n'est encore jamais arrivé d'Instagram », ou ta Messagerie reste vide.

1. **L'app Meta est-elle publiée (Live) ?** Étape 8 (anciennes apps : étape 9). Tant qu'elle ne l'est pas, Instagram ne transmet que les messages des comptes qui ont un rôle sur ton app.
2. **Le webhook est-il réglé ?** `npm run check` le dit (« Le webhook de l'app Meta pointe bien ici ») ; sur une app récente, `npm run setup` le remet. Anciennes apps : étape 5, où les champs sont des interrupteurs séparés sous la callback URL.
3. **Les commentaires arrivent, mais les DM n'apparaissent qu'avec une minute de retard (ou pas du tout) ?** Sur une app en Unified login, c'est une limitation de Meta quand ton compte Instagram est relié à une Page Facebook et que cette Page n'a pas été partagée à la connexion. Ouvre `<ton adresse>/auth/start` et, quand Meta te le demande, choisis cette Page en plus de ton compte Instagram (les étapes 6 et 7 ajoutent l'option Page si ta configuration ne l'a pas encore). Business settings → Instagram accounts → ton compte → Connected assets te montre de quelle Page il s'agit.
4. **Connexion réussie, mais la Messagerie reste vide et aucun DM n'arrive jamais ?** Ton compte Instagram doit peut-être être Instagram tester de ton app Meta (étape 9 ; anciennes apps : étape 8) : ajoute-le dans App roles → Roles, **et** accepte l'invitation dans Instagram (Settings → Website permissions → Apps and websites → Tester invites, les mêmes menus traduits si ton Instagram est en français). Meta n'affiche aucune erreur pour celle-là.
5. **Instagram est-il connecté ?** C'est la première connexion avec Instagram qui dit à Instagram d'envoyer les messages de ce compte à ton First Chat. Dans le doute, ouvre `<ton adresse>/auth/start` et accepte de nouveau. C'est sans danger.
6. **Teste depuis un autre compte.** Un message que tu t'envoies à toi-même ne compte pas.

## Une automatisation ne se déclenche pas

- **Est-elle ACTIVE ?** Un brouillon ne fait rien tant que tu n'as pas cliqué sur Publier. OFF veut dire qu'elle a été coupée.
- **Le mot-clé est-il un mot entier dans le commentaire ?** `GUIDE` correspond à « guide stp » mais pas à « guides ». Ajoute le pluriel comme deuxième mot-clé, séparé par une virgule.
- **Est-elle sur le bon post ?** Une automatisation pour un post ignore les commentaires de tous les autres posts.
- **Cette personne l'a-t-elle déjà reçue ?** Chaque personne reçoit une automatisation une seule fois. Pour tester encore et encore, utilise le bouton **Tester** de l'éditeur : il te donne un code à 3 chiffres à envoyer en DM depuis un autre compte.
- **Le même mot-clé correspond-il à une autre automatisation ?** Celle d'un post précis passe avant celle qui vaut pour tous les posts.
- **L'Accueil affiche-t-il des problèmes d'envoi ?** Il liste la raison donnée par Instagram.

## Un DM n'a pas été envoyé

- **« The requested user cannot be found »** : ce compte a été supprimé ou t'a bloqué. Rien à corriger.
- **Envoyé trop tard** : plus de 24 heures depuis son dernier message. C'est la règle d'Instagram, et First Chat n'essaie même pas.
- **« not the thread owner »** : un autre outil de DM sur le même compte Instagram possède cette conversation. Ne fais pas tourner le même mot-clé dans deux outils.
- **Les boutons ne s'affichent pas** : les boutons et les réponses rapides n'apparaissent que dans l'app Instagram sur téléphone, pas sur ordinateur.
- **Beaucoup de messages en attente** : Instagram autorise environ 750 DM sur commentaire par heure. First Chat met le reste en file et l'envoie au fil de l'heure.
- **Les DM sur commentaire partent, mais jamais les délais de plus de 15 secondes, les relances, les nouvelles tentatives ou les envois groupés** : tu es sûrement sur l'offre gratuite de Cloudflare, qui coupe chaque tâche de fond après 10 millisecondes de calcul. Passe sur Workers Paid (5 $ par mois) : dash.cloudflare.com → Workers & Pages → Plans.
- **« The thread owner has archived or deleted this conversation, or the thread does not exist »** sur un post qui explose : Instagram limite le nombre de nouvelles conversations qu'un compte peut démarrer en une heure, et sur un post viral tu atteins cette limite (environ 300 par heure). Seules les personnes qui ne t'ont jamais écrit sont refusées. First Chat les retente tout seul quand Instagram se calme, et répond sous leur commentaire pour leur dire de t'envoyer le mot-clé en DM, ce qui leur donne la même automatisation tout de suite. Mets en pause tout envoi groupé pendant ce temps, et ne force pas les nouvelles tentatives. Le mode d'emploi complet est dans `CLAUDE.md`, section « Quand un post devient viral ».

## La console

- **Mot de passe oublié ?** Il est dans `MY-SETUP.md`, et dans `.env` à la ligne `ADMIN_PASSWORD`. Pour le changer : modifie cette ligne dans `.env`, puis lance `npm run setup`.
- **Pas de bouton « Se connecter avec Instagram » ?** Sur téléphone, il n'y a que le formulaire de mot de passe, parce que l'app Instagram prend le contrôle de son écran d'autorisation. Utilise le mot de passe, ou un ordinateur.
- **Une page « Un instant, ça recharge » qui se recharge toute seule** : quelque chose a échoué un instant. Si ça dure, voir « Tout s'est arrêté d'un coup » plus bas.
- **« Se connecter avec Instagram » te refuse** : il ne laisse entrer que le compte Instagram pour lequel ce First Chat a été installé. Mauvais nom d'utilisateur au setup ? Corrige `instagram_handle` dans `firstchat.config.json` et lance `npm run setup`.

## Tout s'est arrêté d'un coup

**« Application request limit reached » (code 4) dans les problèmes, ou une alerte téléphone qui parle de la limite de Meta** : Meta plafonne le nombre d'appels faits pour toi, et les compte dans des budgets séparés. Sur une app en Unified login, le plus petit est celui de l'app Meta elle-même : environ 200 appels par heure quand l'app n'a qu'un utilisateur (toi). First Chat garde tes messages hors de ce budget en les envoyant par ta Page Facebook, que Meta compte à part, Page par Page : un post qui explose ne bute donc plus dessus. Il faut pour ça que la Page soit partagée à la connexion (la même Page que dans « Les commentaires arrivent, mais les DM n'apparaissent qu'avec une minute de retard » plus haut). Après `npm run update`, First Chat récupère la Page tout seul en moins d'une minute ; tu n'as pas besoin de te reconnecter. Ce qui reste dans le petit budget, c'est la recherche du nom et de la photo d'une nouvelle personne, donc en cas de gros trafic certaines conversations s'affichent sans photo pendant un moment. Quand Instagram dit qu'un budget est épuisé, First Chat arrête d'utiliser ce budget pendant 5 minutes (plus longtemps à chaque fois que ça se reproduit, jusqu'à une heure, ou aussi longtemps que Meta l'indique), pour ne pas aggraver les choses. Rien n'est perdu pendant l'attente : les DM sur commentaire passent en file, les messages des automatisations attendent et reprennent là où ils s'étaient arrêtés, et les envois groupés se mettent en pause tout seuls. Tu reçois l'alerte au plus une fois par heure. Ne redémarre pas et ne redéploie pas pour « réparer » : ça se débloque tout seul. Tant que Meta indique qu'un budget est utilisé à plus de 75 %, First Chat saute aussi ce qui peut attendre sur ce budget (photos de profil, vérification des messages manqués, envois groupés) pour garder le reste pour les réponses.

Sur l'offre gratuite de Cloudflare, la base de données ne peut lire et écrire qu'une certaine quantité par jour. Une messagerie active l'épuise, et alors la console, tes automatisations et les messages entrants se mettent tous en pause jusqu'à minuit UTC. Rien n'est perdu : les commentaires et messages manqués sont rattrapés ensuite. La solution, c'est Workers Paid (5 $ par mois), dont First Chat a de toute façon besoin pour un vrai usage : dash.cloudflare.com → Workers & Pages → Plans.

## Mettre à jour

| Ce que tu vois | Ce qu'il faut faire |
| --- | --- |
| « Not possible to fast-forward » ou « Your local changes would be overwritten » | Tu as modifié le code de First Chat, et la mise à jour modifie les mêmes fichiers. Rien n'a été changé et ton First Chat en ligne tourne toujours. Commite tes modifications (`git add -A && git commit -m "Mes modifications"`), lance `git pull --no-rebase`, puis relance `npm run update`. Détails dans README.md. |
| « Already up to date », alors que tu sais qu'il existe une version plus récente | Ton dossier est une copie d'un fork GitHub. Clique sur **Sync fork** sur la page GitHub de ton fork, puis lance `npm run update`. |
| « CONFLICT » après `git pull --no-rebase` | Toi et la mise à jour avez modifié les mêmes lignes. Git marque chaque endroit dans le fichier entre `<<<<<<<` et `>>>>>>>`. Garde ce que tu veux, supprime les marqueurs, puis `git add -A && git commit`. Ou demande à ton agent IA de terminer la fusion en gardant tes modifications. |

## Le regarder tourner en direct

```bash
npx wrangler tail
```

Montre ce que fait ton First Chat en ce moment, en direct. Envoie-toi un DM de test et regarde-le arriver. Appuie sur Ctrl+C pour arrêter.

## Recommencer, ou supprimer First Chat

Pour refaire tes réponses : supprime `firstchat.config.json` et lance `npm run setup`.

Pour retirer complètement First Chat de Cloudflare (ça supprime tes conversations et tes automatisations pour de bon), lance ces commandes dans l'ordre. Remplace `firstchat` si tu as choisi un autre nom :

```bash
npx wrangler queues consumer remove firstchat-send firstchat
```

```bash
npx wrangler delete --name firstchat
```

```bash
npx wrangler queues delete firstchat-send
```

```bash
npx wrangler d1 delete firstchat
```

Supprime ensuite ton app sur developers.facebook.com, et retire-la dans Instagram, dans Settings → Website permissions → Apps and websites.

## Demander de l'aide

Ouvre une issue sur GitHub (https://github.com/SeysGreg/first-chat) avec ce qu'affiche `npm run check` et ce que tu attendais. **Ne publie jamais ton `.env` ni ton `MY-SETUP.md`** : ils contiennent tes mots de passe.
