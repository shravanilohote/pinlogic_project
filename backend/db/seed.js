const path = require('path');
const bcrypt = require('bcryptjs');
const { getDb } = require('./database');
const { ROOT_DIR, SEED_ENABLED } = require('../config/env');
const { SEED_ARTWORKS, ensureSeedArtworks } = require('./seedArtworks');

function seedIfNeeded() {
  const seedDir = path.join(ROOT_DIR, 'frontend', 'assets', 'seed');
  ensureSeedArtworks(seedDir);

  if (!SEED_ENABLED) return;

  const db = getDb();
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const pinCount = db.prepare('SELECT COUNT(*) AS count FROM pins').get().count;

  if (userCount > 0 || pinCount > 0) return;

  const passwordHash = bcrypt.hashSync('Pinlogic@123', 10);

  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, bio, avatar_url)
    VALUES (?, ?, ?, ?, ?)
  `);

  const maya = insertUser.run(
    'maya_studio',
    'maya@pinlogic.app',
    passwordHash,
    'Art director curating minimalist interiors, Bauhaus prints, and soft natural textures.',
    null
  );
  const arjun = insertUser.run(
    'arjun_lens',
    'arjun@pinlogic.app',
    passwordHash,
    '35mm street photographer, alpine traveler, and specialty coffee enthusiast.',
    null
  );
  const clara = insertUser.run(
    'clara_craft',
    'clara@pinlogic.app',
    passwordHash,
    'DIY ceramicist, textile maker, and UI design explorer.',
    null
  );

  const creatorIds = [
    Number(maya.lastInsertRowid),
    Number(arjun.lastInsertRowid),
    Number(clara.lastInsertRowid),
  ];

  const insertPin = db.prepare(`
    INSERT INTO pins (user_id, title, description, category, tags, image_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertedPinIds = [];
  SEED_ARTWORKS.forEach((art, idx) => {
    const ownerId = creatorIds[idx % creatorIds.length];
    const result = insertPin.run(
      ownerId,
      art.title,
      art.description,
      art.category,
      art.tags,
      `/assets/seed/${art.file}`
    );
    insertedPinIds.push(Number(result.lastInsertRowid));
  });

  const insertBoard = db.prepare(`
    INSERT INTO boards (user_id, name, description)
    VALUES (?, ?, ?)
  `);
  const board1 = insertBoard.run(
    creatorIds[0],
    'Warm Minimalist Studio',
    'Lighting, ceramics, and tactile architectural references.'
  );
  const board2 = insertBoard.run(
    creatorIds[1],
    'Golden Hour Escapes',
    'Mountain trails, coastal mornings, and analog travel frames.'
  );

  const insertBoardPin = db.prepare(`
    INSERT OR IGNORE INTO board_pins (board_id, pin_id, position)
    VALUES (?, ?, ?)
  `);
  [8, 9, 2, 3].forEach((pinIndex, pos) => {
    if (insertedPinIds[pinIndex]) {
      insertBoardPin.run(Number(board1.lastInsertRowid), insertedPinIds[pinIndex], pos);
    }
  });
  [6, 7, 10, 16].forEach((pinIndex, pos) => {
    if (insertedPinIds[pinIndex]) {
      insertBoardPin.run(Number(board2.lastInsertRowid), insertedPinIds[pinIndex], pos);
    }
  });

  const insertLike = db.prepare(`
    INSERT OR IGNORE INTO pin_likes (user_id, pin_id)
    VALUES (?, ?)
  `);
  insertedPinIds.forEach((pinId, idx) => {
    insertLike.run(creatorIds[(idx + 1) % creatorIds.length], pinId);
    if (idx % 2 === 0) {
      insertLike.run(creatorIds[(idx + 2) % creatorIds.length], pinId);
    }
  });

  const insertFollow = db.prepare(`
    INSERT OR IGNORE INTO follows (follower_id, following_id)
    VALUES (?, ?)
  `);
  insertFollow.run(creatorIds[0], creatorIds[1]);
  insertFollow.run(creatorIds[1], creatorIds[0]);
  insertFollow.run(creatorIds[2], creatorIds[0]);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, actor_id, type, pin_id, message)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertNotif.run(creatorIds[0], creatorIds[1], 'follow', null, '@arjun_lens started following you');
  insertNotif.run(creatorIds[0], creatorIds[2], 'like', insertedPinIds[0], '@clara_craft liked your pin "Autumn Trench Silhouettes"');
}

module.exports = {
  seedIfNeeded,
};
