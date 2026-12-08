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

## Contenu de cette première version

- Connexion / inscription (token stocké de façon sécurisée)
- Accueil : bannières publicitaires (avec comptage des clics) + liste des jeux
- Collection de cartes
- Profil (points, cœurs, déconnexion)
- 3 jeux : Quiz Biblique, Vrai ou Faux, Qui a dit ça ? (scores envoyés au serveur, cartes débloquées)
- Les 7 autres jeux affichent « Bientôt disponible » et sont à porter ensuite.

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
