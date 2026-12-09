const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { enrichPins } = require('../db/pinQueries');
const { createNotification } = require('./follow');

const router = express.Router();

function hydrateBoards(boardRows) {
  if (!boardRows || boardRows.length === 0) return [];
  const db = getDb();

  return boardRows.map((board) => {
    const savedRows = db.prepare(`
      SELECT p.id, p.image_url
      FROM board_pins bp
      JOIN pins p ON p.id = bp.pin_id
      WHERE bp.board_id = ?
      ORDER BY bp.position ASC, bp.saved_at DESC
    `).all(board.id);

    return {
      id: board.id,
      user_id: board.user_id,
      name: board.name,
      description: board.description || '',
      created_at: board.created_at,
      updated_at: board.updated_at,
      pinCount: savedRows.length,
      pinIds: savedRows.map((r) => r.id),
      previewImages: savedRows.slice(0, 4).map((r) => r.image_url),
      owner: {
        id: board.user_id,
        username: board.owner_username || undefined,
      },
    };
  });
}

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const targetUserId = req.query.userId
    ? Number(req.query.userId)
    : req.user
      ? req.user.id
      : null;

  if (!targetUserId || !Number.isInteger(targetUserId)) {
    return res.status(401).json({ error: 'Authentication required to view personal boards.' });
  }

  const rows = db.prepare(`
    SELECT b.*, u.username AS owner_username
    FROM boards b
    JOIN users u ON u.id = b.user_id
    WHERE b.user_id = ?
    ORDER BY b.updated_at DESC, b.id DESC
  `).all(targetUserId);

  return res.json({ boards: hydrateBoards(rows) });
});

router.get('/:id', optionalAuth, (req, res) => {
  const boardId = Number(req.params.id);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return res.status(400).json({ error: 'Invalid board ID.' });
  }

  const db = getDb();
  const boardRow = db.prepare(`
    SELECT b.*, u.username AS owner_username, u.avatar_url AS owner_avatar
    FROM boards b
    JOIN users u ON u.id = b.user_id
    WHERE b.id = ?
  `).get(boardId);

  if (!boardRow) {
    return res.status(404).json({ error: 'Board not found.' });
  }

  const pinRows = db.prepare(`
    SELECT p.*, u.username AS creator_username, u.avatar_url AS creator_avatar, bp.saved_at
    FROM board_pins bp
    JOIN pins p ON p.id = bp.pin_id
    JOIN users u ON u.id = p.user_id
    WHERE bp.board_id = ?
    ORDER BY bp.position ASC, bp.saved_at DESC
  `).all(boardId);

  const pins = enrichPins(pinRows, req.user ? req.user.id : null);

  return res.json({
    board: {
      id: boardRow.id,
      user_id: boardRow.user_id,
      name: boardRow.name,
      description: boardRow.description || '',
      created_at: boardRow.created_at,
      updated_at: boardRow.updated_at,
      pinCount: pins.length,
      isOwner: Boolean(req.user && boardRow.user_id === req.user.id),
      owner: {
        id: boardRow.user_id,
        username: boardRow.owner_username,
        avatar_url: boardRow.owner_avatar || null,
      },
    },
    pins,
  });
});

router.post('/', requireAuth, (req, res) => {
  const name = String(req.body.name || '').trim();
  const description = String(req.body.description || '').trim();

  if (!name || name.length > 60) {
    return res.status(400).json({ error: 'Board name is required and must be 60 characters or fewer.' });
  }
  if (description.length > 300) {
    return res.status(400).json({ error: 'Board description must be 300 characters or fewer.' });
  }

  const db = getDb();
  const result = db.prepare(`
    INSERT INTO boards (user_id, name, description)
    VALUES (?, ?, ?)
  `).run(req.user.id, name, description);

  const created = db.prepare(`
    SELECT b.*, u.username AS owner_username
    FROM boards b
    JOIN users u ON u.id = b.user_id
    WHERE b.id = ?
  `).get(Number(result.lastInsertRowid));

  return res.status(201).json({ board: hydrateBoards([created])[0] });
});

