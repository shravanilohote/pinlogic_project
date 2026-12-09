const express = require('express');
const { getDb } = require('../db/database');
const { CATEGORIES } = require('../config/env');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { uploadPinImage, deleteUploadedFile } = require('../middleware/upload');
const { normalizeTags, enrichPins, getHydratedPinById } = require('../db/pinQueries');
const { createNotification } = require('./follow');

const router = express.Router();

function resolveCategory(input) {
  const raw = String(input || '').trim().toLowerCase();
  return CATEGORIES.find((c) => c.toLowerCase() === raw) || null;
}

router.get('/categories', (_req, res) => {
  const db = getDb();
  const counts = db.prepare(`
    SELECT category, COUNT(*) AS count
    FROM pins
    GROUP BY category
  `).all();
  const countMap = new Map(counts.map((c) => [c.category, c.count]));
  return res.json({
    categories: CATEGORIES.map((name) => ({
      name,
      count: countMap.get(name) || 0,
    })),
  });
});

router.get('/suggest', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({
      suggestions: CATEGORIES.slice(0, 6).map((name) => ({
        type: 'category',
        label: name,
        value: name,
      })),
    });
  }

  const db = getDb();
  const likePattern = `%${q}%`;
  const suggestions = [];
  const seen = new Set();

  for (const cat of CATEGORIES) {
    if (cat.toLowerCase().includes(q.toLowerCase())) {
      suggestions.push({ type: 'category', label: cat, value: cat });
      seen.add(`cat:${cat.toLowerCase()}`);
    }
  }

  const pinMatches = db.prepare(`
    SELECT id, title, category, tags
    FROM pins
    WHERE title LIKE ? OR tags LIKE ?
    ORDER BY created_at DESC
    LIMIT 6
  `).all(likePattern, likePattern);

  for (const pin of pinMatches) {
    const key = `pin:${pin.title.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      suggestions.push({ type: 'pin', label: pin.title, value: pin.title, pinId: pin.id, category: pin.category });
    }
  }

  const userMatches = db.prepare(`
    SELECT id, username
    FROM users
    WHERE username LIKE ?
    LIMIT 3
  `).all(likePattern);

  for (const user of userMatches) {
    suggestions.push({ type: 'creator', label: `@${user.username}`, value: user.username, userId: user.id });
  }

  return res.json({ suggestions: suggestions.slice(0, 8) });
});

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const categoryParam = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim();
  const sort = String(req.query.sort || 'latest').trim().toLowerCase();
  const feed = String(req.query.feed || '').trim().toLowerCase();
  const userIdParam = req.query.userId ? Number(req.query.userId) : null;

  const where = [];
  const params = [];

  if (feed === 'following') {
    if (!req.user) {
      return res.json({ pins: [], total: 0, categories: CATEGORIES });
    }
    where.push('p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)');
    params.push(req.user.id);
  }

  if (categoryParam && categoryParam.toLowerCase() !== 'all') {
    const validCategory = resolveCategory(categoryParam);
    if (!validCategory) {
      return res.json({ pins: [], total: 0, categories: CATEGORIES });
    }
    where.push('p.category = ?');
    params.push(validCategory);
  }

  if (userIdParam && Number.isInteger(userIdParam)) {
    where.push('p.user_id = ?');
    params.push(userIdParam);
  }

  if (q) {
    const pattern = `%${q}%`;
    where.push('(p.title LIKE ? OR p.description LIKE ? OR p.tags LIKE ? OR p.category LIKE ? OR u.username LIKE ?)');
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const orderClause =
    sort === 'popular'
      ? 'ORDER BY (SELECT COUNT(*) FROM pin_likes pl WHERE pl.pin_id = p.id) DESC, p.created_at DESC, p.id DESC'
      : 'ORDER BY p.created_at DESC, p.id DESC';

  const rows = db.prepare(`
    SELECT p.*, u.username AS creator_username, u.avatar_url AS creator_avatar
    FROM pins p
    JOIN users u ON u.id = p.user_id
    ${whereClause}
    ${orderClause}
  `).all(...params);

  const pins = enrichPins(rows, req.user ? req.user.id : null);
  return res.json({
    pins,
    total: pins.length,
    categories: CATEGORIES,
  });
});

router.get('/:id', optionalAuth, (req, res) => {
  const pinId = Number(req.params.id);
  if (!Number.isInteger(pinId) || pinId <= 0) {
    return res.status(400).json({ error: 'Invalid pin ID.' });
  }

  const pin = getHydratedPinById(pinId, req.user ? req.user.id : null);
  if (!pin) {
    return res.status(404).json({ error: 'Pin not found.' });
  }

  const db = getDb();
  const relatedRows = db.prepare(`
    SELECT p.*, u.username AS creator_username, u.avatar_url AS creator_avatar
    FROM pins p
    JOIN users u ON u.id = p.user_id
    WHERE p.id != ? AND p.category = ?
    ORDER BY p.created_at DESC
    LIMIT 8
  `).all(pinId, pin.category);

  return res.json({
    pin,
    relatedPins: enrichPins(relatedRows, req.user ? req.user.id : null),
  });
});

router.post('/', requireAuth, uploadPinImage.single('image'), (req, res) => {
  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const category = resolveCategory(req.body.category);
  const tags = normalizeTags(req.body.tags);

  if (!req.file) {
    return res.status(400).json({ error: 'Please select an image to upload for your Pin.' });
  }
  if (!title || title.length > 120) {
    deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(400).json({ error: 'Pin title is required and must be 120 characters or fewer.' });
  }
  if (!category) {
    deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(400).json({ error: 'Please choose a valid category.' });
  }

  const imageUrl = `/uploads/pins/${req.file.filename}`;
  const db = getDb();

  const result = db.prepare(`
    INSERT INTO pins (user_id, title, description, category, tags, image_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.id, title, description, category, tags, imageUrl);

  const pin = getHydratedPinById(Number(result.lastInsertRowid), req.user.id);
  return res.status(201).json({ pin });
});

