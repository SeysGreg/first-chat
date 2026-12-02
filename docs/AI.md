# Réponses IA (bêta)

First Chat peut répondre à tes DM à ta place avec Claude, avec ta propre voix, à partir d'un script et de faits que tu écris. C'est optionnel et encore en cours de construction. Tout le reste de First Chat marche sans, et l'IA reste coupée tant que tu n'as pas terminé les étapes ci-dessous.

**Pour quoi c'est fait :** vendre une seule chose en DM, par exemple une communauté payante ou une formation. L'IA apprend à connaître la personne, pose quelques questions et envoie ton lien quand le profil correspond. Elle ne prend pas de rendez-vous et ne propose jamais de réduction.

**Ce que ça coûte :** Anthropic te facture ce que l'IA écrit, en gros quelques centimes par conversation. La page IA de ta console affiche le total au fil de l'eau.

## L'activer

### 1. Récupère une clé API Anthropic

Crée un compte sur console.anthropic.com, ajoute un moyen de paiement, et crée une clé dans **API keys**. Ouvre `.env` dans ce dossier et colle-la après `ANTHROPIC_API_KEY=`. Ne la colle nulle part ailleurs.

### 2. Écris le script

Deux fichiers contiennent tout ce que l'IA sait. Les deux commencent comme des modèles avec des trous qui ressemblent à `<<FILL: ce qui va ici>>`.

- **`src/prompt.ts`** : qui tu es, ce que tu vends, qui l'achète, et comment tu parles.
- **`src/knowledge.ts`** : les faits que les gens demandent avant d'acheter. Le prix, ce qu'il y a dedans, ce qu'il leur faut, et les « non » honnêtes.

Remplis chaque trou. L'IA ne peut pas être activée tant qu'il en reste un.

**La méthode facile :** ouvre Claude Code dans ce dossier et dis **« aide-moi à écrire le script de l'IA »**. Il te pose des questions sur ton offre, une à la fois, et remplit les deux fichiers.

**Ce qui compte le plus, c'est ta voix.** Ne décris pas ta façon de parler. Colle 10 à 20 messages que tu as vraiment écrits à des gens en DM, et laisse le script se construire à partir d'eux : ta longueur de message, tes minuscules, tes habitudes d'emoji, tes mots à toi.

### 3. Mets-le en ligne

```bash
npm run setup
```

Il enregistre ta clé et met le nouveau script en ligne. `npm run check` affiche alors « Les réponses IA (bêta) sont prêtes : tu peux les activer dans la console ».

### 4. Essaie d'abord sur une seule conversation

Laisse l'interrupteur principal coupé. Depuis un autre compte Instagram, écris-toi un DM. Ouvre cette conversation dans la Messagerie et active l'IA juste pour cette conversation (l'interrupteur de la conversation). Envoie un autre message depuis l'autre compte et regarde la réponse.

Lis une dizaine de réponses avant de lui faire confiance. Tout ce qui ne sonne pas comme toi : corrige `src/prompt.ts`. Tout fait qu'elle a raté ou qu'elle ne connaissait pas : ajoute-le dans `src/knowledge.ts`. Puis relance `npm run setup`.

### 5. Active-la pour tout le monde

Ouvre **IA** dans la console et active les **réponses IA**. À partir de là, elle répond à chaque DM en quelques secondes, dans la fenêtre de 24 h d'Instagram.

## Bon à savoir

- **Répondre à la main met l'IA en pause** dans cette conversation, pour que vous ne parliez jamais en même temps. Elle reprend au bout de quelques heures (tu choisis combien sur la page IA).
- **Proches**, sur la page IA : les personnes auxquelles l'IA ne doit jamais répondre.
- **Quand elle ne sait pas, elle te passe la main** et dit qu'elle vérifie. Ces conversations apparaissent dans les reprises à la main, sur la page IA. Quand tu réponds à l'une d'elles à la main, elle retient la réponse pour la prochaine fois.
- **Elle lit les messages vocaux et les photos** qu'on t'envoie, pas seulement le texte.
- **Dire aux gens que c'est une IA :** certains endroits l'exigent (la loi californienne sur les bots couvre les bots de vente). Mets `DISCLOSE` à `true` dans `src/autonomy.ts` et la première réponse IA de chaque conversation le dit.
- **La couper :** le même interrupteur. Les automatisations continuent de tourner et tu réponds depuis la Messagerie.

## Si tu vends une communauté Skool

Deux extras s'activent quand tu ajoutes `SKOOL_AUTH_TOKEN` dans `.env` (ton cookie Skool `auth_token` : skool.com → les outils de développement de ton navigateur → Application → Cookies) et que tu lances `npm run setup` :

- **On ne vend jamais aux membres.** L'IA sait qui a déjà rejoint et qui est parti.
- **Les inscriptions sont confirmées.** Quand quelqu'un venu de tes DM rejoint, la console le marque.

Active aussi le **suivi des clics** dans les Réglages, pour que les clics sur ton lien soient comptés personne par personne.
