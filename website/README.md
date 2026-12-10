# Jeux Bibliques — site vitrine Astro

Site statique indépendant de l'application React et de son API. Les deux projets
cohabitent sur la branche `website-astro`. Aucun secret ni compte utilisateur
n'est stocké dans ce site.

## Développement

Depuis la racine du dépôt :

```sh
cd website
npm ci
npm run dev
npm run build
npm run preview
```

Le catalogue utilise `api/data/games.json` : conserver le dépôt entier lors du build.
Les dix illustrations SVG originales se trouvent dans `website/public/games/`.

## Déploiement distinct (après validation)

- Branche : `website-astro`
- Répertoire du projet : `website`
- Commande d'installation : `npm ci`
- Commande de build : `npm run build`
- Répertoire de sortie : `dist` (relatif à website)
- Domaine prévu : `jeuxbibliques.org`
- Application existante : `https://app.jeuxbibliques.org`

Ne pas remplacer le déploiement actuel de l'application. Aucun changement DNS
ni déploiement n'est effectué par cette branche.

## Passage vers l'application

Les liens Jouer utilisent `/jeux/<slug>?source=website&auth=signin`.
Connexion et inscription dans le site pointent vers `/?source=website&auth=signin`
ou `signup`. L'application reste l'unique propriétaire de la session.

Le second commit d'intégration ajoute la prise en charge de ces paramètres dans
le frontend React : vérification de la session, ouverture de la modale actuelle
si nécessaire, accès à la route choisie après réussite. Les liens ordinaires
sans `source=website` conservent le comportement actuel (essai gratuit).

**Avant publication du site**, valider et déployer séparément le petit correctif
React dans l'application existante. Le déploiement Astro seul ne peut pas imposer
la connexion sur un autre domaine. Aucun jeton ni mot de passe n'est transféré.

## Vérifications

- Les dix jeux sont visibles, y compris sans JavaScript.
- Carrousel : flèches, points, clavier, balayage, pause, mouvement réduit.
- Les cartes latérales se centrent au clic ; le jeu central et les cartes du
  catalogue ouvrent l'application.
- Vérifier les scénarios invité, compte existant, inscription et annulation sur
  un environnement de test de l'application avant déploiement.

## Télécharger l'application mobile

Les badges App Store et Google Play sont visibles sur la page d'accueil et dans le pied de page.
Ils affichent « Bientôt sur » et ne redirigent pas tant qu'une fiche officielle
n'est pas configurée. Une fois l'application publiée, renseigner dans Hostinger
les variables de compilation `PUBLIC_APP_STORE_URL` et `PUBLIC_GOOGLE_PLAY_URL`
avec les URL HTTPS des fiches officielles (`apps.apple.com` et `play.google.com`),
puis relancer le déploiement. Chaque badge devient alors un lien de téléchargement.
Ces paramètres publics ne contiennent aucun secret.

## Partenaires

La page /partenaires/ lit les annonces actives depuis https://app.jeuxbibliques.org/api/banners et réutilise leur titre, image, lien et durée. Autoriser https://jeuxbibliques.org dans CORS_ALLOWED_ORIGINS de l’API si une liste restrictive est configurée. Les propositions de partenariat utilisent le contact support existant ; les principes de collaboration sont à valider avec le responsable du site.