router.put('/:id', requireAuth, uploadPinImage.single('image'), (req, res) => {
  const pinId = Number(req.params.id);
  if (!Number.isInteger(pinId) || pinId <= 0) {
    if (req.file) deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(400).json({ error: 'Invalid pin ID.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM pins WHERE id = ?').get(pinId);
  if (!existing) {
    if (req.file) deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(404).json({ error: 'Pin not found.' });
  }
  if (existing.user_id !== req.user.id) {
    if (req.file) deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(403).json({ error: 'You can only edit your own pins.' });
  }

  const title = req.body.title !== undefined ? String(req.body.title).trim() : existing.title;
  const description = req.body.description !== undefined ? String(req.body.description).trim() : existing.description;
  const category = req.body.category !== undefined ? resolveCategory(req.body.category) : existing.category;
  const tags = req.body.tags !== undefined ? normalizeTags(req.body.tags) : existing.tags;

  if (!title || title.length > 120) {
    if (req.file) deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(400).json({ error: 'Pin title is required and must be 120 characters or fewer.' });
  }
  if (!category) {
    if (req.file) deleteUploadedFile(`/uploads/pins/${req.file.filename}`);
    return res.status(400).json({ error: 'Please choose a valid category.' });
  }

  let nextImageUrl = existing.image_url;
  if (req.file) {
    nextImageUrl = `/uploads/pins/${req.file.filename}`;
    deleteUploadedFile(existing.image_url);
  }

  db.prepare(`
    UPDATE pins
    SET title = ?, description = ?, category = ?, tags = ?, image_url = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(title, description, category, tags, nextImageUrl, pinId);

  const updated = getHydratedPinById(pinId, req.user.id);
  return res.json({ pin: updated });
});

router.delete('/:id', requireAuth, (req, res) => {
  const pinId = Number(req.params.id);
  if (!Number.isInteger(pinId) || pinId <= 0) {
    return res.status(400).json({ error: 'Invalid pin ID.' });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM pins WHERE id = ?').get(pinId);
  if (!existing) {
    return res.status(404).json({ error: 'Pin not found.' });
  }
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own pins.' });
  }

  db.prepare('DELETE FROM pins WHERE id = ?').run(pinId);
  deleteUploadedFile(existing.image_url);

  return res.json({ ok: true, deletedId: pinId });
});

router.post('/:id/like', requireAuth, (req, res) => {
  const pinId = Number(req.params.id);
  if (!Number.isInteger(pinId) || pinId <= 0) {
    return res.status(400).json({ error: 'Invalid pin ID.' });
  }

  const db = getDb();
  const pin = db.prepare('SELECT id, user_id, title FROM pins WHERE id = ?').get(pinId);
  if (!pin) {
    return res.status(404).json({ error: 'Pin not found.' });
  }

  const existingLike = db
    .prepare('SELECT 1 FROM pin_likes WHERE user_id = ? AND pin_id = ?')
    .get(req.user.id, pinId);

  let liked = false;
  if (existingLike) {
    db.prepare('DELETE FROM pin_likes WHERE user_id = ? AND pin_id = ?').run(req.user.id, pinId);
    liked = false;
  } else {
    db.prepare('INSERT INTO pin_likes (user_id, pin_id) VALUES (?, ?)').run(req.user.id, pinId);
    liked = true;
    createNotification({
      userId: pin.user_id,
      actorId: req.user.id,
      type: 'like',
      pinId: pin.id,
      message: `@${req.user.username} liked your pin "${pin.title}"`,
    });
  }

  const likeCount = db.prepare('SELECT COUNT(*) AS count FROM pin_likes WHERE pin_id = ?').get(pinId).count;
  return res.json({ liked, likeCount });
});

module.exports = router;
