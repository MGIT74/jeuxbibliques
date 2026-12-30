require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '..', '.env') });
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const pool = require('./pool');
const { importFaithCards } = require('./importFaithCards');

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'data', `${name}.json`), 'utf8'));
}

async function seedGames(conn) {
  const games = loadJson('games');
  for (const g of games) {
    await conn.query(
      `INSERT INTO games (id, slug, name, description, icon, color, min_age, difficulty_levels)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description),
         icon = VALUES(icon), color = VALUES(color), min_age = VALUES(min_age),
         difficulty_levels = VALUES(difficulty_levels)`,
      [uuidv4(), g.slug, g.name, g.description, g.icon, g.color, g.min_age, JSON.stringify(g.difficulty_levels)]
    );
  }
  console.log(`  games: ${games.length}`);
}

async function seedVerses(conn) {
  const verses = loadJson('verses');
  // Ce contenu n'est reference par aucune autre table (pas de cle etrangere
  // pointant vers verses.id) : on peut le remplacer entierement a chaque
  // demarrage pour rester toujours synchronise avec le fichier JSON source
  // (ex : corrections d'accents ou de contenu).
  await conn.query('DELETE FROM verses');
  for (const v of verses) {
    await conn.query(
      `INSERT INTO verses (id, reference, text, book, chapter, verse_number, difficulty, speaker)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuidv4(), v.reference, v.text, v.book, v.chapter, v.verse_number, v.difficulty, v.speaker]
    );
  }
  console.log(`  verses: ${verses.length} (resynchronise)`);
}

async function seedQuizQuestions(conn) {
  const questions = loadJson('quiz_questions');
  await conn.query('DELETE FROM quiz_questions');
  for (const q of questions) {
    await conn.query(
      `INSERT INTO quiz_questions (id, game_type, question, correct_answer, wrong_answers, explanation, difficulty, category, verse_reference)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(), q.game_type, q.question, q.correct_answer,
        JSON.stringify(q.wrong_answers || []), q.explanation, q.difficulty,
        q.category, q.verse_reference,
      ]
    );
  }
  console.log(`  quiz_questions: ${questions.length} (resynchronise)`);
}

async function seedBibleWords(conn) {
  const words = loadJson('bible_words');
  await conn.query('DELETE FROM bible_words');
  for (const w of words) {
    await conn.query(
      `INSERT INTO bible_words (id, word, hint, category, difficulty) VALUES (?, ?, ?, ?, ?)`,
      [uuidv4(), w.word, w.hint, w.category, w.difficulty]
    );
  }
  console.log(`  bible_words: ${words.length} (resynchronise)`);
}

async function seedBibleCharacters(conn) {
  const characters = loadJson('bible_characters');
  await conn.query('DELETE FROM bible_characters');
  for (const c of characters) {
    await conn.query(
      `INSERT INTO bible_characters (id, name, story_title, story_description, book, difficulty)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [uuidv4(), c.name, c.story_title, c.story_description, c.book, c.difficulty]
    );
  }
  console.log(`  bible_characters: ${characters.length} (resynchronise)`);
}

async function seedAdmin(conn) {
  const [rows] = await conn.query('SELECT id, password FROM users WHERE email = ?', ['admin@jeuxbibliques.local']);
  // Neutralize only the known unsafe default, preserving changed credentials.
  if (rows[0] && await bcrypt.compare('change-me-please', rows[0].password)) {
    await conn.query('UPDATE users SET is_blocked = 1, auth_version = auth_version + 1 WHERE id = ? AND password = ?', [rows[0].id, rows[0].password]);
    console.warn('Unsafe legacy administrator disabled; use a separately provisioned administrator.');
  }
}

async function seed() {
  const conn = await pool.getConnection();
  try {
    console.log('Synchronisation du contenu (versets, quiz, mots, personnages)...');
    await seedAdmin(conn);
    await seedGames(conn);
    await seedVerses(conn);
    await seedQuizQuestions(conn);
    await seedBibleWords(conn);
    await seedBibleCharacters(conn);
    const cards = await importFaithCards(conn);
    console.log(`  collectible cards: ${cards.imported} imported, ${cards.granted} awarded, ${cards.repaired} images repaired`);

    console.log('Seeding complete.');
  } finally {
    conn.release();
  }
}

module.exports = { seed };

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}
