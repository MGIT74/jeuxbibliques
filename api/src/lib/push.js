// Envoi de notifications push via le service Expo (https://exp.host).
// Expo relaie vers Apple (APNs) et Google (FCM) : le serveur n'a besoin
// d'aucune cle, les identifiants sont configures une fois dans EAS.
const pool = require('../db/pool');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TOKEN_RE = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

function isValidToken(token) {
  return typeof token === 'string' && token.length <= 255 && TOKEN_RE.test(token);
}

// Destinataires : 'all' = tous les telephones, 'members' = telephones rattaches
// a un compte, 'me' = uniquement les telephones de l'utilisateur donne (test).
async function getTokens(audience = 'all', userId = null) {
  let rows;
  if (audience === 'me') [rows] = await pool.query('SELECT token FROM push_tokens WHERE user_id = ?', [userId]);
  else if (audience === 'members') [rows] = await pool.query('SELECT token FROM push_tokens WHERE user_id IS NOT NULL');
  else [rows] = await pool.query('SELECT token FROM push_tokens');
  return rows.map((r) => r.token).filter(isValidToken);
}

/**
 * Envoie une notification push aux telephones choisis.
 * Les jetons refuses par Apple/Google (app desinstallee) sont supprimes.
 * Ne lance jamais d'exception : renvoie { devices, sent }.
 */
async function sendPush({ title, body, data = {}, audience = 'all', userId = null }) {
  let sent = 0;
  let devices = 0;
  try {
    const tokens = await getTokens(audience, userId);
    devices = tokens.length;

    for (let i = 0; i < tokens.length; i += 100) {
      const chunk = tokens.slice(i, i + 100);
      const messages = chunk.map((to) => ({ to, title, body, data, sound: 'default', channelId: 'default' }));
      try {
        const res = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify(messages),
        });
        const json = await res.json().catch(() => null);
        const tickets = Array.isArray(json?.data) ? json.data : [];
        const dead = [];
        tickets.forEach((t, k) => {
          if (t.status === 'ok') sent += 1;
          else if (t.details?.error === 'DeviceNotRegistered') dead.push(chunk[k]);
        });
        if (dead.length) await pool.query('DELETE FROM push_tokens WHERE token IN (?)', [dead]);
      } catch (err) {
        console.error('Erreur envoi push (lot):', err.message);
      }
    }
  } catch (err) {
    console.error('Erreur envoi push:', err.message);
  }
  return { devices, sent };
}

async function sendPushToAll({ title, body, data = {} }) {
  return (await sendPush({ title, body, data, audience: 'all' })).sent;
}

module.exports = { sendPush, sendPushToAll, isValidToken };
