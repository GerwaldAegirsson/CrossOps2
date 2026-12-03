# OPS Carnet

Carnet d'entraînement hybride pour téléphone : push, pull, legs, Z2, tempo, hard engine, BJJ en bonus. Encodage au pouce, grades, quêtes et médailles. Marche hors ligne une fois installé.

## Mettre en ligne sur GitHub Pages

1. Crée un dépôt, par exemple `ops`.
2. Envoie tout le contenu de ce dossier à la racine du dépôt : `index.html`, `app.js`, `sw.js`, `manifest.webmanifest`, les dossiers `icons` et `fonts`.
3. Dans le dépôt : Settings, puis Pages. Source : la branche `main`, dossier racine. Enregistre.
4. L'adresse sera de la forme `https://<ton-compte>.github.io/ops/`.

## Installer sur le téléphone

Ouvre l'adresse dans Chrome, menu en haut à droite, puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».

## Données

Tout reste dans le téléphone, dans le stockage du navigateur. Rien n'est envoyé nulle part.

1. Dossier, « Exporter pour Claude » : un fichier JSON à envoyer dans la conversation pour la revue de semaine. C'est aussi ta copie de secours.
2. Réglages, « Importer un fichier » : restaure un export, ou reprend un export du Carnet hybride. Les entrées déjà présentes ne sont pas dupliquées.
3. Si tu effaces les données de Chrome pour ce site, tes séances partent avec. Exporte de temps en temps.

## Mise à jour

Remplace `app.js` ou `index.html` dans le dépôt. L'app prend la nouvelle version au lancement suivant, quand le téléphone a du réseau. Si tu changes les polices ou les icônes, change aussi `VERSION` dans `sw.js`.

## Polices

Saira Stencil One et Saira Condensed, sous licence SIL Open Font License (fichiers de licence dans `fonts`).
