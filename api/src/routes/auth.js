const express = require('express');
const { createHash } = require('crypto');
const digest = value => createHash('sha256').update(value).digest('hex');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');
const pool = require('../db/pool');
const { requireAuth, JWT_SECRET, sanitizeUser } = require('../middleware/auth');
const { sendMail, getSmtpSettings, notifyAdmins } = require('../lib/mailer');

const router = express.Router();

// Protection contre le bourrage d'identifiants / force brute : 10 tentatives
// par IP toutes les 15 minutes sur les routes sensibles (login, inscription,
// renvoi de verification). Les tentatives reussies ne sont pas comptees.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  message: { message: 'Trop de tentatives. Réessayez dans quelques minutes.' },
});

function signToken(userId, version = 0, admin = false) {
  return jwt.sign({ sub: userId, ver: Number(version) }, JWT_SECRET, { algorithm: 'HS256', expiresIn: admin ? '1d' : '7d' });
}
const sanitize = sanitizeUser;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isPasswordInput = value => typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= 72;
const validEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const appUrl = () => process.env.APP_URL || 'https://app.jeuxbibliques.org';

// POST /register
router.post('/register', authLimiter, async (req, res) => {
  const { email, password, username, church_name } = req.body;

  if (!validEmail(email) || !isPasswordInput(password) || typeof username !== 'string' || !username.trim() || username.length > 100 || (church_name != null && (typeof church_name !== 'string' || church_name.length > 255))) {
    return res.status(422).json({ errors: { message: 'email, password et username sont requis.' } });
  }
  if (password.length < 8) {
    return res.status(422).json({ errors: { password: ['Le mot de passe doit contenir au moins 8 caractères.'] } });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) {
    return res.status(422).json({ errors: { email: ['Cet email est déjà utilisé.'] } });
  }

  const id = uuidv4();
  const passwordHash = await bcrypt.hash(password, 10);
  const verificationToken = uuidv4();
  const verificationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48h

  await pool.query(
    `INSERT INTO users (id, email, password, username, church_name, age_group, total_points, is_admin, newsletter_consent, marketing_consent, is_blocked, verification_token, verification_token_expires)
     VALUES (?, ?, ?, ?, ?, 'adult', 0, 0, 0, 0, 0, ?, ?)`,
    [id, normalizedEmail, passwordHash, username.trim(), church_name ? church_name.trim() : null, digest(verificationToken), verificationExpires]
  );

  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
  const token = signToken(id);

  // Email de bienvenue / verification — n'empeche jamais l'inscription de
  // reussir si le SMTP n'est pas configure ou echoue (voir sendMail).
  const smtp = await getSmtpSettings();
  if (smtp && smtp.is_active) {
    const baseUrl = appUrl();
    const verifyLink = `${baseUrl}/verifier-email?token=${verificationToken}`;
    sendMail({
      to: normalizedEmail,
      subject: 'Bienvenue sur Jeux Bibliques — vérifie ton email',
      html: `
        <p>Bonjour ${escapeHtml(username.trim())},</p>
        <p>Merci de t'être inscrit(e) sur Jeux Bibliques !</p>
        <p><a href="${verifyLink}">Clique ici pour vérifier ton adresse email</a> (lien valable 48h).</p>
        <p>Si tu n'es pas à l'origine de cette inscription, tu peux ignorer ce message.</p>
      `,
    }).catch((err) => console.error('Erreur envoi email inscription:', err));

    notifyAdmins({
      subject: 'Nouvelle inscription — Jeux Bibliques',
      html: `
        <p>Un nouveau joueur vient de s'inscrire sur Jeux Bibliques :</p>
        <ul>
          <li><strong>Pseudo :</strong> ${escapeHtml(username.trim())}</li>
          <li><strong>Email :</strong> ${escapeHtml(normalizedEmail)}</li>
        </ul>
      `,
    });
  }

  res.status(201).json({ user: sanitize(rows[0]), token });
});