router.put('/:id', requireAuth, (req, res) => {
  const boardId = Number(req.params.id);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return res.status(400).json({ error: 'Invalid board ID.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!existing) {
    return res.status(404).json({ error: 'Board not found.' });
  }
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own boards.' });
  }

  const name = req.body.name !== undefined ? String(req.body.name).trim() : existing.name;
  const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;

  if (!name || name.length > 60) {
    return res.status(400).json({ error: 'Board name is required and must be 60 characters or fewer.' });
  }
  if (description.length > 300) {
    return res.status(400).json({ error: 'Board description must be 300 characters or fewer.' });
  }

  db.prepare(`
    UPDATE boards
    SET name = ?, description = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(name, description, boardId);

  const updated = db.prepare(`
    SELECT b.*, u.username AS owner_username
    FROM boards b
    JOIN users u ON u.id = b.user_id
    WHERE b.id = ?
  `).get(boardId);

  return res.json({ board: hydrateBoards([updated])[0] });
});

router.delete('/:id', requireAuth, (req, res) => {
  const boardId = Number(req.params.id);
  if (!Number.isInteger(boardId) || boardId <= 0) {
    return res.status(400).json({ error: 'Invalid board ID.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!existing) {
    return res.status(404).json({ error: 'Board not found.' });
  }
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own boards.' });
  }

  db.prepare('DELETE FROM boards WHERE id = ?').run(boardId);
  return res.json({ ok: true, deletedId: boardId });
});

router.post('/:id/pins', requireAuth, (req, res) => {
  const boardId = Number(req.params.id);
  const pinId = Number(req.body.pinId);

  if (!Number.isInteger(boardId) || boardId <= 0 || !Number.isInteger(pinId) || pinId <= 0) {
    return res.status(400).json({ error: 'Valid board ID and pin ID are required.' });
  }

  const db = getDb();
  const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!board) {
    return res.status(404).json({ error: 'Board not found.' });
  }
  if (board.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only save pins to your own boards.' });
  }

  const pin = db.prepare('SELECT id, user_id, title FROM pins WHERE id = ?').get(pinId);
  if (!pin) {
    return res.status(404).json({ error: 'Pin not found.' });
  }

  const maxPos = db.prepare('SELECT COALESCE(MAX(position), -1) AS maxPos FROM board_pins WHERE board_id = ?').get(boardId).maxPos;
  db.prepare(`
    INSERT OR IGNORE INTO board_pins (board_id, pin_id, position)
    VALUES (?, ?, ?)
  `).run(boardId, pinId, maxPos + 1);

  db.prepare(`UPDATE boards SET updated_at = datetime('now') WHERE id = ?`).run(boardId);

  createNotification({
    userId: pin.user_id,
    actorId: req.user.id,
    type: 'save',
    pinId: pin.id,
    boardId,
    message: `@${req.user.username} saved your pin "${pin.title}" to "${board.name}"`,
  });

  const pinCount = db.prepare('SELECT COUNT(*) AS count FROM board_pins WHERE board_id = ?').get(boardId).count;
  return res.status(201).json({ ok: true, boardId, pinId, pinCount });
});

router.delete('/:id/pins/:pinId', requireAuth, (req, res) => {
  const boardId = Number(req.params.id);
  const pinId = Number(req.params.pinId);

  if (!Number.isInteger(boardId) || boardId <= 0 || !Number.isInteger(pinId) || pinId <= 0) {
    return res.status(400).json({ error: 'Valid board ID and pin ID are required.' });
  }

  const db = getDb();
  const board = db.prepare('SELECT * FROM boards WHERE id = ?').get(boardId);
  if (!board) {
    return res.status(404).json({ error: 'Board not found.' });
  }
  if (board.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only modify your own boards.' });
  }

  db.prepare('DELETE FROM board_pins WHERE board_id = ? AND pin_id = ?').run(boardId, pinId);
  db.prepare(`UPDATE boards SET updated_at = datetime('now') WHERE id = ?`).run(boardId);

  const pinCount = db.prepare('SELECT COUNT(*) AS count FROM board_pins WHERE board_id = ?').get(boardId).count;
  return res.json({ ok: true, boardId, pinId, pinCount });
});

module.exports = {
  router,
  hydrateBoards,
};
