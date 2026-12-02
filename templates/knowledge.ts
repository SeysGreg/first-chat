// Ce que l'IA (optionnelle) sait de ce que tu vends, pour répondre en une ou deux lignes aux questions du genre « est-ce
// que ça marche pour X ? ». Rempli à la main, pas lu en direct sur internet : une réponse a environ 30 secondes pour partir.
// Remplis-le quand tu mets l'IA en place (docs/AI.md), et ajoute une ligne chaque fois que l'IA te passe la main sur une
// question qu'elle aurait dû savoir, pour qu'elle ne te la redemande jamais.

export const KNOWLEDGE = `# Ce qu'il faut savoir sur le produit (réponds avec ça, n'invente jamais)

## <<FILL: le nom de la communauté>> (la communauté)
<<FILL: prix et facturation, ce qu'il y a dedans en un paragraphe, pour qui c'est, comment on démarre une fois inscrit>>

## <<FILL: ton produit phare ou le truc à l'intérieur sur lequel on te pose le plus de questions, ou supprime cette section>>
<<FILL: ce que c'est, ce qu'il faut pour s'en servir (ordinateur, applis, coûts), si c'est difficile à mettre en place, les « non » honnêtes aux questions qu'on te pose>>

## <<FILL: chaque ressource gratuite envoyée par tes automatisations (tes lead magnets), une section chacune, ou supprime cette section>>
<<FILL: ce que c'est, et les 2 ou 3 questions qu'on te pose dessus, avec leurs réponses>>

## Rejoindre depuis un autre pays (le lien ne s'ouvre pas, carte refusée)
Réponds toi-même à ça, ne passe pas la main la première fois.
- Le lien ne s'ouvre pas, la page reste blanche ou affiche "under maintenance" : ça arrive souvent depuis certains pays (en Afrique notamment). Ça vient de Skool, pas de la personne : la sécurité de Skool classe des plages entières d'adresses internet comme risquées (trafic de bots), donc le site refuse de se charger. La solution : un VPN réglé sur un serveur européen ou américain (les Pays-Bas marchent bien), puis ouvrir le lien. Garder le VPN allumé jusqu'à être dedans. Passer en 4G ou chez un autre opérateur marche parfois aussi.
- Carte refusée : le paiement est en dollars US, donc c'est un paiement international en ligne. Beaucoup de cartes en monnaie locale bloquent ou plafonnent les paiements à l'étranger. Il faut demander à sa banque d'activer les paiements internationaux en ligne, ou payer avec une carte en dollars (une carte virtuelle en USD marche).
- Toujours bloqué après ça : handoff.
`;