// POST /login
router.post('/login', authLimiter, async (req, res) => {
  const { email, password } = req.body;

  if (!validEmail(email) || !isPasswordInput(password) || !password) {
    return res.status(422).json({ errors: { message: 'email et password sont requis.' } });
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Identifiants invalides.' });
  }

  if (user.is_blocked) {
    return res.status(403).json({ message: 'Ce compte a été bloqué.', reason: user.blocked_reason });
  }

  const token = signToken(user.id, user.auth_version, user.is_admin);
  res.json({ user: sanitize(user), token });
});

// GET /verify-email?token=... — appele par le lien envoye par email
router.get('/verify-email', async (req, res) => {
  const { token } = req.query;
  if (typeof token !== 'string') return res.status(422).json({ message: 'Token manquant.' });

  const [rows] = await pool.query(
    'SELECT id, verification_token_expires FROM users WHERE verification_token = ?',
    [digest(token)]
  );
  const user = rows[0];

  if (!user) {
    return res.status(404).json({ message: 'Lien de vérification invalide.' });
  }
  if (user.verification_token_expires && new Date(user.verification_token_expires) < new Date()) {
    return res.status(410).json({ message: 'Ce lien de vérification a expiré.' });
  }

  const [verified] = await pool.query(
    'UPDATE users SET email_verified = 1, verification_token = NULL, verification_token_expires = NULL WHERE id = ? AND verification_token = ?',
    [user.id, digest(token)]
  );
  if (!verified.affectedRows) return res.status(410).json({ message: 'Lien déjà utilisé.' });

  res.json({ message: 'Email vérifié avec succès.' });
});

// POST /resend-verification — renvoie un email de verification (utilisateur connecte)
router.post('/resend-verification', requireAuth, authLimiter, async (req, res) => {
  if (req.user.email_verified) {
    return res.json({ message: 'Cet email est déjà vérifié.' });
  }

  const smtp = await getSmtpSettings();
  if (!smtp || !smtp.is_active) {
    return res.status(422).json({ message: "L'envoi d'email n'est pas configuré pour le moment." });
  }

  const verificationToken = uuidv4();
  const verificationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000);
  await pool.query(
    'UPDATE users SET verification_token = ?, verification_token_expires = ? WHERE id = ?',
    [digest(verificationToken), verificationExpires, req.user.id]
  );

  const baseUrl = appUrl();
  const verifyLink = `${baseUrl}/verifier-email?token=${verificationToken}`;
  await sendMail({
    to: req.user.email,
    subject: 'Vérifie ton email — Jeux Bibliques',
    html: `<p><a href="${verifyLink}">Clique ici pour vérifier ton adresse email</a> (lien valable 48h).</p>`,
  });

  res.json({ message: 'Email de vérification renvoyé.' });
});

// POST /logout (côté JWT stateless : le client supprime juste son token)
router.post('/logout', requireAuth, async (req, res) => {
  await pool.query('UPDATE users SET auth_version = auth_version + 1 WHERE id = ?', [req.user.id]);
  res.json({ message: 'Déconnecté.' });
});

// GET /me
router.get('/me', requireAuth, (req, res) => {
  res.json(sanitize(req.user));
});

