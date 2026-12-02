# Comment marche First Chat, en clair

Tu n'as besoin de rien de tout ça pour utiliser First Chat. C'est là pour quand tu es curieux, ou quand quelque chose casse et que tu veux savoir quelle pièce regarder.

## Les cinq pièces

| Pièce | Ce que c'est | Où ça vit |
| --- | --- | --- |
| **Instagram** | Là où tes abonnés commentent et t'écrivent | Instagram |
| **Ton app Meta** | Ton autorisation. Instagram ne laisse lire et envoyer des DM pour un compte qu'à une app enregistrée, donc le setup te fait en enregistrer une. Elle est gratuite et toi seul l'utilises. | developers.facebook.com |
| **Ton First Chat** | Un petit programme toujours allumé. Il reçoit ce qui se passe sur ton Instagram et envoie tes réponses. | Ton compte Cloudflare |
| **Ta base de données** | Chaque conversation, contact, automatisation et chiffre | Ton compte Cloudflare |
| **La console** | Le site où tu crées tes automatisations, lis ta messagerie et regardes tes chiffres. Elle fait partie de ton First Chat, à ta propre adresse. | Ton navigateur |

Une fois le setup terminé, rien ne tourne sur ton ordinateur. Tu peux fermer ton portable : tes automatisations continuent de répondre.

## Ce qui se passe quand quelqu'un commente

Disons que ton automatisation est « quand quelqu'un commente `GUIDE` sous ce reel, envoie-lui le guide en DM ».

1. **La personne commente « guide ».** Instagram voit que ton app Meta écoute et envoie une courte notification à ton First Chat en moins d'une seconde. (Cette notification s'appelle un *webhook*.)
2. **First Chat vérifie que c'est bien Instagram.** Chaque notification est signée avec le secret de ton app. Tout ce qui n'est pas signé part à la poubelle.
3. **First Chat cherche une automatisation qui correspond.** Le mot-clé doit apparaître comme un mot entier. Les majuscules ne comptent pas : `guide`, `Guide` et `GUIDE!!` correspondent tous ; `guides`, non.
4. **Il envoie ton DM** par l'API officielle d'Instagram, plus ta réponse publique sous le commentaire si tu en as écrit une.
5. **La personne touche ton bouton.** Instagram prévient First Chat, et le message suivant de ton scénario part.
6. **Tout est enregistré.** La conversation apparaît dans ta Messagerie et les chiffres de l'Accueil et de l'automatisation montent.

Chaque personne reçoit une automatisation une seule fois. Si elle recommente le même mot-clé, rien n'est envoyé deux fois.

**Quand un post devient viral.** Instagram ne laisse un compte démarrer qu'un certain nombre de nouvelles conversations par heure (environ 300). Au-delà, il refuse le DM à toute personne qui ne t'a jamais écrit. First Chat ne lâche pas ces personnes : il répond sous leur commentaire pour leur dire de t'envoyer le mot-clé en DM (une conversation qu'*elles* démarrent n'est pas limitée), lance l'automatisation dès qu'elles le font, et retente discrètement le reste quand Instagram se calme. Les personnes qui ont bien reçu le DM ont ta réponse publique habituelle.

## Ce qui se passe quand quelqu'un t'écrit en DM

La même chose, sans le commentaire. Le message arrive tout de suite dans ta Messagerie. Si tu as une automatisation pour un mot-clé en DM, une réponse à ta story ou un tout premier message, elle se lance. Sinon, le message attend que tu répondes depuis la Messagerie ou depuis l'app Instagram.

## La règle des 24 heures

La règle la plus importante d'Instagram pour n'importe quel outil de DM : **un message automatique ne peut être envoyé que dans les 24 heures qui suivent le dernier message, commentaire ou clic sur un bouton de la personne.** Après, la porte se ferme jusqu'à ce qu'elle réécrive. First Chat n'envoie jamais en dehors de cette fenêtre, et chaque conversation de la Messagerie affiche le temps qu'il reste.

Toi, à la main, tu peux toujours répondre depuis l'app Instagram. La règle ne vaut que pour l'automatique.

