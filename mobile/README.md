# Jeux Bibliques — application mobile (Expo)

Application iOS / Android construite avec Expo (React Native + expo-router).
Elle utilise la même API que le site : `https://app.jeuxbibliques.org/api`
(modifiable avec la variable `EXPO_PUBLIC_API_URL`).

## Lancer en développement

```bash
cd mobile
npm install
npx expo start
```

Scanner le QR code avec l'app **Expo Go** (iPhone / Android).

## Expérience mobile

- Intro animée au démarrage (2,3 secondes), qui reste affichée jusqu’à ce que le joueur touche « Passer » ; éventail interactif des dix jeux (glissement horizontal ou flèches), respect de la réduction des animations.
- Connexion / inscription / récupération du mot de passe, avec la bannière publicitaire. Les écrans de jeu et le profil sont réservés aux utilisateurs connectés.
- Catalogue illustré avec les dix visuels officiels du site, embarqués en PNG (720 × 960) dans l'application pour éviter les crashs de décodage CoreSVG sur iPadOS 16. Les SVG originaux restent disponibles comme sources.
- Thèmes clair et sombre, suivant initialement le système et modifiables depuis la connexion, les jeux ou le profil. Le choix est mémorisé.
- Dix jeux, collection de cartes, profil, notifications et administration, connectés à la même API que le site.

Le fond de l'écran de lancement natif a changé : une nouvelle build Android/iOS est nécessaire pour voir cette partie. L'intro React Native est visible également via Expo Go lorsque le SDK est compatible.

## Publier

```bash
npm install -g eas-cli
eas login
eas build:configure          # une seule fois
eas build --platform android --profile preview     # APK de test
eas build --platform all --profile production      # versions pour les stores
eas submit --platform all
```

Identifiants de l'app : `org.jeuxbibliques.app` (iOS bundle id et Android package),
modifiables dans `app.json` avant le premier build.
Un compte développeur Apple (99 $/an) et Google Play (25 $ une fois) est nécessaire pour publier.

## Notifications push

Quand un admin crée une notification (Admin → Notifications, case
« Envoyer aussi en notification push » cochée), le serveur l'envoie à tous
les téléphones via le service Expo. Toucher la notification ouvre l'écran
Notifications de l'app.

Mise en place (une seule fois) :

1. `eas init` dans `mobile/` (ajoute le `projectId` nécessaire aux jetons push).
2. **Android** : créer un projet Firebase, y ajouter l'app `org.jeuxbibliques.app`,
   télécharger `google-services.json` dans `mobile/`, ajouter
   `"googleServicesFile": "./google-services.json"` dans `android` de `app.json`,
   puis `eas credentials` → Android → Google Service Account Key (FCM V1).
3. **iOS** : rien à faire à la main, `eas build -p ios` crée la clé APNs
   automatiquement (compte Apple Developer requis).

Les push ne fonctionnent pas dans Expo Go sur Android : tester avec une
build (`eas build -p android --profile preview`). Sur iPhone, Expo Go suffit
une fois `eas init` fait.
