const { getDb } = require('./database');

function normalizeTags(rawTags) {
  if (!rawTags) return '';
  return String(rawTags)
    .split(',')
    .map((t) => t.trim().replace(/^#/, ''))
    .filter(Boolean)
    .slice(0, 12)
    .join(', ');
}

function parseTagsList(rawTags) {
  if (!rawTags) return [];
  return String(rawTags)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

function enrichPins(rows, currentUserId = null) {
  if (!rows || rows.length === 0) return [];
  const db = getDb();
  const pinIds = rows.map((r) => r.id);
  const placeholders = pinIds.map(() => '?').join(',');

  const likeCounts = new Map();
  const countRows = db
    .prepare(`SELECT pin_id, COUNT(*) AS cnt FROM pin_likes WHERE pin_id IN (${placeholders}) GROUP BY pin_id`)
    .all(...pinIds);
  for (const row of countRows) {
    likeCounts.set(row.pin_id, row.cnt);
  }

  const likedSet = new Set();
  const savedBoardsMap = new Map();
  const followingUserIds = new Set();

  if (currentUserId) {
    const userLikeRows = db
      .prepare(`SELECT pin_id FROM pin_likes WHERE user_id = ? AND pin_id IN (${placeholders})`)
      .all(currentUserId, ...pinIds);
    for (const row of userLikeRows) {
      likedSet.add(row.pin_id);
    }

    const userSavedRows = db
      .prepare(`
        SELECT bp.pin_id, bp.board_id
        FROM board_pins bp
        JOIN boards b ON b.id = bp.board_id
        WHERE b.user_id = ? AND bp.pin_id IN (${placeholders})
      `)
      .all(currentUserId, ...pinIds);
    for (const row of userSavedRows) {
      if (!savedBoardsMap.has(row.pin_id)) {
        savedBoardsMap.set(row.pin_id, []);
      }
      savedBoardsMap.get(row.pin_id).push(row.board_id);
    }

    const creatorIds = [...new Set(rows.map((r) => r.user_id))];
    const creatorPlaceholders = creatorIds.map(() => '?').join(',');
    const followRows = db
      .prepare(`SELECT following_id FROM follows WHERE follower_id = ? AND following_id IN (${creatorPlaceholders})`)
      .all(currentUserId, ...creatorIds);
    for (const row of followRows) {
      followingUserIds.add(row.following_id);
    }
  }

  return rows.map((row) => {
    const savedBoardIds = savedBoardsMap.get(row.id) || [];
    return {
      id: row.id,
      user_id: row.user_id,
      title: row.title,
      description: row.description,
      category: row.category,
      tags: row.tags,
      tagsList: parseTagsList(row.tags),
      image_url: row.image_url,
      created_at: row.created_at,
      updated_at: row.updated_at,
      likeCount: likeCounts.get(row.id) || 0,
      isLiked: likedSet.has(row.id),
      isSaved: savedBoardIds.length > 0,
      savedBoardIds,
      isOwner: Boolean(currentUserId && row.user_id === currentUserId),
      creator: {
        id: row.user_id,
        username: row.creator_username,
        avatar_url: row.creator_avatar || null,
        isFollowing: followingUserIds.has(row.user_id),
      },
    };
  });
}

function getHydratedPinById(pinId, currentUserId = null) {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT p.*, u.username AS creator_username, u.avatar_url AS creator_avatar
      FROM pins p
      JOIN users u ON u.id = p.user_id
      WHERE p.id = ?
    `)
    .get(pinId);

  if (!row) return null;
  return enrichPins([row], currentUserId)[0];
}

module.exports = {
  normalizeTags,
  parseTagsList,
  enrichPins,
  getHydratedPinById,
};
