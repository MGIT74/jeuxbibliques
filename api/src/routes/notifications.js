const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { requireAuth, requireAdmin, JWT_SECRET } = require('../middleware/auth');
const { sendPushToAll, isValidToken } = require('../lib/push');

const router = express.Router();

// Le pool MySQL utilise dateStrings:true (renvoie des chaines brutes type
// "2026-08-02 18:37:00" sans indication de fuseau horaire). Le serveur MySQL
// n'etant pas configure en UTC, on force explicitement UTC_TIMESTAMP() a
// l'ecriture, et on rajoute le "Z" a la lecture pour que new Date(...) cote
// navigateur interprete toujours la valeur comme un instant UTC — sinon
// chaque navigateur la lit dans son propre fuseau, causant un decalage.
function toIsoUtc(mysqlDateString) {
  if (!mysqlDateString) return mysqlDateString;
  return mysqlDateString.replace(' ', 'T') + 'Z';
}

function withIsoDates(row) {
  if (!row) return row;
  return { ...row, created_at: toIsoUtc(row.created_at) };
}

// GET /notifications — les 20 dernieres notifications actives (utilisateur connecte).
// Le "deja lu" est gere cote client (horodatage en localStorage) : pas besoin
// d'une table de suivi par utilisateur pour un simple systeme d'annonces.
router.get('/notifications', requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, title, message, type, created_at FROM notifications
     WHERE is_active = 1
     ORDER BY created_at DESC
     LIMIT 20`
  );
  res.json(rows.map(withIsoDates));
});

// POST /push-tokens — l'application mobile enregistre le jeton push du telephone.
// Connexion facultative : si un token JWT valide est present, le jeton est
// rattache au compte (sinon il reste anonyme, ex. visiteur non inscrit).
const pushTokenLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, standardHeaders: true, legacyHeaders: false });

router.post('/push-tokens', pushTokenLimiter, async (req, res) => {
  const { token, platform } = req.body || {};
  if (!isValidToken(token)) return res.status(422).json({ message: 'Jeton push invalide.' });

  let userId = null;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), JWT_SECRET);
      const [u] = await pool.query('SELECT id FROM users WHERE id = ?', [payload.sub]);
      if (u.length) userId = u[0].id;
    } catch { /* jeton expire ou invalide : enregistrement anonyme */ }
  }

  const safePlatform = ['ios', 'android'].includes(platform) ? platform : null;
  await pool.query(
    `INSERT INTO push_tokens (id, token, user_id, platform) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), platform = VALUES(platform), updated_at = CURRENT_TIMESTAMP`,
    [uuidv4(), token, userId, safePlatform]
  );
  res.json({ ok: true });
});

// --- Admin ---

router.get('/admin/notifications', requireAuth, requireAdmin, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC');
  res.json(rows.map(withIsoDates));
});

router.post('/admin/notifications', requireAuth, requireAdmin, async (req, res) => {
  const { title, message, type, is_active, send_push } = req.body;

  if (!title || !message) {
    return res.status(422).json({ message: 'title et message sont requis.' });
  }

  const id = uuidv4();
  await pool.query(
    `INSERT INTO notifications (id, title, message, type, is_active, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP())`,
    [id, title, message, type || 'info', is_active === undefined ? true : !!is_active, req.user.id]
  );

  const [rows] = await pool.query('SELECT * FROM notifications WHERE id = ?', [id]);
  const active = is_active === undefined ? true : !!is_active;
  // Envoi push en arriere-plan (ne retarde pas la reponse a l'admin)
  if (active && send_push !== false) {
    sendPushToAll({ title, body: message, data: { screen: 'notifications', id } })
      .then((n) => console.log(`Notification push envoyee a ${n} telephone(s).`));
  }
  res.status(201).json(withIsoDates(rows[0]));
});

router.put('/admin/notifications/:id', requireAuth, requireAdmin, async (req, res) => {
  const { title, message, type, is_active } = req.body;

  await pool.query(
    'UPDATE notifications SET title = ?, message = ?, type = ?, is_active = ? WHERE id = ?',
    [title, message, type || 'info', !!is_active, req.params.id]
  );

  const [rows] = await pool.query('SELECT * FROM notifications WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Notification introuvable.' });
  res.json(withIsoDates(rows[0]));
});

router.post('/admin/notifications/:id/toggle', requireAuth, requireAdmin, async (req, res) => {
  await pool.query('UPDATE notifications SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
  const [rows] = await pool.query('SELECT * FROM notifications WHERE id = ?', [req.params.id]);
  if (rows.length === 0) return res.status(404).json({ message: 'Notification introuvable.' });
  res.json(withIsoDates(rows[0]));
});

router.delete('/admin/notifications/:id', requireAuth, requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM notifications WHERE id = ?', [req.params.id]);
  res.json({ message: 'Notification supprimée.' });
});

module.exports = router;