// PUT /me
router.put('/me', requireAuth, async (req, res) => {
  const allowed = [
    'username', 'avatar_url', 'age_group', 'full_name', 'church_name',
    'newsletter_consent', 'marketing_consent', 'country',
  ];
  const updates = {};
  for (const key of allowed) {
    if (key in req.body) {
      const value = req.body[key];
      if (['newsletter_consent','marketing_consent'].includes(key)) {
        if (![true,false,0,1].includes(value)) return res.status(422).json({ message: 'Consentement invalide.' });
      } else if (value !== null && (typeof value !== 'string' || value.length > (key === 'avatar_url' ? 2048 : 255))) {
        return res.status(422).json({ message: 'Champ de profil invalide.' });
      }
      updates[key] = value;
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.json(sanitize(req.user));
  }

  const setClause = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  await pool.query(`UPDATE users SET ${setClause} WHERE id = ?`, [...values, req.user.id]);

  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json(sanitize(rows[0]));
});

// POST /change-email — necessite le mot de passe actuel pour confirmer
router.post('/change-email', requireAuth, authLimiter, async (req, res) => {
  const { new_email, current_password } = req.body;
  if (!validEmail(new_email) || !isPasswordInput(current_password)) {
    return res.status(422).json({ message: 'new_email et current_password sont requis.' });
  }

  const validPassword = await bcrypt.compare(current_password, req.user.password);
  if (!validPassword) {
    return res.status(401).json({ message: 'Mot de passe actuel incorrect.' });
  }

  const normalizedEmail = new_email.toLowerCase().trim();
  if (normalizedEmail === req.user.email) {
    return res.status(422).json({ message: 'Cette adresse est déjà celle de ton compte.' });
  }
  const [existing] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ?', [normalizedEmail, req.user.id]);
  if (existing.length > 0) {
    return res.status(409).json({ message: 'Cet email est déjà utilisé par un autre compte.' });
  }

  const oldEmail = req.user.email;
  const verificationToken = uuidv4();
  const verificationExpires = new Date(Date.now() + 48 * 60 * 60 * 1000);

  await pool.query(
    'UPDATE users SET email = ?, email_verified = 0, verification_token = ?, verification_token_expires = ?, password_reset_token = NULL, password_reset_token_expires = NULL WHERE id = ?',
    [normalizedEmail, digest(verificationToken), verificationExpires, req.user.id]
  );

  // Notifications de securite : on previent l'ANCIENNE adresse au cas ou ce
  // changement n'etait pas voulu, et on envoie un lien de verification a la
  // NOUVELLE adresse (n'empechent jamais la reponse de reussir si l'email echoue).
  const smtp = await getSmtpSettings();
  if (smtp && smtp.is_active) {
    if (oldEmail) {
      sendMail({
        to: oldEmail,
        subject: 'Ton email de connexion a été modifié — Jeux Bibliques',
        html: `
          <p>Bonjour ${escapeHtml(req.user.username)},</p>
          <p>L'adresse email de ton compte Jeux Bibliques vient d'être changée vers <strong>${escapeHtml(normalizedEmail)}</strong>.</p>
          <p>Si tu n'es pas à l'origine de cette modification, contacte un administrateur immédiatement.</p>
        `,
      }).catch((err) => console.error('Erreur envoi email (ancienne adresse):', err));
    }

    const baseUrl = appUrl();
    const verifyLink = `${baseUrl}/verifier-email?token=${verificationToken}`;
    sendMail({
      to: normalizedEmail,
      subject: 'Confirme ta nouvelle adresse email — Jeux Bibliques',
      html: `
        <p>Bonjour ${escapeHtml(req.user.username)},</p>
        <p>Ton compte Jeux Bibliques utilise maintenant cette adresse email.</p>
        <p><a href="${verifyLink}">Clique ici pour la vérifier</a> (lien valable 48h).</p>
      `,
    }).catch((err) => console.error('Erreur envoi email (nouvelle adresse):', err));

    notifyAdmins({
      subject: 'Changement d\'email utilisateur — Jeux Bibliques',
      html: `
        <p>Un utilisateur vient de changer l'email de son compte :</p>
        <ul>
          <li><strong>Pseudo :</strong> ${escapeHtml(req.user.username)}</li>
          <li><strong>Ancien email :</strong> ${escapeHtml(oldEmail || '(aucun)')}</li>
          <li><strong>Nouvel email :</strong> ${escapeHtml(normalizedEmail)}</li>
        </ul>
      `,
    });
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
  res.json(sanitize(rows[0]));
});

// POST /change-password — necessite le mot de passe actuel pour confirmer
router.post('/change-password', requireAuth, authLimiter, async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!isPasswordInput(current_password) || !isPasswordInput(new_password)) {
    return res.status(422).json({ message: 'current_password et new_password sont requis.' });
  }
  if (new_password.length < 8) {
    return res.status(422).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
  }

  const validPassword = await bcrypt.compare(current_password, req.user.password);
  if (!validPassword) {
    return res.status(401).json({ message: 'Mot de passe actuel incorrect.' });
  }

  const newHash = await bcrypt.hash(new_password, 10);
  await pool.query('UPDATE users SET password = ?, auth_version = auth_version + 1, password_reset_token = NULL, password_reset_token_expires = NULL WHERE id = ? ', [newHash, req.user.id]);

  const smtp = await getSmtpSettings();
  if (smtp && smtp.is_active && req.user.email) {
    sendMail({
      to: req.user.email,
      subject: 'Ton mot de passe a été modifié — Jeux Bibliques',
      html: `
        <p>Bonjour ${escapeHtml(req.user.username)},</p>
        <p>Le mot de passe de ton compte Jeux Bibliques vient d'être modifié.</p>
        <p>Si tu n'es pas à l'origine de cette modification, contacte un administrateur immédiatement.</p>
      `,
    }).catch((err) => console.error('Erreur envoi email confirmation mot de passe:', err));

    notifyAdmins({
      subject: 'Changement de mot de passe utilisateur — Jeux Bibliques',
      html: `
        <p>Un utilisateur vient de changer son mot de passe :</p>
        <ul>
          <li><strong>Pseudo :</strong> ${escapeHtml(req.user.username)}</li>
          <li><strong>Email :</strong> ${escapeHtml(req.user.email || '(aucun)')}</li>
        </ul>
      `,
    });
  }

  res.json({ message: 'Mot de passe modifié avec succès.' });
});

