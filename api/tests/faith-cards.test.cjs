const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FAITH_CARDS, ASSETS_DIR, cardImageUrl, importFaithCards } = require('../src/db/importFaithCards');

function fixture({ failWallet = false } = {}) {
  let db = {
    claimed: false,
    cards: [{ id: 'existing', name: 'David' }, { id: 'noah', name: "L’arche de Noé" }],
    users: [{ id: 'a', points: 200, hearts: 3 }, { id: 'b', points: 336, hearts: 7 }, { id: 'c', points: 1000, hearts: 8 }, { id: 'd', points: 2000, hearts: 0 }],
    owned: [],
  };
  let snapshot;
  const conn = {
    get db() { return db; },
    async beginTransaction() { snapshot = structuredClone(db); },
    async commit() { snapshot = null; },
    async rollback() { db = snapshot; snapshot = null; },
    async query(sql, values) {
      if (sql.startsWith('INSERT IGNORE INTO content_imports')) {
        if (db.claimed) return [{ affectedRows: 0 }];
        db.claimed = true;
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('SELECT id FROM cards')) {
        return [db.cards.filter(card => card.id === values[0] || card.name === values[1])];
      }
      if (sql.startsWith('INSERT INTO cards')) {
        const [id, name, description, image, points, hearts, order] = values;
        db.cards.push({ id, name, description, image, points, hearts, order });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('INSERT INTO user_cards')) {
        const [cardId, points] = values;
        const eligible = db.users.filter(user => user.points >= points);
        eligible.forEach(user => db.owned.push({ user: user.id, cardId }));
        return [{ affectedRows: eligible.length }];
      }
      if (sql.startsWith('UPDATE users')) {
        if (failWallet) throw new Error('simulated wallet failure');
        const [cardId, hearts] = values;
        const users = db.users.filter(user => db.owned.some(o => o.user === user.id && o.cardId === cardId));
        users.forEach(user => { user.hearts += hearts; });
        return [{ affectedRows: users.length }];
      }
      throw new Error('Unexpected SQL: ' + sql);
    },
  };
  return conn;
}

test('six optimized card images are valid JPEGs and milestones are unique', () => {
  assert.equal(FAITH_CARDS.length, 6);
  assert.equal(new Set(FAITH_CARDS.map(c => c.id)).size, 6);
  assert.deepEqual(FAITH_CARDS.map(c => c.points), [300, 500, 750, 1000, 1500, 2000]);
  for (const card of FAITH_CARDS) {
    const bytes = fs.readFileSync(path.join(ASSETS_DIR, card.image));
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
    assert.ok(bytes.length < 300000);
    assert.equal(cardImageUrl(card.image, 'https://app.example.org'), 'https://app.example.org/card-assets/heros-foi-v1/' + card.image);
  }
});

test('one-time import preserves original cards and grants exactly earned hearts', async () => {
  const conn = fixture();
  const result = await importFaithCards(conn);
  assert.deepEqual(result, { imported: 6, granted: 11, alreadyApplied: false });
  assert.equal(conn.db.cards.length, 8);
  assert.equal(conn.db.cards[0].name, 'David');
  assert.equal(conn.db.cards[1].name, "L’arche de Noé");
  assert.deepEqual(conn.db.users.map(u => u.hearts), [3, 12, 32, 44]);
  // Admin edits and deletions must not be overwritten on startup.
  conn.db.cards.find(c => c.name === 'Moïse').name = 'Moïse – héros';
  conn.db.cards = conn.db.cards.filter(c => c.name !== 'Ruth');
  const before = structuredClone(conn.db);
  assert.deepEqual(await importFaithCards(conn), { imported: 0, granted: 0, alreadyApplied: true });
  assert.deepEqual(conn.db, before);
});

test('manual card of the same name is preserved, not re-awarded', async () => {
  const conn = fixture();
  conn.db.cards.push({ id: 'manual', name: 'Moïse', points: 900, hearts: 2 });
  const result = await importFaithCards(conn);
  assert.equal(result.imported, 5);
  assert.equal(conn.db.cards.filter(c => c.name === 'Moïse').length, 1);
  assert.equal(conn.db.cards.find(c => c.name === 'Moïse').hearts, 2);
  assert.equal(conn.db.users.find(u => u.id === 'b').hearts, 7);
});

test('wallet failure rolls back the import ledger, new cards and rewards', async () => {
  const conn = fixture({ failWallet: true });
  const before = structuredClone(conn.db);
  await assert.rejects(importFaithCards(conn), /simulated wallet failure/);
  assert.deepEqual(conn.db, before);
});
