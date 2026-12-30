const fs = require('node:fs');
const path = require('node:path');

const IMPORT_ID = 'heroes-of-faith-v1';
const ASSETS_PATH = '/card-assets/heros-foi-v1/';
const ASSETS_DIR = path.join(__dirname, '..', '..', 'data', 'cards');

const FAITH_CARDS = [
  { id: '60148bdf-f05a-43da-8e61-a5c342175b01', name: 'Moïse', image: 'moise.jpg', points: 300, hearts: 5, description: 'Dieu appelle Moïse à conduire son peuple hors d’Égypte. Il nous apprend à faire confiance à Dieu et à lui obéir. Exode 14.' },
  { id: '60148bdf-f05a-43da-8e61-a5c342175b02', name: 'Daniel', image: 'daniel.jpg', points: 500, hearts: 5, description: 'Daniel reste fidèle à Dieu, même dans la fosse aux lions. Son histoire nous invite à prier et à garder la foi. Daniel 6.' },
  { id: '60148bdf-f05a-43da-8e61-a5c342175b03', name: 'Esther', image: 'esther.jpg', points: 750, hearts: 7, description: 'La reine Esther fait preuve de courage pour protéger son peuple. Elle nous encourage à agir avec sagesse et bravoure. Esther 4–5.' },
  { id: '60148bdf-f05a-43da-8e61-a5c342175b04', name: 'Joseph', image: 'joseph.jpg', points: 1000, hearts: 7, description: 'Joseph choisit de pardonner à ses frères et les aide pendant la famine. Il nous montre la force du pardon et de l’espérance. Genèse 45.' },
  { id: '60148bdf-f05a-43da-8e61-a5c342175b05', name: 'Ruth', image: 'ruth.jpg', points: 1500, hearts: 10, description: 'Ruth accompagne Naomi avec loyauté et amour. Son histoire nous encourage à prendre soin des autres et à rester fidèles. Ruth 1–2.' },
  { id: '60148bdf-f05a-43da-8e61-a5c342175b06', name: 'Josué', image: 'josue.jpg', points: 2000, hearts: 10, description: 'Josué conduit le peuple avec courage et confiance en Dieu. Son exemple nous invite à avancer avec foi. Josué 1 et 6.' },
];

// Same data-URI storage as cards uploaded manually via the admin panel.
function cardImageData(image) {
  const bytes = fs.readFileSync(path.join(ASSETS_DIR, image));
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) {
    throw new Error('Invalid collectible artwork: ' + image);
  }
  return 'data:image/jpeg;base64,' + bytes.toString('base64');
}

// Repair just the six original imported records whose URLs still point to
// the old asset route. Never overwrite an image edited by an administrator.
async function repairFaithCardImages(conn, images) {
  let repaired = 0;
  for (const card of FAITH_CARDS) {
    const [result] = await conn.query(
      'UPDATE cards SET image_url = ? WHERE id = ? AND image_url LIKE ?',
      [images.get(card.id), card.id, '%' + ASSETS_PATH + card.image]
    );
    repaired += result.affectedRows;
  }
  return repaired;
}

// Applied once, transactionally. Admin edits and deletions are respected on
// future restarts. Already-qualified players receive each NEW card and its
// hearts once, matching the normal admin-create behaviour.
async function importFaithCards(conn) {
  // Validate all six assets before making any database changes.
  const images = new Map(FAITH_CARDS.map(card => [card.id, cardImageData(card.image)]));

  await conn.beginTransaction();
  try {
    const [claimed] = await conn.query(
      'INSERT IGNORE INTO content_imports (id) VALUES (?)', [IMPORT_ID]
    );
    if (!claimed.affectedRows) {
      const repaired = await repairFaithCardImages(conn, images);
      await conn.commit();
      return { imported: 0, granted: 0, repaired, alreadyApplied: true };
    }

    let imported = 0, granted = 0;
    for (const [index, card] of FAITH_CARDS.entries()) {
      const [existing] = await conn.query(
        'SELECT id FROM cards WHERE id = ? OR name = ? LIMIT 1', [card.id, card.name]
      );
      // Do not change any existing cards or duplicate a manually added hero.
      if (existing.length) continue;
      await conn.query(
        `INSERT INTO cards (id, name, description, image_url, points_threshold, hearts_reward, is_active, display_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [card.id, card.name, card.description, images.get(card.id), card.points, card.hearts, index + 3]
      );
      const [ownership] = await conn.query(
        `INSERT INTO user_cards (id, user_id, card_id, seen)
         SELECT UUID(), id, ?, 0 FROM users WHERE total_points >= ?`,
        [card.id, card.points]
      );
      // Credit exactly the users granted this brand-new card, not a second
      // threshold query whose result could be different during a rollout.
      const [wallet] = await conn.query(
        `UPDATE users AS u JOIN user_cards AS uc ON uc.user_id = u.id AND uc.card_id = ?
         SET u.hearts = u.hearts + ?`,
        [card.id, card.hearts]
      );
      if (wallet.affectedRows !== ownership.affectedRows) {
        throw new Error('Collectible reward count mismatch for ' + card.name);
      }
      imported++;
      granted += ownership.affectedRows;
    }
    const repaired = await repairFaithCardImages(conn, images);
    await conn.commit();
    return { imported, granted, repaired, alreadyApplied: false };
  } catch (error) {
    await conn.rollback();
    throw error;
  }
}

module.exports = { FAITH_CARDS, ASSETS_DIR, ASSETS_PATH, cardImageData, importFaithCards };