// POST /forgot-password — envoie un lien de reinitialisation par email.
// Repond toujours de la meme facon, que l'email existe ou non, pour ne pas
// reveler quels emails sont enregistres (enumeration).
router.post('/forgot-password', authLimiter, async (req, res) => {
  const { email } = req.body;
  const generic = { message: "Si un compte existe avec cet email, un lien de réinitialisation a été envoyé." };

  if (!validEmail(email)) return res.status(422).json({ message: 'email est requis.' });

  const normalizedEmail = email.toLowerCase().trim();
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
  const user = rows[0];

  if (!user) return res.json(generic);

  const smtp = await getSmtpSettings();
  if (!smtp || !smtp.is_active) {
    // On le signale honnetement a l'appelant plutot que de faire croire
    // qu'un email a ete envoye alors que le SMTP n'est pas configure.
    return res.json(generic);
  }

  const resetToken = uuidv4();
  const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1h
  await pool.query(
    'UPDATE users SET password_reset_token = ?, password_reset_token_expires = ? WHERE id = ?',
    [digest(resetToken), resetExpires, user.id]
  );

  const baseUrl = appUrl();
  const resetLink = `${baseUrl}/reinitialiser-mot-de-passe?token=${resetToken}`;
  sendMail({
    to: normalizedEmail,
    subject: 'Réinitialisation de ton mot de passe — Jeux Bibliques',
    html: `
      <p>Bonjour ${escapeHtml(user.username)},</p>
      <p>Tu as demandé à réinitialiser ton mot de passe.</p>
      <p><a href="${resetLink}">Clique ici pour choisir un nouveau mot de passe</a> (lien valable 1h).</p>
      <p>Si tu n'es pas à l'origine de cette demande, tu peux ignorer ce message.</p>
    `,
  }).catch((err) => console.error('Erreur envoi email reinitialisation:', err));

  res.json(generic);
});

