document.addEventListener('DOMContentLoaded', async () => {
  await Pinlogic.loadCurrentUser();

  const state = {
    category: 'All',
    q: '',
    sort: 'latest',
    feed: 'all',
  };

  const params = new URLSearchParams(window.location.search);
  if (params.get('category')) state.category = params.get('category');
  if (params.get('q')) state.q = params.get('q');

  Pinlogic.renderShell({
    activeNav: 'home',
    subtitle: 'Discover. Create. Inspire.',
    initialQuery: state.q,
    onSearch: (query) => {
      state.q = query;
      loadFeed();
    },
  });

  const stripEl = document.getElementById('homeCategoryStrip');
  const gridEl = document.getElementById('homeFeedGrid');
  const summaryEl = document.getElementById('homeFeedSummary');
  const latestBtn = document.getElementById('sortLatestBtn');
  const followingBtn = document.getElementById('feedFollowingBtn');
  const popularBtn = document.getElementById('sortPopularBtn');

  function renderCategoryStrip() {
    const chips = ['All', ...Pinlogic.categories];
    stripEl.innerHTML = chips
      .map(
        (cat) => `
        <button
          type="button"
          class="cat-chip ${state.category === cat ? 'active' : ''}"
          data-category="${Pinlogic.escapeHtml(cat)}"
        >
          ${Pinlogic.escapeHtml(cat)}
        </button>
      `
      )
      .join('');

    stripEl.querySelectorAll('.cat-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.category;
        renderCategoryStrip();
        loadFeed();
      });
    });
  }

  async function loadFeed() {
    try {
      const qs = new URLSearchParams();
      if (state.category && state.category !== 'All') qs.set('category', state.category);
      if (state.q) qs.set('q', state.q);
      if (state.feed === 'following') qs.set('feed', 'following');
      qs.set('sort', state.sort);

      const data = await Pinlogic.api(`/api/pins?${qs.toString()}`);
      const count = data.total ?? data.pins.length;
      if (state.feed === 'following') {
        summaryEl.textContent = Pinlogic.user
          ? `Showing ${count} pin${count === 1 ? '' : 's'} from creators you follow`
          : 'Log in and follow creators to personalize your Following feed.';
      } else if (state.q) {
        summaryEl.textContent = `Showing ${count} pin${count === 1 ? '' : 's'} matching "${state.q}"`;
      } else if (state.category !== 'All') {
        summaryEl.textContent = `Showing ${count} pin${count === 1 ? '' : 's'} in ${state.category}`;
      } else {
        summaryEl.textContent = 'Curated visual ideas across design, food, travel, art, and technology.';
      }

      PinFeed.renderGrid(gridEl, data.pins, {
        emptyTitle: state.feed === 'following' ? 'No pins in your Following feed yet' : 'No pins found',
        emptySubtitle: state.feed === 'following'
          ? 'Follow creators on Profile or Pin Detail pages to see their latest pins here.'
          : 'Try another category, search term, or create your own pin.',
        emptyActionHtml: state.feed === 'following'
          ? '<a href="/explore.html" class="btn-pill btn-pill--red">Explore Creators</a>'
          : '<a href="/create.html" class="btn-pill btn-pill--red">Create Pin</a>',
        onRefresh: loadFeed,
      });
    } catch (err) {
      gridEl.className = '';
      gridEl.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

  function setActiveFeedTab(activeBtn) {
    [latestBtn, followingBtn, popularBtn].forEach((b) => b?.classList.remove('active'));
    activeBtn?.classList.add('active');
  }

  latestBtn?.addEventListener('click', () => {
    state.sort = 'latest';
    state.feed = 'all';
    setActiveFeedTab(latestBtn);
    loadFeed();
  });

  followingBtn?.addEventListener('click', () => {
    if (!Pinlogic.user) {
      Pinlogic.toast('Please log in to view your Following feed.', 'error');
      window.location.href = '/login.html';
      return;
    }
    state.sort = 'latest';
    state.feed = 'following';
    setActiveFeedTab(followingBtn);
    loadFeed();
  });

  popularBtn?.addEventListener('click', () => {
    state.sort = 'popular';
    state.feed = 'all';
    setActiveFeedTab(popularBtn);
    loadFeed();
  });

  renderCategoryStrip();
  await loadFeed();
});
