const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth, optionalAuth, signToken, setAuthCookie } = require('../middleware/auth');
const { uploadAvatarImage, deleteUploadedFile } = require('../middleware/upload');
const { enrichPins } = require('../db/pinQueries');
const { hydrateBoards } = require('./boards');

const router = express.Router();

const USERNAME_RE = /^[a-zA-Z0-9._]{3,30}$/;

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  let targetUser = null;

  if (req.query.username) {
    targetUser = db.prepare(`
      SELECT id, username, email, bio, avatar_url, created_at
      FROM users
      WHERE username = ?
    `).get(String(req.query.username).trim());
  } else if (req.query.userId) {
    const id = Number(req.query.userId);
    if (Number.isInteger(id)) {
      targetUser = db.prepare(`
        SELECT id, username, email, bio, avatar_url, created_at
        FROM users
        WHERE id = ?
      `).get(id);
    }
  } else if (req.user) {
    targetUser = req.user;
  } else {
    return res.status(401).json({ error: 'Authentication required to view your profile.' });
  }

  if (!targetUser) {
    return res.status(404).json({ error: 'User profile not found.' });
  }

  const isOwner = Boolean(req.user && req.user.id === targetUser.id);
  const viewerId = req.user ? req.user.id : null;

  const createdRows = db.prepare(`
    SELECT p.*, u.username AS creator_username, u.avatar_url AS creator_avatar
    FROM pins p
    JOIN users u ON u.id = p.user_id
    WHERE p.user_id = ?
    ORDER BY p.created_at DESC, p.id DESC
  `).all(targetUser.id);

  const savedRows = db.prepare(`
    SELECT p.*, u.username AS creator_username, u.avatar_url AS creator_avatar, MAX(bp.saved_at) AS latest_save
    FROM board_pins bp
    JOIN boards b ON b.id = bp.board_id
    JOIN pins p ON p.id = bp.pin_id
    JOIN users u ON u.id = p.user_id
    WHERE b.user_id = ?
    GROUP BY p.id
    ORDER BY latest_save DESC
  `).all(targetUser.id);

  const boardRows = db.prepare(`
    SELECT b.*, u.username AS owner_username
    FROM boards b
    JOIN users u ON u.id = b.user_id
    WHERE b.user_id = ?
    ORDER BY b.updated_at DESC, b.id DESC
  `).all(targetUser.id);

  const createdPins = enrichPins(createdRows, viewerId);
  const savedPins = enrichPins(savedRows, viewerId);
  const boards = hydrateBoards(boardRows);

  const followersCount = db.prepare('SELECT COUNT(*) AS count FROM follows WHERE following_id = ?').get(targetUser.id).count;
  const followingCount = db.prepare('SELECT COUNT(*) AS count FROM follows WHERE follower_id = ?').get(targetUser.id).count;
  const isFollowing = Boolean(
    viewerId &&
      viewerId !== targetUser.id &&
      db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, targetUser.id)
  );

  return res.json({
    profile: {
      id: targetUser.id,
      username: targetUser.username,
      email: isOwner ? targetUser.email : undefined,
      bio: targetUser.bio || '',
      avatar_url: targetUser.avatar_url || null,
      created_at: targetUser.created_at,
    },
    isOwner,
    isFollowing,
    stats: {
      createdCount: createdPins.length,
      savedCount: savedPins.length,
      boardsCount: boards.length,
      followersCount,
      followingCount,
    },
    createdPins,
    savedPins,
    boards,
  });
});

router.put('/', requireAuth, uploadAvatarImage.single('avatar'), (req, res) => {
  const db = getDb();
  const nextUsername = req.body.username !== undefined
    ? String(req.body.username).trim()
    : req.user.username;
  const nextBio = req.body.bio !== undefined
    ? String(req.body.bio).trim()
    : req.user.bio;
  const removeAvatar = String(req.body.removeAvatar || '').toLowerCase() === 'true';

  if (!USERNAME_RE.test(nextUsername)) {
    if (req.file) deleteUploadedFile(`/uploads/avatars/${req.file.filename}`);
    return res.status(400).json({
      error: 'Username must be 3-30 characters using letters, numbers, dots, or underscores.',
    });
  }
  if (nextBio.length > 300) {
    if (req.file) deleteUploadedFile(`/uploads/avatars/${req.file.filename}`);
    return res.status(400).json({ error: 'Bio must be 300 characters or fewer.' });
  }

  const conflict = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(nextUsername, req.user.id);
  if (conflict) {
    if (req.file) deleteUploadedFile(`/uploads/avatars/${req.file.filename}`);
    return res.status(409).json({ error: 'That username is already taken.' });
  }

  let nextAvatarUrl = req.user.avatar_url;
  if (req.file) {
    nextAvatarUrl = `/uploads/avatars/${req.file.filename}`;
    deleteUploadedFile(req.user.avatar_url);
  } else if (removeAvatar) {
    deleteUploadedFile(req.user.avatar_url);
    nextAvatarUrl = null;
  }

  db.prepare(`
    UPDATE users
    SET username = ?, bio = ?, avatar_url = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextUsername, nextBio, nextAvatarUrl, req.user.id);

  const updated = db.prepare(`
    SELECT id, username, email, bio, avatar_url, created_at
    FROM users
    WHERE id = ?
  `).get(req.user.id);

  const token = signToken(updated);
  setAuthCookie(res, token);

  return res.json({
    user: updated,
    token,
  });
});

module.exports = router;
