document.addEventListener('DOMContentLoaded', async () => {
  const user = await Pinlogic.loadCurrentUser({ requireAuth: true });
  if (!user) return;

  Pinlogic.renderShell({
    activeNav: 'boards',
    subtitle: 'Personal Boards & Collections',
  });

  const gridEl = document.getElementById('boardsGrid');
  const openCreateBtn = document.getElementById('openCreateBoardBtn');

  const modal = document.getElementById('boardModalBackdrop');
  const modalTitle = document.getElementById('boardModalTitle');
  const modalAlert = document.getElementById('boardModalAlert');
  const boardForm = document.getElementById('boardForm');
  const nameInput = document.getElementById('boardNameInput');
  const descInput = document.getElementById('boardDescInput');
  const submitBtn = document.getElementById('boardSubmitBtn');

  const deleteModal = document.getElementById('deleteBoardBackdrop');
  const deleteText = document.getElementById('deleteBoardText');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBoardBtn');

  let editingBoardId = null;
  let deletingBoardId = null;
  let currentBoards = [];

  function openModal(board = null) {
    editingBoardId = board ? board.id : null;
    modalAlert.className = 'alert-banner';
    modalAlert.textContent = '';
    modalTitle.textContent = board ? 'Edit Board' : 'Create Board';
    submitBtn.textContent = board ? 'Save Changes' : 'Create Board';
    nameInput.value = board ? board.name : '';
    descInput.value = board ? board.description || '' : '';
    modal.classList.add('open');
    nameInput.focus();
  }

  function closeModal() {
    modal.classList.remove('open');
  }

  openCreateBtn.addEventListener('click', () => openModal(null));
  document.getElementById('closeBoardModalBtn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('closeDeleteBoardBtn').addEventListener('click', () => deleteModal.classList.remove('open'));
  document.getElementById('cancelDeleteBoardBtn').addEventListener('click', () => deleteModal.classList.remove('open'));
  deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) deleteModal.classList.remove('open');
  });

  boardForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    if (!name) {
      modalAlert.textContent = 'Board name is required.';
      modalAlert.className = 'alert-banner is-visible alert-banner--error';
      return;
    }

    submitBtn.disabled = true;
    try {
      if (editingBoardId) {
        await Pinlogic.api(`/api/boards/${editingBoardId}`, {
          method: 'PUT',
          body: { name, description },
        });
        Pinlogic.toast('Board updated!');
      } else {
        await Pinlogic.api('/api/boards', {
          method: 'POST',
          body: { name, description },
        });
        Pinlogic.toast('Board created!');
      }
      closeModal();
      await loadBoards();
    } catch (err) {
      modalAlert.textContent = err.message;
      modalAlert.className = 'alert-banner is-visible alert-banner--error';
    } finally {
      submitBtn.disabled = false;
    }
  });

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!deletingBoardId) return;
    confirmDeleteBtn.disabled = true;
    try {
      await Pinlogic.api(`/api/boards/${deletingBoardId}`, { method: 'DELETE' });
      Pinlogic.toast('Board deleted');
      deleteModal.classList.remove('open');
      deletingBoardId = null;
      await loadBoards();
    } catch (err) {
      Pinlogic.toast(err.message, 'error');
    } finally {
      confirmDeleteBtn.disabled = false;
    }
  });

  function renderCollage(previewImages) {
    const slots = [0, 1, 2, 3].map((idx) => {
      const url = previewImages[idx];
      return `<div class="board-collage-slot">${
        url ? `<img src="${Pinlogic.escapeHtml(url)}" alt="" loading="lazy" />` : ''
      }</div>`;
    });
    return slots.join('');
  }

  async function loadBoards() {
    try {
      const data = await Pinlogic.api('/api/boards');
      currentBoards = data.boards || [];

      if (currentBoards.length === 0) {
        gridEl.className = '';
        gridEl.innerHTML = `
          <div class="empty-state glass-panel">
            <h3 class="section-title">No boards yet</h3>
            <p class="section-subtitle">Create your first board to organize and save pins you love.</p>
            <button type="button" id="emptyCreateBoardBtn" class="btn-pill btn-pill--red">+ Create Board</button>
          </div>
        `;
        document.getElementById('emptyCreateBoardBtn')?.addEventListener('click', () => openModal(null));
        return;
      }

      gridEl.className = 'boards-grid';
      gridEl.innerHTML = currentBoards
        .map(
          (board) => `
          <article class="board-card glass-panel" data-board-id="${board.id}">
            <a href="/board.html?id=${board.id}" class="board-collage" aria-label="Open board ${Pinlogic.escapeHtml(board.name)}">
              ${renderCollage(board.previewImages || [])}
            </a>
            <div class="board-card-body">
              <div style="min-width:0;">
                <a href="/board.html?id=${board.id}" class="board-card-title" style="display:block;">${Pinlogic.escapeHtml(board.name)}</a>
                <div class="board-card-desc">${board.pinCount} pin${board.pinCount === 1 ? '' : 's'}</div>
                ${board.description ? `<p class="board-card-desc" style="margin-top:4px;">${Pinlogic.escapeHtml(board.description)}</p>` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0;">
                <button type="button" class="btn-pill btn-pill--glass btn-pill--sm" data-edit-board="${board.id}">Edit</button>
                <button type="button" class="btn-pill btn-pill--danger btn-pill--sm" data-delete-board="${board.id}">Delete</button>
              </div>
            </div>
          </article>
        `
        )
        .join('');

      gridEl.querySelectorAll('[data-edit-board]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.dataset.editBoard);
          const board = currentBoards.find((b) => b.id === id);
          if (board) openModal(board);
        });
      });

      gridEl.querySelectorAll('[data-delete-board]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.dataset.deleteBoard);
          const board = currentBoards.find((b) => b.id === id);
          if (!board) return;
          deletingBoardId = id;
          deleteText.textContent = `Delete "${board.name}"? Pins inside won't be deleted from PINLOGIC, only removed from this board.`;
          deleteModal.classList.add('open');
        });
      });
    } catch (err) {
      gridEl.className = '';
      gridEl.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

  await loadBoards();
});
