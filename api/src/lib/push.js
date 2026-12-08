// Envoi de notifications push via le service Expo (https://exp.host).
// Expo relaie vers Apple (APNs) et Google (FCM) : le serveur n'a besoin
// d'aucune cle, les identifiants sont configures une fois dans EAS.
const pool = require('../db/pool');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const TOKEN_RE = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/;

function isValidToken(token) {
  return typeof token === 'string' && token.length <= 255 && TOKEN_RE.test(token);
}

/**
 * Envoie une notification a tous les telephones enregistres.
 * Les jetons refuses par Apple/Google (app desinstallee) sont supprimes.
 * Ne lance jamais d'exception : renvoie le nombre de messages acceptes.
 */
async function sendPushToAll({ title, body, data = {} }) {
  let sent = 0;
  try {
    const [rows] = await pool.query('SELECT token FROM push_tokens');
    const tokens = rows.map((r) => r.token).filter(isValidToken);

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
  return sent;
}

module.exports = { sendPushToAll, isValidToken };
