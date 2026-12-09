document.addEventListener('DOMContentLoaded', async () => {
  await Pinlogic.loadCurrentUser();

  const params = new URLSearchParams(window.location.search);
  const boardId = Number(params.get('id'));

  Pinlogic.renderShell({
    activeNav: 'boards',
    subtitle: 'Board Collection',
  });

  const titleEl = document.getElementById('boardTitle');
  const descEl = document.getElementById('boardDescription');
  const metaEl = document.getElementById('boardMeta');
  const ownerActions = document.getElementById('boardOwnerActions');
  const pinsGrid = document.getElementById('boardPinsGrid');

  const editModal = document.getElementById('editBoardModal');
  const editForm = document.getElementById('editBoardForm');
  const editName = document.getElementById('editBoardName');
  const editDesc = document.getElementById('editBoardDesc');

  const deleteModal = document.getElementById('deleteBoardModal');

  if (!boardId) {
    titleEl.textContent = 'Board not specified';
    descEl.textContent = 'Select a board from your Boards page to view saved pins.';
    return;
  }

  let currentBoard = null;

  async function loadBoard() {
    try {
      const data = await Pinlogic.api(`/api/boards/${boardId}`);
      currentBoard = data.board;

      document.title = `${currentBoard.name} — PINLOGIC`;
      titleEl.textContent = currentBoard.name;
      descEl.textContent = currentBoard.description || 'Curated collection on PINLOGIC.';
      metaEl.textContent = `${currentBoard.pinCount} saved pin${currentBoard.pinCount === 1 ? '' : 's'} • Curated by @${currentBoard.owner.username}`;

      ownerActions.style.display = currentBoard.isOwner ? 'flex' : 'none';

      PinFeed.renderGrid(pinsGrid, data.pins, {
        emptyTitle: 'This board has no pins yet',
        emptySubtitle: 'Browse Home or Explore and click Save on any pin to add it here.',
        emptyActionHtml: '<a href="/explore.html" class="btn-pill btn-pill--red">Explore Pins</a>',
        onRefresh: loadBoard,
        onRemoveFromBoard: currentBoard.isOwner
          ? async (pinId) => {
              try {
                await Pinlogic.api(`/api/boards/${boardId}/pins/${pinId}`, { method: 'DELETE' });
                Pinlogic.toast('Removed pin from board');
                await loadBoard();
              } catch (err) {
                Pinlogic.toast(err.message, 'error');
              }
            }
          : null,
      });
    } catch (err) {
      titleEl.textContent = 'Board not found';
      descEl.textContent = err.message;
    }
  }

  document.getElementById('editBoardBtn')?.addEventListener('click', () => {
    if (!currentBoard) return;
    editName.value = currentBoard.name;
    editDesc.value = currentBoard.description || '';
    editModal.classList.add('open');
  });

  document.getElementById('closeEditBoardBtn')?.addEventListener('click', () => editModal.classList.remove('open'));
  editModal?.addEventListener('click', (e) => {
    if (e.target === editModal) editModal.classList.remove('open');
  });

  editForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await Pinlogic.api(`/api/boards/${boardId}`, {
        method: 'PUT',
        body: {
          name: editName.value.trim(),
          description: editDesc.value.trim(),
        },
      });
      editModal.classList.remove('open');
      Pinlogic.toast('Board updated!');
      await loadBoard();
    } catch (err) {
      Pinlogic.toast(err.message, 'error');
    }
  });

  document.getElementById('deleteBoardBtn')?.addEventListener('click', () => deleteModal.classList.add('open'));
  document.getElementById('closeDeleteBoardBtn')?.addEventListener('click', () => deleteModal.classList.remove('open'));
  document.getElementById('cancelDeleteBoardBtn')?.addEventListener('click', () => deleteModal.classList.remove('open'));
  deleteModal?.addEventListener('click', (e) => {
    if (e.target === deleteModal) deleteModal.classList.remove('open');
  });

  document.getElementById('confirmDeleteBoardBtn')?.addEventListener('click', async () => {
    try {
      await Pinlogic.api(`/api/boards/${boardId}`, { method: 'DELETE' });
      Pinlogic.toast('Board deleted');
      window.location.href = '/boards.html';
    } catch (err) {
      Pinlogic.toast(err.message, 'error');
    }
  });

  await loadBoard();
});
