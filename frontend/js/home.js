document.addEventListener('DOMContentLoaded', async () => {
  await Pinlogic.loadCurrentUser();

  const state = {
    category: 'All',
    q: '',
    sort: 'latest',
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
      qs.set('sort', state.sort);

      const data = await Pinlogic.api(`/api/pins?${qs.toString()}`);
      const count = data.total ?? data.pins.length;
      if (state.q) {
        summaryEl.textContent = `Showing ${count} pin${count === 1 ? '' : 's'} matching "${state.q}"`;
      } else if (state.category !== 'All') {
        summaryEl.textContent = `Showing ${count} pin${count === 1 ? '' : 's'} in ${state.category}`;
      } else {
        summaryEl.textContent = 'Curated visual ideas across design, food, travel, art, and technology.';
      }

      PinFeed.renderGrid(gridEl, data.pins, {
        onRefresh: loadFeed,
      });
    } catch (err) {
      gridEl.className = '';
      gridEl.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

  latestBtn?.addEventListener('click', () => {
    state.sort = 'latest';
    latestBtn.classList.add('active');
    popularBtn.classList.remove('active');
    loadFeed();
  });

  popularBtn?.addEventListener('click', () => {
    state.sort = 'popular';
    popularBtn.classList.add('active');
    latestBtn.classList.remove('active');
    loadFeed();
  });

  renderCategoryStrip();
  await loadFeed();
});