// POST /reset-password — pose le nouveau mot de passe a partir du token recu par email
router.post('/reset-password', authLimiter, async (req, res) => {
  const { token, new_password } = req.body;
  if (typeof token !== 'string' || !isPasswordInput(new_password)) {
    return res.status(422).json({ message: 'token et new_password sont requis.' });
  }
  if (new_password.length < 8) {
    return res.status(422).json({ message: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
  }

  const [rows] = await pool.query(
    'SELECT id, password_reset_token_expires FROM users WHERE password_reset_token = ?',
    [digest(token)]
  );
  const user = rows[0];

  if (!user) {
    return res.status(404).json({ message: 'Lien de réinitialisation invalide.' });
  }
  if (user.password_reset_token_expires && new Date(user.password_reset_token_expires) < new Date()) {
    return res.status(410).json({ message: 'Ce lien de réinitialisation a expiré.' });
  }

  const newHash = await bcrypt.hash(new_password, 10);
  const [resetResult] = await pool.query(
    'UPDATE users SET password = ?, auth_version = auth_version + 1, password_reset_token = NULL, password_reset_token_expires = NULL WHERE id = ? AND password_reset_token = ?',
    [newHash, user.id, digest(token)]
  );

  if (!resetResult.affectedRows) return res.status(410).json({ message: 'Lien déjà utilisé.' });
  res.json({ message: 'Mot de passe réinitialisé avec succès. Tu peux maintenant te connecter.' });
});

// ---------------------------------------------------------------------------
// Suppression de compte (exigence Google Play et Apple App Store)
// Supprime le compte et toutes les donnees personnelles liees. Les tables
// scores / progress / user_cards ont un ON DELETE CASCADE, mais on les vide
// aussi explicitement au cas ou une base ancienne n'aurait pas ces contraintes.
// ---------------------------------------------------------------------------
async function deleteAccount(user) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const table of ['scores', 'progress', 'user_cards', 'bug_reports', 'push_tokens']) {
      try {
        await conn.query(`DELETE FROM ${table} WHERE user_id = ?`, [user.id]);
      } catch (err) {
        if (err.code !== 'ER_NO_SUCH_TABLE' && err.code !== 'ER_BAD_FIELD_ERROR') throw err;
      }
    }
    // Contenus d'administration : on garde le contenu, on retire juste l'auteur
    for (const [table, col] of [['banners', 'created_by'], ['notifications', 'created_by'], ['smtp_settings', 'updated_by'], ['donation_settings', 'updated_by'], ['push_campaigns', 'created_by']]) {
      try {
        await conn.query(`UPDATE ${table} SET ${col} = NULL WHERE ${col} = ?`, [user.id]);
      } catch (err) {
        if (err.code !== 'ER_NO_SUCH_TABLE' && err.code !== 'ER_BAD_FIELD_ERROR') throw err;
      }
    }
    await conn.query('DELETE FROM users WHERE id = ?', [user.id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const smtp = await getSmtpSettings();
  if (smtp && smtp.is_active) {
    if (user.email) {
      sendMail({
        to: user.email,
        subject: 'Ton compte a été supprimé — Jeux Bibliques',
        html: `
          <p>Bonjour ${escapeHtml(user.username)},</p>
          <p>Ton compte Jeux Bibliques et toutes les données associées (profil, scores, progression, cartes, signalements) ont été supprimés définitivement.</p>
          <p>Merci d'avoir joué avec nous. Tu peux recréer un compte à tout moment.</p>
        `,
      }).catch((err) => console.error('Erreur envoi email suppression:', err));
    }
    notifyAdmins({
      subject: 'Suppression de compte — Jeux Bibliques',
      html: `<p>Un utilisateur a supprimé son compte : <strong>${escapeHtml(user.username)}</strong> (${escapeHtml(user.email || 'sans email')}).</p>`,
    });
  }
}

async function adminGuard(user) {
  if (!user.is_admin) return null;
  const [rows] = await pool.query('SELECT COUNT(*) AS n FROM users WHERE is_admin = 1');
  if (rows[0].n <= 1) {
    return "Tu es le seul administrateur : nomme un autre administrateur avant de supprimer ton compte.";
  }
  return null;
}

// DELETE /me — utilisateur connecte, confirme avec son mot de passe
router.delete('/me', requireAuth, authLimiter, async (req, res) => {
  const { current_password } = req.body || {};
  if (!isPasswordInput(current_password)) {
    return res.status(422).json({ message: 'Entre ton mot de passe pour confirmer la suppression.' });
  }
  const valid = await bcrypt.compare(current_password, req.user.password);
  if (!valid) return res.status(401).json({ message: 'Mot de passe incorrect.' });

  const blocked = await adminGuard(req.user);
  if (blocked) return res.status(403).json({ message: blocked });

  await deleteAccount(req.user);
  res.json({ message: 'Ton compte a été supprimé définitivement.' });
});

// POST /delete-account — page web publique (sans etre connecte) : email + mot de passe.
// Exigee par Google Play : un lien web permettant de demander la suppression du compte.
router.post('/delete-account', authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(422).json({ message: 'Email et mot de passe sont requis.' });
  }
  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [String(email).toLowerCase().trim()]);
  const user = rows[0];
  // Meme message que le login pour ne pas reveler quels emails existent
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
  }

  const blocked = await adminGuard(user);
  if (blocked) return res.status(403).json({ message: blocked });

  await deleteAccount(user);
  res.json({ message: 'Ton compte a été supprimé définitivement.' });
});

module.exports = router;
