const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const filter = String(req.query.filter || 'all').toLowerCase();
  const whereRead = filter === 'unread' ? 'AND n.is_read = 0' : '';

  const rows = db.prepare(`
    SELECT
      n.*,
      actor.username AS actor_username,
      actor.avatar_url AS actor_avatar,
      p.title AS pin_title,
      p.image_url AS pin_image_url,
      EXISTS(SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = n.actor_id) AS actor_is_following
    FROM notifications n
    JOIN users actor ON actor.id = n.actor_id
    LEFT JOIN pins p ON p.id = n.pin_id
    WHERE n.user_id = ? ${whereRead}
    ORDER BY n.created_at DESC, n.id DESC
    LIMIT 60
  `).all(req.user.id, req.user.id);

  const unreadCount = db.prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user.id).count;

  return res.json({
    unreadCount,
    notifications: rows.map((r) => ({
      id: r.id,
      type: r.type,
      message: r.message,
      isRead: Boolean(r.is_read),
      created_at: r.created_at,
      pin_id: r.pin_id,
      board_id: r.board_id,
      actor: {
        id: r.actor_id,
        username: r.actor_username,
        avatar_url: r.actor_avatar || null,
        isFollowing: Boolean(r.actor_is_following),
      },
      pin: r.pin_id
        ? {
            id: r.pin_id,
            title: r.pin_title,
            image_url: r.pin_image_url,
          }
        : null,
    })),
  });
});

router.get('/unread-count', requireAuth, (req, res) => {
  const db = getDb();
  const unreadCount = db
    .prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user.id).count;
  return res.json({ unreadCount });
});

router.post('/read-all', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0').run(req.user.id);
  return res.json({ ok: true, unreadCount: 0 });
});

router.post('/:id/read', requireAuth, (req, res) => {
  const notifId = Number(req.params.id);
  if (!Number.isInteger(notifId) || notifId <= 0) {
    return res.status(400).json({ error: 'Invalid notification ID.' });
  }
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(notifId, req.user.id);
  const unreadCount = db
    .prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user.id).count;
  return res.json({ ok: true, unreadCount });
});

router.delete('/:id', requireAuth, (req, res) => {
  const notifId = Number(req.params.id);
  if (!Number.isInteger(notifId) || notifId <= 0) {
    return res.status(400).json({ error: 'Invalid notification ID.' });
  }
  const db = getDb();
  db.prepare('DELETE FROM notifications WHERE id = ? AND user_id = ?').run(notifId, req.user.id);
  const unreadCount = db
    .prepare('SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0')
    .get(req.user.id).count;
  return res.json({ ok: true, unreadCount });
});

module.exports = router;
