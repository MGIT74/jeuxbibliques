require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');

// Express 4 ne rattrape pas les erreurs des routes async : si la base
// refuse une requete (image trop lourde, colonne trop petite...), la
// promesse est rejetee, aucune reponse n'est envoyee et le navigateur
// "mouline" indefiniment. On transmet donc l'erreur au gestionnaire
// d'erreurs, qui repond proprement.
const Layer = require('express/lib/router/layer');
Layer.prototype.handle_request = function handleRequest(req, res, next) {
  const fn = this.handle;
  if (fn.length > 3) return next();
  try {
    const result = fn(req, res, next);
    if (result && typeof result.catch === 'function') result.catch(next);
  } catch (err) {
    next(err);
  }
};

// Filet de sécurité : en Express 4, une exception dans une route async
// (ex. la base de données qui coupe un instant) ne serait pas rattrapée et
// ferait planter tout le processus Node. On log au lieu de crasher.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

const authRoutes = require('./routes/auth');
const contentRoutes = require('./routes/content');
const scoreRoutes = require('./routes/scores');
const bannerRoutes = require('./routes/banners');
const donationSettingsRoutes = require('./routes/donationSettings');
const smtpSettingsRoutes = require('./routes/smtpSettings');
const notificationsRoutes = require('./routes/notifications');
const cardsRoutes = require('./routes/cards');
const bugReportsRoutes = require('./routes/bugReports');
const adminRoutes = require('./routes/admin');
const { migrate } = require('./db/migrate');
const { seed } = require('./db/seed');
const { ASSETS_DIR, ASSETS_PATH } = require('./db/importFaithCards');

const app = express();
const rateLimit = require('express-rate-limit');
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  next();
});

// Le site est servi derriere un proxy inverse (Nginx) : sans ce reglage,
// express-rate-limit ne peut pas determiner l'IP reelle du visiteur a
// partir de l'en-tete X-Forwarded-For et remonte une erreur de validation
// a chaque requete.
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || 'https://app.jeuxbibliques.org,https://jeuxbibliques.org,https://www.jeuxbibliques.org').split(',').map((o) => o.trim());
// Le site vitrine peut consulter les bannières publiques et signaler un clic,
// même si les autres routes restent soumises à la liste CORS configurée.
const websiteOrigins = ['https://jeuxbibliques.org', 'https://www.jeuxbibliques.org'];
app.use(cors((req, callback) => {
  const publicBanner = (req.method === 'GET' && req.path === '/api/banners') ||
    (req.method === 'POST' && /^\/api\/banners\/[^/]+\/click$/.test(req.path));
  callback(null, { origin: allowedOrigins.includes('*') ? true :
    publicBanner ? [...allowedOrigins, ...websiteOrigins] : allowedOrigins });
}));

app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));
app.use(express.json({ limit: '10mb' }));

// Fichiers uploadés (bannières) servis statiquement
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
// Public versioned artwork for the collectible heroes (web and native app).
app.use(ASSETS_PATH, express.static(ASSETS_DIR, { maxAge: '1d', index: false, fallthrough: false }));

app.get('/api/status', (req, res) => {
  res.json({ name: 'Jeux Bibliques API', status: 'ok' });
});

app.use('/api', authRoutes);
app.use('/api', contentRoutes);
app.use('/api', scoreRoutes);
app.use('/api', bannerRoutes);
app.use('/api', donationSettingsRoutes);
app.use('/api', smtpSettingsRoutes);
app.use('/api', notificationsRoutes);
app.use('/api', cardsRoutes);
app.use('/api', bugReportsRoutes);
app.use('/api', adminRoutes);

// --- Frontend React (build Vite) servi depuis le même site, comme l'app "salon" ---
// api/src/server.js -> ../../dist = dist/ à la racine du repo
const frontendDist = path.join(__dirname, '..', '..', 'dist');
app.use(express.static(frontendDist, {
  // Les fichiers JS/CSS de Vite ont un hash dans leur nom (ex: index-abc123.js) :
  // on peut les mettre en cache longtemps sans risque, un nouveau build change le nom.
  // index.html en revanche ne doit JAMAIS être mis en cache par le navigateur,
  // sinon un déploiement peut sembler ne "rien changer" pour un visiteur récurrent.
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
      // Seuls les fichiers dans dist/assets/ ont un nom hashe par Vite
      // (ex: index-abc123.js) : eux seuls peuvent etre mis en cache
      // longtemps sans risque, un nouveau build change automatiquement leur nom.
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      // Tout le reste (favicon.png, logo.png, icon-*.png, manifest, og-image...)
      // garde le MEME nom d'un deploiement a l'autre : un cache long ici
      // empecherait le navigateur de jamais voir la nouvelle version.
      res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    }
  },
}));

// Fallback SPA : toute route qui n'est ni /api/* ni /uploads/* renvoie index.html
app.get(/^(?!\/api|\/uploads).*/, (req, res, next) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
    if (err) next(err);
  });
});

// Gestion d'erreurs générique
app.use((err, req, res, next) => {
  console.error(err);
  // On ne renvoie jamais le detail technique (message SQL, chemins, etc.)
  // au client pour une erreur inattendue — seulement logue cote serveur.
  res.status(err.status || 500).json({ message: 'Erreur serveur.' });
});

const port = process.env.PORT || 3000;

// Migration automatique et idempotente au demarrage : cree/complete le
// schema (nouvelles tables, nouvelles colonnes) sans intervention manuelle
// a chaque deploiement. Sans danger a re-executer (CREATE TABLE IF NOT
// EXISTS + verification d'existence des colonnes).
migrate()
  .then(() => seed())
  .then(() => {
    app.listen(port, () => {
      console.log(`Jeux Bibliques API listening on port ${port}`);
    });
  })
  .catch((err) => {
    console.error('Echec de la migration/synchronisation au demarrage:', err);
    // Fail closed rather than serving with missing security migrations.
    process.exit(1);
  });
