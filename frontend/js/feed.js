const PinFeed = {
  renderGrid(container, pins, options = {}) {
    if (!container) return;
    const {
      emptyTitle = 'No pins found',
      emptySubtitle = 'Try another category, search term, or create your own pin.',
      emptyActionHtml = '<a href="/create.html" class="btn-pill btn-pill--red">Create Pin</a>',
      onRemoveFromBoard = null,
      onRefresh = null,
    } = options;

    if (!pins || pins.length === 0) {
      container.className = '';
      container.innerHTML = `
        <div class="empty-state glass-panel">
          <h3 class="section-title">${Pinlogic.escapeHtml(emptyTitle)}</h3>
          <p class="section-subtitle">${Pinlogic.escapeHtml(emptySubtitle)}</p>
          ${emptyActionHtml}
        </div>
      `;
      return;
    }

    container.className = 'masonry-grid';
    container.innerHTML = pins
      .map((pin) => {
        const likedClass = pin.isLiked ? 'liked' : '';
        const savedClass = pin.isSaved ? 'saved' : '';
        const savedLabel = pin.isSaved ? 'Saved' : 'Save';
        const removeBtn = onRemoveFromBoard
          ? `<button type="button" class="pin-dot-btn" data-action="remove-board" data-pin-id="${pin.id}" title="Remove from board" aria-label="Remove from board">&times;</button>`
          : '';

        return `
          <article class="pin-card" data-pin-id="${pin.id}">
            <div class="pin-media">
              <img src="${Pinlogic.escapeHtml(pin.image_url)}" alt="${Pinlogic.escapeHtml(pin.title)}" decoding="async" />
              <div class="pin-overlay">
                <div class="pin-overlay-top">
                  <button
                    type="button"
                    class="pin-like-float ${likedClass}"
                    data-action="like"
                    data-pin-id="${pin.id}"
                    aria-label="Like pin"
                  >
                    <span>${pin.isLiked ? '♥' : '♡'}</span>
                    <span class="like-count">${pin.likeCount}</span>
                  </button>
                  <button
                    type="button"
                    class="pin-save-btn ${savedClass}"
                    data-action="save"
                    data-pin-id="${pin.id}"
                  >
                    ${savedLabel}
                  </button>
                </div>
                <div class="pin-bottom-gradient">
                  <div class="pin-bottom-title">${Pinlogic.escapeHtml(pin.title)}</div>
                  <div class="pin-bottom-creator">
                    <span>@${Pinlogic.escapeHtml(pin.creator?.username || 'creator')}</span>
                    <span>${Pinlogic.escapeHtml(pin.category)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="pin-card-meta">
              <div style="min-width:0;">
                <div class="pin-card-title">${Pinlogic.escapeHtml(pin.title)}</div>
                <div class="pin-card-sub">${Pinlogic.escapeHtml(pin.category)} &bull; @${Pinlogic.escapeHtml(pin.creator?.username || 'creator')}</div>
              </div>
              <div class="pin-card-actions-inline">
                <button
                  type="button"
                  class="pin-dot-btn ${likedClass}"
                  data-action="like-inline"
                  data-pin-id="${pin.id}"
                  title="Like"
                  aria-label="Like pin"
                >
                  ${pin.isLiked ? '♥' : '♡'}
                </button>
                ${removeBtn}
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    container.querySelectorAll('.pin-card').forEach((card) => {
      const pinId = Number(card.dataset.pinId);

      card.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn) {
          e.stopPropagation();
          const action = actionBtn.dataset.action;
          if (action === 'like' || action === 'like-inline') {
            this.handleLike(card, pinId);
          } else if (action === 'save') {
            Pinlogic.openSaveToBoardModal(pinId, () => {
              if (typeof onRefresh === 'function') onRefresh();
            });
          } else if (action === 'remove-board' && typeof onRemoveFromBoard === 'function') {
            onRemoveFromBoard(pinId);
          }
          return;
        }
        window.location.href = `/pin.html?id=${pinId}`;
      });
    });
  },

  async handleLike(card, pinId) {
    if (!Pinlogic.user) {
      Pinlogic.toast('Please log in to like pins.', 'error');
      window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return;
    }
    try {
      const data = await Pinlogic.api(`/api/pins/${pinId}/like`, { method: 'POST' });
      const floatBtn = card.querySelector('.pin-like-float');
      const inlineBtn = card.querySelector('[data-action="like-inline"]');

      if (floatBtn) {
        floatBtn.classList.toggle('liked', data.liked);
        floatBtn.innerHTML = `<span>${data.liked ? '♥' : '♡'}</span><span class="like-count">${data.likeCount}</span>`;
      }
      if (inlineBtn) {
        inlineBtn.classList.toggle('liked', data.liked);
        inlineBtn.textContent = data.liked ? '♥' : '♡';
      }
    } catch (err) {
      Pinlogic.toast(err.message, 'error');
    }
  },
};

window.PinFeed = PinFeed;
