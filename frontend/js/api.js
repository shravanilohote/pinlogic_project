const PINLOGIC_CATEGORIES = [
  'Fashion',
  'Art',
  'Food',
  'Travel',
  'Interior Design',
  'Photography',
  'Technology',
  'DIY and Crafts',
  'Nature',
];

const Pinlogic = {
  user: null,
  categories: PINLOGIC_CATEGORIES,

  escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  async api(url, options = {}) {
    const config = {
      credentials: 'include',
      ...options,
    };

    if (config.body && !(config.body instanceof FormData) && typeof config.body === 'object') {
      config.headers = {
        'Content-Type': 'application/json',
        ...(config.headers || {}),
      };
      config.body = JSON.stringify(config.body);
    }

    const res = await fetch(url, config);
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : {};

    if (!res.ok) {
      const error = new Error(data.error || `Request failed (${res.status})`);
      error.status = res.status;
      throw error;
    }
    return data;
  },

  initTheme() {
    const saved = localStorage.getItem('pinlogic_theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  },

  toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pinlogic_theme', next);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      btn.innerHTML = next === 'dark' ? this.icons.sun : this.icons.moon;
    }
  },

  toast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast--error' : ''}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  },

  async loadCurrentUser({ requireAuth = false } = {}) {
    try {
      const data = await this.api('/api/auth/me');
      this.user = data.user;
    } catch {
      this.user = null;
      if (requireAuth) {
        const nextUrl = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `/login.html?next=${nextUrl}`;
        return null;
      }
    }
    return this.user;
  },

  async logout() {
    try {
      await this.api('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network hiccups and clear client state.
    }
    this.user = null;
    window.location.href = '/login.html';
  },

  avatarHtml(user, className = 'avatar-circle') {
    if (!user) return `<span class="${className}">P</span>`;
    if (user.avatar_url) {
      return `<span class="${className}"><img src="${this.escapeHtml(user.avatar_url)}" alt="${this.escapeHtml(user.username)}"></span>`;
    }
    const initial = (user.username || 'P').charAt(0).toUpperCase();
    return `<span class="${className}">${this.escapeHtml(initial)}</span>`;
  },

  icons: {
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>`,
    explore: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16 8 14 14 8 16 10 10 16 8"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    boards: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>`,
    profile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    search: `<svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    sun: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`,
    moon: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  },

  renderShell({ activeNav = 'home', subtitle = 'Discover. Create. Inspire.', initialQuery = '', onSearch = null } = {}) {
    const sidebarHost = document.getElementById('sidebarMount');
    const topbarHost = document.getElementById('topbarMount');
    const footerHost = document.getElementById('footerMount');

    const unreadCount = this.user?.stats?.unreadNotifications || 0;

    if (sidebarHost) {
      sidebarHost.innerHTML = `
        <aside class="sidebar glass-panel" aria-label="Primary Navigation">
          <div class="sidebar-top">
            <a href="/" class="brand-mark" title="PINLOGIC Home">P</a>
          </div>
          <nav class="sidebar-nav">
            <a href="/" class="nav-item ${activeNav === 'home' ? 'active' : ''}" data-nav="home">
              ${this.icons.home}
              <span>Home</span>
            </a>
            <a href="/explore.html" class="nav-item ${activeNav === 'explore' ? 'active' : ''}" data-nav="explore">
              ${this.icons.explore}
              <span>Explore</span>
            </a>
            <a href="/create.html" class="nav-item nav-item--create ${activeNav === 'create' ? 'active' : ''}" data-nav="create" title="Create Pin">
              ${this.icons.plus}
              <span>Create</span>
            </a>
            <a href="/boards.html" class="nav-item ${activeNav === 'boards' ? 'active' : ''}" data-nav="boards">
              ${this.icons.boards}
              <span>Boards</span>
            </a>
            <a href="/notifications.html" class="nav-item ${activeNav === 'notifications' ? 'active' : ''}" data-nav="notifications">
              ${this.icons.bell}
              <span>Alerts</span>
              ${unreadCount > 0 ? '<span class="nav-notif-dot" aria-label="Unread notifications"></span>' : ''}
            </a>
            <a href="/profile.html" class="nav-item ${activeNav === 'profile' ? 'active' : ''}" data-nav="profile">
              ${this.icons.profile}
              <span>Profile</span>
            </a>
          </nav>
          <div class="sidebar-bottom">
            <a href="/explore.html" class="badge-pill" title="Explore Categories">9 Topics</a>
          </div>
        </aside>
      `;
    }

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    if (topbarHost) {
      const authActions = this.user
        ? `
          <a href="/create.html" class="btn-pill btn-pill--red btn-pill--sm desktop-only">+ Create Pin</a>
          <a href="/notifications.html" class="icon-btn notif-btn" title="Notifications" aria-label="Notifications">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            ${unreadCount > 0 ? `<span class="notif-badge" id="topbarNotifBadge">${unreadCount > 99 ? '99+' : unreadCount}</span>` : ''}
          </a>
          <div class="profile-menu" id="profileMenu">
            <button type="button" class="profile-trigger" id="profileTriggerBtn" aria-expanded="false">
              ${this.avatarHtml(this.user)}
              <span class="header-username-text">${this.escapeHtml(this.user.username)}</span>
              <span aria-hidden="true">▾</span>
            </button>
            <div class="profile-dropdown" id="profileDropdown">
              <a href="/profile.html" class="dropdown-item">Profile & Created Pins</a>
              <a href="/boards.html" class="dropdown-item">Personal Boards</a>
              <a href="/notifications.html" class="dropdown-item">Notifications ${unreadCount > 0 ? `(${unreadCount})` : ''}</a>
              <a href="/create.html" class="dropdown-item">Create New Pin</a>
              <div class="dropdown-divider"></div>
              <button type="button" class="dropdown-item" id="logoutBtn" style="color: var(--primary-red);">Log Out</button>
            </div>
          </div>
        `
        : `
          <a href="/login.html" class="btn-pill btn-pill--glass btn-pill--sm">Log in</a>
          <a href="/signup.html" class="btn-pill btn-pill--red btn-pill--sm">Sign up</a>
        `;

      topbarHost.innerHTML = `
        <header class="topbar glass-panel">
          <a href="/" class="brand-text-group">
            <span class="brand-name">PINLOGIC</span>
            <span class="brand-tagline">${this.escapeHtml(subtitle)}</span>
          </a>
          <form class="search-box" id="globalSearchForm" autocomplete="off">
            ${this.icons.search}
            <input
              type="search"
              id="globalSearchInput"
              class="search-input"
              placeholder="Search for ideas, pins, tags, or creators..."
              value="${this.escapeHtml(initialQuery)}"
              aria-label="Search pins"
            />
            <button type="button" id="searchClearBtn" class="search-clear ${initialQuery ? 'visible' : ''}" aria-label="Clear search">&times;</button>
            <div class="search-suggestions" id="searchSuggestions"></div>
          </form>
          <div class="topbar-actions">
            <button type="button" id="themeToggleBtn" class="theme-pill" title="Toggle theme" aria-label="Toggle theme">
              ${currentTheme === 'dark' ? this.icons.sun : this.icons.moon}
            </button>
            ${authActions}
          </div>
        </header>
      `;

      document.getElementById('themeToggleBtn')?.addEventListener('click', () => this.toggleTheme());

      const trigger = document.getElementById('profileTriggerBtn');
      const dropdown = document.getElementById('profileDropdown');
      if (trigger && dropdown) {
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          const isOpen = dropdown.classList.toggle('open');
          trigger.setAttribute('aria-expanded', String(isOpen));
        });
        document.addEventListener('click', () => {
          dropdown.classList.remove('open');
          trigger.setAttribute('aria-expanded', 'false');
        });
      }

      document.getElementById('logoutBtn')?.addEventListener('click', () => this.logout());

      this.bindSearchBox(onSearch);
    }

    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="site-footer glass-panel">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="brand-mark" style="width:30px;height:30px;font-size:0.95rem;">P</span>
            <div>
              <strong style="color:var(--primary-red);">PINLOGIC</strong> — Discover. Create. Inspire.
            </div>
          </div>
          <nav class="footer-links" aria-label="Footer navigation">
            <a href="/">Home</a>
            <a href="/explore.html">Explore</a>
            <a href="/create.html">Create Pin</a>
            <a href="/boards.html">Boards</a>
            <a href="/notifications.html">Alerts</a>
            <a href="/profile.html">Profile</a>
          </nav>
          <span>&copy; ${new Date().getFullYear()} PINLOGIC</span>
        </footer>
      `;
    }
  },

  bindSearchBox(onSearch) {
    const form = document.getElementById('globalSearchForm');
    const input = document.getElementById('globalSearchInput');
    const clearBtn = document.getElementById('searchClearBtn');
    const suggestBox = document.getElementById('searchSuggestions');
    if (!form || !input || !suggestBox) return;

    let debounceTimer = null;

    const executeSearch = (query) => {
      suggestBox.classList.remove('open');
      if (typeof onSearch === 'function') {
        onSearch(query);
      } else {
        const url = query ? `/explore.html?q=${encodeURIComponent(query)}` : '/explore.html';
        window.location.href = url;
      }
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      executeSearch(input.value.trim());
    });

    clearBtn?.addEventListener('click', () => {
      input.value = '';
      clearBtn.classList.remove('visible');
      suggestBox.classList.remove('open');
      if (typeof onSearch === 'function') onSearch('');
    });

    input.addEventListener('input', () => {
      const val = input.value.trim();
      clearBtn?.classList.toggle('visible', val.length > 0);
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        try {
          const data = await this.api(`/api/pins/suggest?q=${encodeURIComponent(val)}`);
          const items = data.suggestions || [];
          if (items.length === 0) {
            suggestBox.classList.remove('open');
            return;
          }
          suggestBox.innerHTML = items
            .map(
              (item) => `
              <button type="button" class="suggestion-item" data-value="${this.escapeHtml(item.value)}" data-type="${this.escapeHtml(item.type)}" data-pin-id="${item.pinId || ''}">
                <span>${this.escapeHtml(item.label)}</span>
                <span class="suggestion-type">${this.escapeHtml(item.type)}</span>
              </button>
            `
            )
            .join('');
          suggestBox.classList.add('open');

          suggestBox.querySelectorAll('.suggestion-item').forEach((btn) => {
            btn.addEventListener('click', () => {
              const type = btn.dataset.type;
              const value = btn.dataset.value;
              const pinId = btn.dataset.pinId;
              if (type === 'pin' && pinId) {
                window.location.href = `/pin.html?id=${pinId}`;
                return;
              }
              input.value = value;
              clearBtn?.classList.add('visible');
              executeSearch(value);
            });
          });
        } catch {
          suggestBox.classList.remove('open');
        }
      }, 180);
    });

    document.addEventListener('click', (e) => {
      if (!form.contains(e.target)) {
        suggestBox.classList.remove('open');
      }
    });
  },

  async openSaveToBoardModal(pinId, onSavedChange) {
    if (!this.user) {
      this.toast('Please log in to save pins to boards.', 'error');
      window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return;
    }

    let modal = document.getElementById('saveBoardModalBackdrop');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'saveBoardModalBackdrop';
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="saveBoardModalTitle">
          <div class="modal-header">
            <h3 id="saveBoardModalTitle" class="section-title">Save Pin to Board</h3>
            <button type="button" class="modal-close" id="closeSaveBoardModal">&times;</button>
          </div>
          <div id="saveBoardList" class="board-save-list"></div>
          <form id="quickCreateBoardForm" style="display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--input-border);padding-top:14px;">
            <label class="form-label" for="quickBoardName">Create a new board</label>
            <div style="display:flex;gap:8px;">
              <input id="quickBoardName" class="form-input" placeholder="e.g. Dream Workspace" maxlength="60" required />
              <button type="submit" class="btn-pill btn-pill--red">Create</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('#closeSaveBoardModal').addEventListener('click', () => modal.classList.remove('open'));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    const listEl = modal.querySelector('#saveBoardList');
    const quickForm = modal.querySelector('#quickCreateBoardForm');
    const quickInput = modal.querySelector('#quickBoardName');

    const renderBoardRows = async () => {
      listEl.innerHTML = '<p class="section-subtitle">Loading your boards...</p>';
      try {
        const data = await this.api('/api/boards');
        const boards = data.boards || [];
        if (boards.length === 0) {
          listEl.innerHTML = '<p class="section-subtitle">No boards yet. Create one below to save this pin!</p>';
          return;
        }
        listEl.innerHTML = boards
          .map((board) => {
            const alreadySaved = (board.pinIds || []).includes(Number(pinId));
            return `
              <div class="board-save-row">
                <div>
                  <div style="font-weight:700;font-size:0.92rem;">${this.escapeHtml(board.name)}</div>
                  <div class="section-subtitle" style="font-size:0.78rem;">${board.pinCount} pin${board.pinCount === 1 ? '' : 's'}</div>
                </div>
                <button
                  type="button"
                  class="btn-pill btn-pill--sm ${alreadySaved ? 'btn-pill--glass' : 'btn-pill--red'}"
                  data-board-id="${board.id}"
                  data-saved="${alreadySaved}"
                >
                  ${alreadySaved ? 'Saved' : 'Save'}
                </button>
              </div>
            `;
          })
          .join('');

        listEl.querySelectorAll('button[data-board-id]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const boardId = Number(btn.dataset.boardId);
            const isSaved = btn.dataset.saved === 'true';
            try {
              if (isSaved) {
                await this.api(`/api/boards/${boardId}/pins/${pinId}`, { method: 'DELETE' });
                this.toast('Removed pin from board');
              } else {
                await this.api(`/api/boards/${boardId}/pins`, {
                  method: 'POST',
                  body: { pinId: Number(pinId) },
                });
                this.toast('Pin saved to board!');
              }
              await renderBoardRows();
              if (typeof onSavedChange === 'function') onSavedChange();
            } catch (err) {
              this.toast(err.message, 'error');
            }
          });
        });
      } catch (err) {
        listEl.innerHTML = `<p class="field-error">${this.escapeHtml(err.message)}</p>`;
      }
    };

    quickForm.onsubmit = async (e) => {
      e.preventDefault();
      const name = quickInput.value.trim();
      if (!name) return;
      try {
        const created = await this.api('/api/boards', {
          method: 'POST',
          body: { name },
        });
        await this.api(`/api/boards/${created.board.id}/pins`, {
          method: 'POST',
          body: { pinId: Number(pinId) },
        });
        quickInput.value = '';
        this.toast(`Created "${name}" and saved pin!`);
        await renderBoardRows();
        if (typeof onSavedChange === 'function') onSavedChange();
      } catch (err) {
        this.toast(err.message, 'error');
      }
    };

    modal.classList.add('open');
    await renderBoardRows();
  },

  async toggleFollow(userId, btnEl) {
    if (!this.user) {
      this.toast('Please log in to follow creators.', 'error');
      window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
      return null;
    }
    try {
      const data = await this.api(`/api/follow/${userId}`, { method: 'POST' });
      if (btnEl) {
        btnEl.textContent = data.following ? 'Following' : 'Follow';
        btnEl.classList.toggle('btn-pill--red', !data.following);
        btnEl.classList.toggle('btn-pill--glass', data.following);
      }
      this.toast(data.following ? 'Now following creator!' : 'Unfollowed creator');
      return data;
    } catch (err) {
      this.toast(err.message, 'error');
      return null;
    }
  },

  updateNotifBadges(unreadCount) {
    const badge = document.getElementById('topbarNotifBadge');
    const bellBtn = document.querySelector('.notif-btn');
    if (unreadCount > 0) {
      if (badge) {
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
      } else if (bellBtn) {
        const span = document.createElement('span');
        span.className = 'notif-badge';
        span.id = 'topbarNotifBadge';
        span.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        bellBtn.appendChild(span);
      }
    } else {
      badge?.remove();
      document.querySelector('.nav-notif-dot')?.remove();
    }
  },
};

Pinlogic.initTheme();
window.Pinlogic = Pinlogic;
