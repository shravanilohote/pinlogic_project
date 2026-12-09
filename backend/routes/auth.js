const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db/database');
const {
  signToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
} = require('../middleware/auth');

const router = express.Router();

const USERNAME_RE = /^[a-zA-Z0-9._]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    bio: user.bio || '',
    avatar_url: user.avatar_url || null,
    created_at: user.created_at,
  };
}

router.post('/signup', (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!USERNAME_RE.test(username)) {
    return res.status(400).json({
      error: 'Username must be 3-30 characters using letters, numbers, dots, or underscores.',
    });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const db = getDb();
  const existingUsername = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
  if (existingUsername) {
    return res.status(409).json({ error: 'That username is already taken.' });
  }

  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingEmail) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (username, email, password_hash, bio)
    VALUES (?, ?, ?, ?)
  `).run(username, email, passwordHash, 'Exploring creative ideas on PINLOGIC.');

  const user = db.prepare(`
    SELECT id, username, email, bio, avatar_url, created_at
    FROM users
    WHERE id = ?
  `).get(Number(result.lastInsertRowid));

  const token = signToken(user);
  setAuthCookie(res, token);

  return res.status(201).json({
    user: formatPublicUser(user),
    token,
  });
});

router.post('/login', (req, res) => {
  const identifier = String(
    req.body.identifier || req.body.usernameOrEmail || req.body.email || req.body.username || ''
  ).trim();
  const password = String(req.body.password || '');

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Please enter your username/email and password.' });
  }

  const db = getDb();
  const user = db.prepare(`
    SELECT id, username, email, password_hash, bio, avatar_url, created_at
    FROM users
    WHERE username = ? OR email = ?
    LIMIT 1
  `).get(identifier, identifier.toLowerCase());

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid username/email or password.' });
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  return res.json({
    user: formatPublicUser(user),
    token,
  });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true, message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, (req, res) => {
  const db = getDb();
  const counts = db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM pins WHERE user_id = ?) AS pinsCount,
      (SELECT COUNT(*) FROM boards WHERE user_id = ?) AS boardsCount,
      (SELECT COUNT(DISTINCT bp.pin_id)
       FROM board_pins bp
       JOIN boards b ON b.id = bp.board_id
       WHERE b.user_id = ?) AS savedCount,
      (SELECT COUNT(*) FROM follows WHERE following_id = ?) AS followersCount,
      (SELECT COUNT(*) FROM follows WHERE follower_id = ?) AS followingCount,
      (SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = 0) AS unreadNotifications
  `).get(req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id);

  return res.json({
    user: {
      ...formatPublicUser(req.user),
      stats: counts,
    },
  });
});

module.exports = router;
