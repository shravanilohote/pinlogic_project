document.addEventListener('DOMContentLoaded', async () => {
  await Pinlogic.loadCurrentUser();

  const params = new URLSearchParams(window.location.search);
  const state = {
    category: params.get('category') || 'All',
    q: params.get('q') || '',
  };

  Pinlogic.renderShell({
    activeNav: 'explore',
    subtitle: 'Explore Ideas & Categories',
    initialQuery: state.q,
    onSearch: (query) => {
      state.q = query;
      loadPins();
    },
  });

  const categoriesGrid = document.getElementById('exploreCategoriesGrid');
  const feedGrid = document.getElementById('exploreFeedGrid');
  const summaryEl = document.getElementById('exploreSummary');

  let categoryCounts = [];

  function renderCategoryCards() {
    const totalAll = categoryCounts.reduce((acc, c) => acc + c.count, 0);
    const cards = [{ name: 'All', count: totalAll }, ...categoryCounts];

    categoriesGrid.innerHTML = cards
      .map(
        (cat) => `
        <button
          type="button"
          class="explore-cat-card glass-panel ${state.category === cat.name ? 'active' : ''}"
          data-category="${Pinlogic.escapeHtml(cat.name)}"
          style="text-align:left;"
        >
          <span class="explore-cat-name">${Pinlogic.escapeHtml(cat.name)}</span>
          <span class="explore-cat-count">${cat.count} pin${cat.count === 1 ? '' : 's'}</span>
        </button>
      `
      )
      .join('');

    categoriesGrid.querySelectorAll('.explore-cat-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.category;
        renderCategoryCards();
        loadPins();
      });
    });
  }

  async function loadCategories() {
    try {
      const data = await Pinlogic.api('/api/pins/categories');
      categoryCounts = data.categories || Pinlogic.categories.map((name) => ({ name, count: 0 }));
    } catch {
      categoryCounts = Pinlogic.categories.map((name) => ({ name, count: 0 }));
    }
    renderCategoryCards();
  }

  async function loadPins() {
    try {
      const qs = new URLSearchParams();
      if (state.category && state.category !== 'All') qs.set('category', state.category);
      if (state.q) qs.set('q', state.q);

      const data = await Pinlogic.api(`/api/pins?${qs.toString()}`);
      const count = data.total ?? data.pins.length;

      if (state.q && state.category !== 'All') {
        summaryEl.textContent = `${count} result${count === 1 ? '' : 's'} in ${state.category} for "${state.q}"`;
      } else if (state.q) {
        summaryEl.textContent = `${count} result${count === 1 ? '' : 's'} for "${state.q}"`;
      } else if (state.category !== 'All') {
        summaryEl.textContent = `Exploring ${state.category} (${count} pin${count === 1 ? '' : 's'})`;
      } else {
        summaryEl.textContent = 'Browse curated ideas across 9 creative categories or search by keyword and tag.';
      }

      PinFeed.renderGrid(feedGrid, data.pins, {
        onRefresh: loadPins,
      });
    } catch (err) {
      feedGrid.className = '';
      feedGrid.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

  await loadCategories();
  await loadPins();
});