## Tes mots de passe et tes clés

Le setup les crée sur ton ordinateur et les met à deux endroits :

- **`.env`** dans ce dossier : ta copie à toi.
- **Les secrets de ton Worker** chez Cloudflare : stockés chiffrés. Ton First Chat peut s'en servir, mais personne ne peut les relire, même pas toi.

`MY-SETUP.md` contient aussi le mot de passe de ta console, pour que tu le retrouves. Git ignore tous ces fichiers : ils ne sont jamais envoyés en ligne si tu partages ton code.

## Comment marchent les mises à jour

`npm run update` télécharge la dernière version de First Chat, applique les modifications de base de données qu'elle apporte (chacune n'est appliquée qu'une fois, puis cochée), et met la nouvelle version en ligne. Tes réglages vivent dans `firstchat.config.json` et `.env`, que les mises à jour ne touchent jamais.

## Ce que ça coûte

- **L'offre Workers Paid de Cloudflare, 5 $ par mois.** First Chat en a besoin pour un vrai usage. Installer et essayer First Chat sur l'offre gratuite ne coûte rien, mais l'offre gratuite coupe chaque exécution après 10 millisecondes de calcul, et la tâche de First Chat qui tourne chaque minute (délais de plus de 15 secondes, relances, nouvelles tentatives, envois groupés, alertes téléphone, rattrapage des messages manqués) a besoin de plus dès que tu t'en sers vraiment. L'offre gratuite plafonne aussi la base à 5 millions de lignes lues et 100 000 écrites par jour, ce qu'une vraie messagerie dépasse. Workers Paid ne facture pas au contact : il inclut 10 millions de requêtes et 25 milliards de lignes de base lues par mois, et au-delà il facture à l'usage, pas au nombre de contacts. Pour passer dessus : dash.cloudflare.com → Workers & Pages → Plans.
- **Les réponses IA**, si tu les actives, sont facturées par Anthropic selon ce qu'elles écrivent : en gros quelques centimes par conversation.
- **Instagram et Meta** ne facturent rien.

## Glossaire

- **API** : la porte officielle qu'un programme utilise pour parler à un service. First Chat n'utilise que celle d'Instagram, l'officielle.
- **Automatisation** : un « quand ça arrive, envoie ça » que tu as créé dans la console. On dit aussi un scénario (flow).
- **Cloudflare** : l'entreprise dont les ordinateurs font tourner ton First Chat.
- **Console** : le site de First Chat, à ta propre adresse qui se termine par `/admin`.
- **D1** : le nom que Cloudflare donne à la base de données.
- **Déployer** : mettre une version de First Chat en ligne. Le setup et la mise à jour le font pour toi.
- **Mot-clé** : le mot qui lance une automatisation.
- **App Meta** : ton enregistrement chez Meta, qui permet à First Chat d'agir pour ton compte Instagram.
- **Node.js** : le programme gratuit qui fait tourner le setup de First Chat sur ton ordinateur.
- **Réponse privée** (private reply) : le nom qu'Instagram donne au DM qu'un outil peut envoyer à quelqu'un qui vient de commenter. Une par commentaire.
- **File d'envoi** (queue) : une file d'attente pour les messages qui partent, pour qu'ils sortent dans l'ordre et sous la limite horaire d'Instagram.
- **Secret** : un mot de passe ou une clé stocké chiffré dans ton Worker.
- **Terminal** : l'app où tu tapes des commandes (Terminal sur Mac, PowerShell sur Windows).
- **Token** : le laissez-passer d'Instagram, valable 60 jours, qui permet à First Chat d'agir pour ton compte. First Chat le renouvelle tout seul.
- **Déclencheur** : ce qui lance une automatisation : un commentaire, une réponse à ta story, un mot-clé en DM.
- **Webhook** : la notification qu'Instagram envoie à ton First Chat dès qu'il se passe quelque chose.
- **Worker** : le nom que Cloudflare donne à un petit programme toujours allumé. Ton First Chat en est un.
- **wrangler** : l'outil en ligne de commande de Cloudflare. Le setup le pilote pour toi.
