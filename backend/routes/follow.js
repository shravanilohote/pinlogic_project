const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

function createNotification({ userId, actorId, type, pinId = null, boardId = null, message }) {
  if (!userId || !actorId || userId === actorId) return;
  const db = getDb();
  const existingUnread = db.prepare(`
    SELECT id FROM notifications
    WHERE user_id = ? AND actor_id = ? AND type = ? AND COALESCE(pin_id, 0) = COALESCE(?, 0) AND is_read = 0
    LIMIT 1
  `).get(userId, actorId, type, pinId);

  if (existingUnread) return;

  db.prepare(`
    INSERT INTO notifications (user_id, actor_id, type, pin_id, board_id, message)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, actorId, type, pinId, boardId, message);
}

router.get('/suggestions', optionalAuth, (req, res) => {
  const db = getDb();
  const viewerId = req.user ? req.user.id : 0;

  const rows = db.prepare(`
    SELECT
      u.id,
      u.username,
      u.bio,
      u.avatar_url,
      (SELECT COUNT(*) FROM pins p WHERE p.user_id = u.id) AS pinsCount,
      (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS followersCount,
      EXISTS(SELECT 1 FROM follows f2 WHERE f2.follower_id = ? AND f2.following_id = u.id) AS isFollowing
    FROM users u
    WHERE u.id != ?
    ORDER BY isFollowing ASC, followersCount DESC, pinsCount DESC, u.id ASC
    LIMIT 12
  `).all(viewerId, viewerId);

  return res.json({
    users: rows.map((u) => ({
      id: u.id,
      username: u.username,
      bio: u.bio || '',
      avatar_url: u.avatar_url || null,
      pinsCount: u.pinsCount,
      followersCount: u.followersCount,
      isFollowing: Boolean(u.isFollowing),
    })),
  });
});

router.get('/:userId/list', optionalAuth, (req, res) => {
  const targetUserId = Number(req.params.userId);
  const type = String(req.query.type || 'followers').toLowerCase();
  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }

  const db = getDb();
  const viewerId = req.user ? req.user.id : 0;

  const query =
    type === 'following'
      ? `
        SELECT
          u.id, u.username, u.bio, u.avatar_url,
          EXISTS(SELECT 1 FROM follows f2 WHERE f2.follower_id = ? AND f2.following_id = u.id) AS isFollowing
        FROM follows f
        JOIN users u ON u.id = f.following_id
        WHERE f.follower_id = ?
        ORDER BY f.created_at DESC
      `
      : `
        SELECT
          u.id, u.username, u.bio, u.avatar_url,
          EXISTS(SELECT 1 FROM follows f2 WHERE f2.follower_id = ? AND f2.following_id = u.id) AS isFollowing
        FROM follows f
        JOIN users u ON u.id = f.follower_id
        WHERE f.following_id = ?
        ORDER BY f.created_at DESC
      `;

  const rows = db.prepare(query).all(viewerId, targetUserId);
  return res.json({
    users: rows.map((u) => ({
      id: u.id,
      username: u.username,
      bio: u.bio || '',
      avatar_url: u.avatar_url || null,
      isFollowing: Boolean(u.isFollowing),
      isSelf: Boolean(viewerId && u.id === viewerId),
    })),
  });
});

router.post('/:userId', requireAuth, (req, res) => {
  const targetUserId = Number(req.params.userId);
  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }
  if (targetUserId === req.user.id) {
    return res.status(400).json({ error: 'You cannot follow yourself.' });
  }

  const db = getDb();
  const target = db.prepare('SELECT id, username FROM users WHERE id = ?').get(targetUserId);
  if (!target) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const existing = db
    .prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user.id, targetUserId);

  let following = false;
  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(req.user.id, targetUserId);
    following = false;
  } else {
    db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(req.user.id, targetUserId);
    following = true;
    createNotification({
      userId: targetUserId,
      actorId: req.user.id,
      type: 'follow',
      message: `@${req.user.username} started following you`,
    });
  }

  const followersCount = db.prepare('SELECT COUNT(*) AS count FROM follows WHERE following_id = ?').get(targetUserId).count;
  const followingCount = db.prepare('SELECT COUNT(*) AS count FROM follows WHERE follower_id = ?').get(targetUserId).count;

  return res.json({
    following,
    followersCount,
    followingCount,
  });
});

module.exports = {
  router,
  createNotification,
};
