document.addEventListener('DOMContentLoaded', async () => {
  await Pinlogic.loadCurrentUser();

  const params = new URLSearchParams(window.location.search);
  const pinId = Number(params.get('id'));

  Pinlogic.renderShell({
    activeNav: 'home',
    subtitle: 'Pin Details',
  });

  const container = document.getElementById('pinDetailContainer');
  const relatedGrid = document.getElementById('relatedPinsGrid');
  const deleteModal = document.getElementById('deletePinModal');

  if (!pinId) {
    container.className = 'empty-state glass-panel';
    container.innerHTML = `
      <h2 class="section-title">Pin not specified</h2>
      <a href="/" class="btn-pill btn-pill--red">Back to Home</a>
    `;
    return;
  }

  async function loadPin() {
    try {
      const data = await Pinlogic.api(`/api/pins/${pinId}`);
      const pin = data.pin;
      document.title = `${pin.title} — PINLOGIC`;

      const tagsHtml = (pin.tagsList || []).length
        ? `<div class="tag-list">${pin.tagsList
            .map(
              (tag) =>
                `<a href="/explore.html?q=${encodeURIComponent(tag)}" class="tag-chip">#${Pinlogic.escapeHtml(tag)}</a>`
            )
            .join('')}</div>`
        : '';

      const ownerHtml = pin.isOwner
        ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;border-top:1px solid var(--input-border);padding-top:14px;">
            <a href="/create.html?edit=${pin.id}" class="btn-pill btn-pill--glass btn-pill--sm">Edit Pin</a>
            <button type="button" id="openDeletePinBtn" class="btn-pill btn-pill--danger btn-pill--sm">Delete Pin</button>
          </div>
        `
        : '';

      container.innerHTML = `
        <div class="pin-detail-media">
          <img src="${Pinlogic.escapeHtml(pin.image_url)}" alt="${Pinlogic.escapeHtml(pin.title)}" />
        </div>
        <div class="pin-detail-info">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <a href="/explore.html?category=${encodeURIComponent(pin.category)}" class="badge-pill">${Pinlogic.escapeHtml(pin.category)}</a>
            <div style="display:flex;gap:8px;align-items:center;">
              <button type="button" id="detailLikeBtn" class="btn-pill btn-pill--glass btn-pill--sm ${pin.isLiked ? 'liked' : ''}">
                <span>${pin.isLiked ? '♥' : '♡'}</span>
                <span id="detailLikeCount">${pin.likeCount}</span>
              </button>
              <button type="button" id="detailSaveBtn" class="btn-pill btn-pill--red btn-pill--sm">
                ${pin.isSaved ? 'Saved to Board' : 'Save to Board'}
              </button>
            </div>
          </div>

          <div>
            <h1 style="font-size:1.65rem;font-weight:800;letter-spacing:-0.02em;line-height:1.2;">${Pinlogic.escapeHtml(pin.title)}</h1>
            ${
              pin.description
                ? `<p class="section-subtitle" style="margin-top:10px;font-size:0.96rem;">${Pinlogic.escapeHtml(pin.description)}</p>`
                : ''
            }
          </div>

          ${tagsHtml}

          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border-radius:var(--radius-md);background:var(--input-bg);border:1px solid var(--input-border);">
            <a href="/profile.html?userId=${pin.creator.id}" style="display:flex;align-items:center;gap:12px;min-width:0;">
              ${Pinlogic.avatarHtml(pin.creator)}
              <div>
                <div style="font-weight:700;font-size:0.94rem;">@${Pinlogic.escapeHtml(pin.creator.username)}</div>
                <div class="section-subtitle" style="font-size:0.78rem;">View creator profile</div>
              </div>
            </a>
            ${
              pin.isOwner
                ? ''
                : `<button type="button" id="detailFollowBtn" class="btn-pill btn-pill--sm ${pin.creator.isFollowing ? 'btn-pill--glass' : 'btn-pill--red'}">${pin.creator.isFollowing ? 'Following' : 'Follow'}</button>`
            }
          </div>

          ${ownerHtml}
        </div>
      `;

      document.getElementById('detailFollowBtn')?.addEventListener('click', async (e) => {
        await Pinlogic.toggleFollow(pin.creator.id, e.currentTarget);
      });

      document.getElementById('detailLikeBtn')?.addEventListener('click', async () => {
        if (!Pinlogic.user) {
          Pinlogic.toast('Please log in to like pins.', 'error');
          window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
          return;
        }
        try {
          const res = await Pinlogic.api(`/api/pins/${pin.id}/like`, { method: 'POST' });
          const btn = document.getElementById('detailLikeBtn');
          btn.innerHTML = `<span>${res.liked ? '♥' : '♡'}</span><span id="detailLikeCount">${res.likeCount}</span>`;
          btn.classList.toggle('liked', res.liked);
        } catch (err) {
          Pinlogic.toast(err.message, 'error');
        }
      });

      document.getElementById('detailSaveBtn')?.addEventListener('click', () => {
        Pinlogic.openSaveToBoardModal(pin.id, loadPin);
      });

      document.getElementById('openDeletePinBtn')?.addEventListener('click', () => {
        deleteModal.classList.add('open');
      });

      PinFeed.renderGrid(relatedGrid, data.relatedPins || [], {
        emptyTitle: 'No related pins yet',
        emptySubtitle: 'Explore other categories to discover more.',
        emptyActionHtml: '<a href="/explore.html" class="btn-pill btn-pill--red">Explore</a>',
        onRefresh: loadPin,
      });
    } catch (err) {
      container.className = 'empty-state glass-panel';
      container.innerHTML = `
        <h2 class="section-title">Pin unavailable</h2>
        <p class="section-subtitle">${Pinlogic.escapeHtml(err.message)}</p>
        <a href="/" class="btn-pill btn-pill--red">Back to Home</a>
      `;
    }
  }

  document.getElementById('closeDeletePinBtn')?.addEventListener('click', () => deleteModal.classList.remove('open'));
  document.getElementById('cancelDeletePinBtn')?.addEventListener('click', () => deleteModal.classList.remove('open'));
  deleteModal?.addEventListener('click', (e) => {
    if (e.target === deleteModal) deleteModal.classList.remove('open');
  });

  document.getElementById('confirmDeletePinBtn')?.addEventListener('click', async () => {
    try {
      await Pinlogic.api(`/api/pins/${pinId}`, { method: 'DELETE' });
      Pinlogic.toast('Pin deleted');
      window.location.href = '/profile.html';
    } catch (err) {
      Pinlogic.toast(err.message, 'error');
    }
  });

  await loadPin();
});
