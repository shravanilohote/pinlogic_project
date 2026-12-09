const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const os = require('os');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pinlogic-test-'));
process.env.DB_PATH = path.join(tempDir, 'test.db');
process.env.UPLOAD_DIR = path.join(tempDir, 'uploads');
process.env.JWT_SECRET = 'test-secret-key-at-least-32-characters-long';
process.env.SEED_ENABLED = 'true';

const { createApp } = require('../backend/server');

let server;
let baseUrl;

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  if (!raw) return '';
  return raw.split(';')[0];
}

test.before(async () => {
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {
    // Ignore Windows file handle cleanup delay on SQLite temp files.
  }
});

test('Health check & seeded explore categories work', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.app, 'PINLOGIC');

  const catsRes = await fetch(`${baseUrl}/api/pins/categories`);
  assert.equal(catsRes.status, 200);
  const cats = await catsRes.json();
  assert.equal(cats.categories.length, 9);
  assert.ok(cats.categories.every((c) => c.count >= 2));
});

test('Full end-to-end flow: signup, login, logout, create/edit/delete pin, like, boards, profile', async () => {
  // 1. Signup validation & creation
  const badSignup = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'a', email: 'bad', password: '123' }),
  });
  assert.equal(badSignup.status, 400);

  const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'shravani_dev',
      email: 'shravani@pinlogic.app',
      password: 'Password123',
    }),
  });
  assert.equal(signupRes.status, 201);
  const signupData = await signupRes.json();
  assert.equal(signupData.user.username, 'shravani_dev');
  let cookie = extractCookie(signupRes);
  assert.ok(cookie.includes('pinlogic_token='));

  // 2. Logout & verify /api/auth/me returns 401
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  assert.equal(logoutRes.status, 200);

  const unauthMe = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(unauthMe.status, 401);

  // 3. Login with username or email
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'shravani_dev', password: 'Password123' }),
  });
  assert.equal(loginRes.status, 200);
  cookie = extractCookie(loginRes);

  const meRes = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookie },
  });
  assert.equal(meRes.status, 200);

  // 4. Create Pin with image upload
  const pngBuffer = Buffer.from(TINY_PNG_BASE64, 'base64');
  const form = new FormData();
  form.append('title', 'Glassmorphism Desk Setup');
  form.append('description', 'Clean studio setup with warm lighting');
  form.append('category', 'Technology');
  form.append('tags', 'workspace, minimal, setup');
  form.append('image', new Blob([pngBuffer], { type: 'image/png' }), 'desk.png');

  const createPinRes = await fetch(`${baseUrl}/api/pins`, {
    method: 'POST',
    headers: { Cookie: cookie },
    body: form,
  });
  assert.equal(createPinRes.status, 201);
  const createdPin = (await createPinRes.json()).pin;
  assert.equal(createdPin.title, 'Glassmorphism Desk Setup');
  assert.equal(createdPin.category, 'Technology');
  assert.ok(createdPin.image_url.startsWith('/uploads/pins/'));

  // 5. Search & category filter find the new pin
  const searchRes = await fetch(`${baseUrl}/api/pins?category=Technology&q=Glassmorphism`);
  assert.equal(searchRes.status, 200);
  const searchData = await searchRes.json();
  assert.ok(searchData.pins.some((p) => p.id === createdPin.id));

  // 6. Like toggle
  const like1 = await fetch(`${baseUrl}/api/pins/${createdPin.id}/like`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  assert.equal(like1.status, 200);
  assert.deepEqual(await like1.json(), { liked: true, likeCount: 1 });

  const like2 = await fetch(`${baseUrl}/api/pins/${createdPin.id}/like`, {
    method: 'POST',
    headers: { Cookie: cookie },
  });
  assert.deepEqual(await like2.json(), { liked: false, likeCount: 0 });

  // 7. Create Board, Save Pin, View Board, Edit Board, Remove Pin
  const createBoardRes = await fetch(`${baseUrl}/api/boards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ name: 'Dream Desk', description: 'Hardware & workspace inspo' }),
  });
  assert.equal(createBoardRes.status, 201);
  const board = (await createBoardRes.json()).board;

  const saveRes = await fetch(`${baseUrl}/api/boards/${board.id}/pins`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ pinId: createdPin.id }),
  });
  assert.equal(saveRes.status, 201);

  const boardDetailRes = await fetch(`${baseUrl}/api/boards/${board.id}`, {
    headers: { Cookie: cookie },
  });
  const boardDetail = await boardDetailRes.json();
  assert.equal(boardDetail.pins.length, 1);
  assert.equal(boardDetail.pins[0].id, createdPin.id);

  const editBoardRes = await fetch(`${baseUrl}/api/boards/${board.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ name: 'Dream Workspace', description: 'Updated desc' }),
  });
  assert.equal(editBoardRes.status, 200);
  assert.equal((await editBoardRes.json()).board.name, 'Dream Workspace');

  // 8. Edit Pin
  const editPinForm = new FormData();
  editPinForm.append('title', 'Updated Desk Setup');
  editPinForm.append('category', 'Interior Design');
  const editPinRes = await fetch(`${baseUrl}/api/pins/${createdPin.id}`, {
    method: 'PUT',
    headers: { Cookie: cookie },
    body: editPinForm,
  });
  assert.equal(editPinRes.status, 200);
  assert.equal((await editPinRes.json()).pin.title, 'Updated Desk Setup');

  // 9. Edit Profile & Avatar upload
  const profileForm = new FormData();
  profileForm.append('username', 'shravani_design');
  profileForm.append('bio', 'Building PINLOGIC collections');
  profileForm.append('avatar', new Blob([pngBuffer], { type: 'image/png' }), 'avatar.png');

  const updateProfileRes = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: { Cookie: cookie },
    body: profileForm,
  });
  assert.equal(updateProfileRes.status, 200);
  const updatedProfile = await updateProfileRes.json();
  assert.equal(updatedProfile.user.username, 'shravani_design');
  assert.ok(updatedProfile.user.avatar_url.startsWith('/uploads/avatars/'));
  cookie = extractCookie(updateProfileRes) || cookie;

  const getProfileRes = await fetch(`${baseUrl}/api/profile`, {
    headers: { Cookie: cookie },
  });
  assert.equal(getProfileRes.status, 200);
  const profilePayload = await getProfileRes.json();
  assert.equal(profilePayload.stats.createdCount, 1);
  assert.equal(profilePayload.stats.savedCount, 1);
  assert.equal(profilePayload.stats.boardsCount, 1);

  // 10. Remove pin from board, delete board, delete pin
  const removePinRes = await fetch(`${baseUrl}/api/boards/${board.id}/pins/${createdPin.id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
  assert.equal(removePinRes.status, 200);

  const deleteBoardRes = await fetch(`${baseUrl}/api/boards/${board.id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
  assert.equal(deleteBoardRes.status, 200);

  const deletePinRes = await fetch(`${baseUrl}/api/pins/${createdPin.id}`, {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
  assert.equal(deletePinRes.status, 200);
});

test('Follow, Unfollow, Following Feed, and Notifications flow', async () => {
  // Sign up second user
  const user2Res = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'follower_jane',
      email: 'jane@pinlogic.app',
      password: 'Password123',
    }),
  });
  assert.equal(user2Res.status, 201);
  const cookie2 = extractCookie(user2Res);

  // Follow seeded creator id 1 (maya_studio)
  const followRes = await fetch(`${baseUrl}/api/follow/1`, {
    method: 'POST',
    headers: { Cookie: cookie2 },
  });
  assert.equal(followRes.status, 200);
  const followData = await followRes.json();
  assert.equal(followData.following, true);

  // Following feed returns pins created by user 1
  const feedRes = await fetch(`${baseUrl}/api/pins?feed=following`, {
    headers: { Cookie: cookie2 },
  });
  assert.equal(feedRes.status, 200);
  const feedData = await feedRes.json();
  assert.ok(feedData.pins.length > 0);
  assert.ok(feedData.pins.every((p) => p.creator.id === 1));

  // Like pin 1 as jane -> triggers notification for maya_studio
  const likeRes = await fetch(`${baseUrl}/api/pins/1/like`, {
    method: 'POST',
    headers: { Cookie: cookie2 },
  });
  assert.equal(likeRes.status, 200);

  // Log in as maya_studio and verify notifications received
  const mayaLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'maya_studio', password: 'Pinlogic@123' }),
  });
  assert.equal(mayaLogin.status, 200);
  const mayaCookie = extractCookie(mayaLogin);

  const notifRes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Cookie: mayaCookie },
  });
  assert.equal(notifRes.status, 200);
  const notifData = await notifRes.json();
  assert.ok(notifData.unreadCount >= 2);
  assert.ok(notifData.notifications.some((n) => n.type === 'follow' && n.actor.username === 'follower_jane'));
  assert.ok(notifData.notifications.some((n) => n.type === 'like' && n.actor.username === 'follower_jane'));

  // Mark all read
  const readAllRes = await fetch(`${baseUrl}/api/notifications/read-all`, {
    method: 'POST',
    headers: { Cookie: mayaCookie },
  });
  assert.equal(readAllRes.status, 200);
  assert.equal((await readAllRes.json()).unreadCount, 0);

  // Unfollow
  const unfollowRes = await fetch(`${baseUrl}/api/follow/1`, {
    method: 'POST',
    headers: { Cookie: cookie2 },
  });
  assert.equal(unfollowRes.status, 200);
  assert.equal((await unfollowRes.json()).following, false);
});
