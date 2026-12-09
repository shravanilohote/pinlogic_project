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
  const ownerActions = document.getElementById('profileOwnerActions');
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

      ownerActions.style.display = profileData.isOwner ? 'flex' : 'none';
      renderActiveTab();
    } catch (err) {
      contentHost.className = '';
      contentHost.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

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
