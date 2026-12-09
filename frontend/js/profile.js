document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const queryUserId = params.get('userId');
  const queryUsername = params.get('username');

  const viewingSpecificUser = Boolean(queryUserId || queryUsername);
  const currentUser = await Pinlogic.loadCurrentUser({ requireAuth: !viewingSpecificUser });
  if (!viewingSpecificUser && !currentUser) return;

  Pinlogic.renderShell({
    activeNav: 'profile',
    subtitle: 'Creator Profile',
  });

  const avatarLg = document.getElementById('profileAvatarLarge');
  const usernameEl = document.getElementById('profileUsername');
  const bioEl = document.getElementById('profileBio');
  const statCreated = document.getElementById('statCreated');
  const statSaved = document.getElementById('statSaved');
  const statBoards = document.getElementById('statBoards');
  const statFollowers = document.getElementById('statFollowers');
  const statFollowing = document.getElementById('statFollowing');
  const profileFollowBtn = document.getElementById('profileFollowBtn');
  const ownerActions = document.getElementById('profileOwnerActions');
  const discoverSection = document.getElementById('discoverCreatorsSection');
  const creatorsGrid = document.getElementById('creatorsSuggestionsGrid');
  const followListModal = document.getElementById('followListModal');
  const followListTitle = document.getElementById('followListTitle');
  const followListBody = document.getElementById('followListBody');
  const contentHost = document.getElementById('profileContentHost');

  const editModal = document.getElementById('editProfileModal');
  const editForm = document.getElementById('editProfileForm');
  const editAlert = document.getElementById('editProfileAlert');
  const editAvatarPreview = document.getElementById('editAvatarPreview');
  const avatarInput = document.getElementById('avatarFileInput');
  const removeAvatarBtn = document.getElementById('removeAvatarBtn');
  const editUsernameInput = document.getElementById('editUsernameInput');
  const editBioInput = document.getElementById('editBioInput');
  const saveProfileBtn = document.getElementById('saveProfileBtn');

  let activeTab = 'created';
  let profileData = null;
  let pendingAvatarFile = null;
  let removeAvatarFlag = false;

  function renderAvatarInto(el, userObj) {
    if (userObj?.avatar_url) {
      el.innerHTML = `<img src="${Pinlogic.escapeHtml(userObj.avatar_url)}" alt="${Pinlogic.escapeHtml(userObj.username)}" />`;
    } else {
      el.textContent = (userObj?.username || 'P').charAt(0).toUpperCase();
    }
  }

  function renderActiveTab() {
    if (!profileData) return;
    async function loadCreatorSuggestions() {
    try {
      const data = await Pinlogic.api('/api/follow/suggestions');
      const users = data.users || [];
      if (users.length === 0) {
        discoverSection.style.display = 'none';
        return;
      }
      discoverSection.style.display = 'block';
      creatorsGrid.innerHTML = users
        .map(
          (u) => `
          <div class="creator-card glass-panel">
            <a href="/profile.html?userId=${u.id}" style="display:flex;align-items:center;gap:10px;min-width:0;">
              ${Pinlogic.avatarHtml(u)}
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">@${Pinlogic.escapeHtml(u.username)}</div>
                <div class="section-subtitle" style="font-size:0.75rem;">${u.pinsCount} pins &bull; ${u.followersCount} followers</div>
              </div>
            </a>
            <button
              type="button"
              class="btn-pill btn-pill--sm ${u.isFollowing ? 'btn-pill--glass' : 'btn-pill--red'}"
              data-suggest-follow="${u.id}"
            >
              ${u.isFollowing ? 'Following' : 'Follow'}
            </button>
          </div>
        `
        )
        .join('');

      creatorsGrid.querySelectorAll('[data-suggest-follow]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const targetId = Number(btn.dataset.suggestFollow);
          const result = await Pinlogic.toggleFollow(targetId, btn);
          if (result) {
            await loadProfile();
          }
        });
      });
    } catch {
      discoverSection.style.display = 'none';
    }
  }

  async function openFollowList(type) {
    if (!profileData) return;
    followListTitle.textContent = type === 'following' ? 'Following' : 'Followers';
    followListBody.innerHTML = '<p class="section-subtitle">Loading...</p>';
    followListModal.classList.add('open');
    try {
      const data = await Pinlogic.api(`/api/follow/${profileData.profile.id}/list?type=${type}`);
      const list = data.users || [];
      if (list.length === 0) {
        followListBody.innerHTML = `<p class="section-subtitle">No ${type} yet.</p>`;
        return;
      }
      followListBody.innerHTML = list
        .map(
          (u) => `
          <div class="follow-user-row">
            <a href="/profile.html?userId=${u.id}" style="display:flex;align-items:center;gap:10px;min-width:0;">
              ${Pinlogic.avatarHtml(u)}
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.9rem;">@${Pinlogic.escapeHtml(u.username)}</div>
                ${u.bio ? `<div class="section-subtitle" style="font-size:0.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px;">${Pinlogic.escapeHtml(u.bio)}</div>` : ''}
              </div>
            </a>
            ${
              u.isSelf
                ? '<span class="badge-pill">You</span>'
                : `<button type="button" class="btn-pill btn-pill--sm ${u.isFollowing ? 'btn-pill--glass' : 'btn-pill--red'}" data-modal-follow="${u.id}">${u.isFollowing ? 'Following' : 'Follow'}</button>`
            }
          </div>
        `
        )
        .join('');

      followListBody.querySelectorAll('[data-modal-follow]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.modalFollow);
          const result = await Pinlogic.toggleFollow(id, btn);
          if (result) {
            await loadProfile();
          }
        });
      });
    } catch (err) {
      followListBody.innerHTML = `<p class="field-error">${Pinlogic.escapeHtml(err.message)}</p>`;
    }
  }

  profileFollowBtn?.addEventListener('click', async () => {
    if (!profileData) return;
    const result = await Pinlogic.toggleFollow(profileData.profile.id, profileFollowBtn);
    if (result) {
      statFollowers.textContent = result.followersCount;
    }
  });

  document.getElementById('openFollowersBtn')?.addEventListener('click', () => openFollowList('followers'));
  document.getElementById('openFollowingBtn')?.addEventListener('click', () => openFollowList('following'));
  document.getElementById('closeFollowListBtn')?.addEventListener('click', () => followListModal.classList.remove('open'));
  followListModal?.addEventListener('click', (e) => {
    if (e.target === followListModal) followListModal.classList.remove('open');
  });

  document.querySelectorAll('.tab-pill[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });

    if (activeTab === 'created') {
      PinFeed.renderGrid(contentHost, profileData.createdPins, {
        emptyTitle: 'No created pins yet',
        emptySubtitle: profileData.isOwner
          ? 'Upload an image to publish your first pin on PINLOGIC.'
          : 'This creator has not published any pins yet.',
        emptyActionHtml: profileData.isOwner
          ? '<a href="/create.html" class="btn-pill btn-pill--red">+ Create Pin</a>'
          : '',
        onRefresh: loadProfile,
      });
      return;
    }

    if (activeTab === 'saved') {
      PinFeed.renderGrid(contentHost, profileData.savedPins, {
        emptyTitle: 'No saved pins yet',
        emptySubtitle: 'Save pins from Home or Explore into your personal boards.',
        emptyActionHtml: '<a href="/explore.html" class="btn-pill btn-pill--red">Explore Pins</a>',
        onRefresh: loadProfile,
      });
      return;
    }

    const boards = profileData.boards || [];
    if (boards.length === 0) {
      contentHost.className = '';
      contentHost.innerHTML = `
        <div class="empty-state glass-panel">
          <h3 class="section-title">No boards yet</h3>
          <p class="section-subtitle">Create boards to organize your saved visual inspiration.</p>
          ${profileData.isOwner ? '<a href="/boards.html" class="btn-pill btn-pill--red">+ Create Board</a>' : ''}
        </div>
      `;
      return;
    }

    contentHost.className = 'boards-grid';
    contentHost.innerHTML = boards
      .map((board) => {
        const slots = [0, 1, 2, 3]
          .map((idx) => {
            const url = (board.previewImages || [])[idx];
            return `<div class="board-collage-slot">${
              url ? `<img src="${Pinlogic.escapeHtml(url)}" alt="" loading="lazy" />` : ''
            }</div>`;
          })
          .join('');
        return `
          <article class="board-card glass-panel">
            <a href="/board.html?id=${board.id}" class="board-collage">${slots}</a>
            <div class="board-card-body">
              <div>
                <a href="/board.html?id=${board.id}" class="board-card-title" style="display:block;">${Pinlogic.escapeHtml(board.name)}</a>
                <div class="board-card-desc">${board.pinCount} pin${board.pinCount === 1 ? '' : 's'}</div>
              </div>
              <a href="/board.html?id=${board.id}" class="btn-pill btn-pill--glass btn-pill--sm">Open</a>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function loadProfile() {
    try {
      const qs = new URLSearchParams();
      if (queryUserId) qs.set('userId', queryUserId);
      if (queryUsername) qs.set('username', queryUsername);

      const url = qs.toString() ? `/api/profile?${qs.toString()}` : '/api/profile';
      profileData = await Pinlogic.api(url);

      const p = profileData.profile;
      document.title = `@${p.username} — PINLOGIC`;
      renderAvatarInto(avatarLg, p);
      usernameEl.textContent = `@${p.username}`;
      bioEl.textContent = p.bio || 'Curating creative inspiration on PINLOGIC.';
      statCreated.textContent = profileData.stats.createdCount;
      statSaved.textContent = profileData.stats.savedCount;
      statBoards.textContent = profileData.stats.boardsCount;
      statFollowers.textContent = profileData.stats.followersCount ?? 0;
      statFollowing.textContent = profileData.stats.followingCount ?? 0;

      ownerActions.style.display = profileData.isOwner ? 'flex' : 'none';

      if (!profileData.isOwner) {
        profileFollowBtn.style.display = 'inline-flex';
        profileFollowBtn.textContent = profileData.isFollowing ? 'Following' : 'Follow';
        profileFollowBtn.classList.toggle('btn-pill--red', !profileData.isFollowing);
        profileFollowBtn.classList.toggle('btn-pill--glass', profileData.isFollowing);
      } else {
        profileFollowBtn.style.display = 'none';
      }

      if (profileData.isOwner) {
        await loadCreatorSuggestions();
      } else {
        discoverSection.style.display = 'none';
      }

      renderActiveTab();
    } catch (err) {
      contentHost.className = '';
      contentHost.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

  async function loadCreatorSuggestions() {
    try {
      const data = await Pinlogic.api('/api/follow/suggestions');
      const users = data.users || [];
      if (users.length === 0) {
        discoverSection.style.display = 'none';
        return;
      }
      discoverSection.style.display = 'block';
      creatorsGrid.innerHTML = users
        .map(
          (u) => `
          <div class="creator-card glass-panel">
            <a href="/profile.html?userId=${u.id}" style="display:flex;align-items:center;gap:10px;min-width:0;">
              ${Pinlogic.avatarHtml(u)}
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">@${Pinlogic.escapeHtml(u.username)}</div>
                <div class="section-subtitle" style="font-size:0.75rem;">${u.pinsCount} pins &bull; ${u.followersCount} followers</div>
              </div>
            </a>
            <button
              type="button"
              class="btn-pill btn-pill--sm ${u.isFollowing ? 'btn-pill--glass' : 'btn-pill--red'}"
              data-suggest-follow="${u.id}"
            >
              ${u.isFollowing ? 'Following' : 'Follow'}
            </button>
          </div>
        `
        )
        .join('');

      creatorsGrid.querySelectorAll('[data-suggest-follow]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const targetId = Number(btn.dataset.suggestFollow);
          const result = await Pinlogic.toggleFollow(targetId, btn);
          if (result) {
            await loadProfile();
          }
        });
      });
    } catch {
      discoverSection.style.display = 'none';
    }
  }

  async function openFollowList(type) {
    if (!profileData) return;
    followListTitle.textContent = type === 'following' ? 'Following' : 'Followers';
    followListBody.innerHTML = '<p class="section-subtitle">Loading...</p>';
    followListModal.classList.add('open');
    try {
      const data = await Pinlogic.api(`/api/follow/${profileData.profile.id}/list?type=${type}`);
      const list = data.users || [];
      if (list.length === 0) {
        followListBody.innerHTML = `<p class="section-subtitle">No ${type} yet.</p>`;
        return;
      }
      followListBody.innerHTML = list
        .map(
          (u) => `
          <div class="follow-user-row">
            <a href="/profile.html?userId=${u.id}" style="display:flex;align-items:center;gap:10px;min-width:0;">
              ${Pinlogic.avatarHtml(u)}
              <div style="min-width:0;">
                <div style="font-weight:700;font-size:0.9rem;">@${Pinlogic.escapeHtml(u.username)}</div>
                ${u.bio ? `<div class="section-subtitle" style="font-size:0.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px;">${Pinlogic.escapeHtml(u.bio)}</div>` : ''}
              </div>
            </a>
            ${
              u.isSelf
                ? '<span class="badge-pill">You</span>'
                : `<button type="button" class="btn-pill btn-pill--sm ${u.isFollowing ? 'btn-pill--glass' : 'btn-pill--red'}" data-modal-follow="${u.id}">${u.isFollowing ? 'Following' : 'Follow'}</button>`
            }
          </div>
        `
        )
        .join('');

      followListBody.querySelectorAll('[data-modal-follow]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.modalFollow);
          const result = await Pinlogic.toggleFollow(id, btn);
          if (result) {
            await loadProfile();
          }
        });
      });
    } catch (err) {
      followListBody.innerHTML = `<p class="field-error">${Pinlogic.escapeHtml(err.message)}</p>`;
    }
  }

  profileFollowBtn?.addEventListener('click', async () => {
    if (!profileData) return;
    const result = await Pinlogic.toggleFollow(profileData.profile.id, profileFollowBtn);
    if (result) {
      statFollowers.textContent = result.followersCount;
    }
  });

  document.getElementById('openFollowersBtn')?.addEventListener('click', () => openFollowList('followers'));
  document.getElementById('openFollowingBtn')?.addEventListener('click', () => openFollowList('following'));
  document.getElementById('closeFollowListBtn')?.addEventListener('click', () => followListModal.classList.remove('open'));
  followListModal?.addEventListener('click', (e) => {
    if (e.target === followListModal) followListModal.classList.remove('open');
  });

  document.querySelectorAll('.tab-pill[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      renderActiveTab();
    });
  });

  document.getElementById('editProfileBtn')?.addEventListener('click', () => {
    if (!profileData) return;
    pendingAvatarFile = null;
    removeAvatarFlag = false;
    editAlert.className = 'alert-banner';
    editAlert.textContent = '';
    editUsernameInput.value = profileData.profile.username;
    editBioInput.value = profileData.profile.bio || '';
    renderAvatarInto(editAvatarPreview, profileData.profile);
    editModal.classList.add('open');
  });

  document.getElementById('closeEditProfileBtn')?.addEventListener('click', () => editModal.classList.remove('open'));
  editModal?.addEventListener('click', (e) => {
    if (e.target === editModal) editModal.classList.remove('open');
  });

  avatarInput?.addEventListener('change', () => {
    const file = avatarInput.files?.[0];
    if (!file) return;
    pendingAvatarFile = file;
    removeAvatarFlag = false;
    const reader = new FileReader();
    reader.onload = (ev) => {
      editAvatarPreview.innerHTML = `<img src="${ev.target.result}" alt="Preview" />`;
    };
    reader.readAsDataURL(file);
  });

  removeAvatarBtn?.addEventListener('click', () => {
    pendingAvatarFile = null;
    removeAvatarFlag = true;
    avatarInput.value = '';
    editAvatarPreview.textContent = (editUsernameInput.value || 'P').charAt(0).toUpperCase();
  });

  editForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    editAlert.className = 'alert-banner';
    editAlert.textContent = '';

    const formData = new FormData();
    formData.append('username', editUsernameInput.value.trim());
    formData.append('bio', editBioInput.value.trim());
    if (pendingAvatarFile) {
      formData.append('avatar', pendingAvatarFile);
    } else if (removeAvatarFlag) {
      formData.append('removeAvatar', 'true');
    }

    saveProfileBtn.disabled = true;
    saveProfileBtn.textContent = 'Saving...';

    try {
      const result = await Pinlogic.api('/api/profile', {
        method: 'PUT',
        body: formData,
      });
      Pinlogic.user = result.user;
      Pinlogic.renderShell({ activeNav: 'profile', subtitle: 'Creator Profile' });
      editModal.classList.remove('open');
      Pinlogic.toast('Profile updated!');
      await loadProfile();
    } catch (err) {
      editAlert.textContent = err.message;
      editAlert.className = 'alert-banner is-visible alert-banner--error';
    } finally {
      saveProfileBtn.disabled = false;
      saveProfileBtn.textContent = 'Save Profile';
    }
  });

  await loadProfile();
});
