document.addEventListener('DOMContentLoaded', async () => {
  const user = await Pinlogic.loadCurrentUser({ requireAuth: true });
  if (!user) return;

  const params = new URLSearchParams(window.location.search);
  const editPinId = params.get('edit') ? Number(params.get('edit')) : null;

  Pinlogic.renderShell({
    activeNav: 'create',
    subtitle: editPinId ? 'Edit your Pin' : 'Create a new Pin',
  });

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('pinImageInput');
  const placeholder = document.getElementById('dropzonePlaceholder');
  const previewImg = document.getElementById('imagePreview');
  const changeBadge = document.getElementById('changeImageBadge');
  const categorySelect = document.getElementById('pinCategory');
  const form = document.getElementById('createPinForm');
  const heading = document.getElementById('createHeading');
  const submitBtn = document.getElementById('publishPinBtn');
  const alertBox = document.getElementById('createAlert');
  const imageError = document.getElementById('imageError');

  let selectedFile = null;

  categorySelect.innerHTML = Pinlogic.categories
    .map((cat) => `<option value="${Pinlogic.escapeHtml(cat)}">${Pinlogic.escapeHtml(cat)}</option>`)
    .join('');

  function showAlert(msg) {
    alertBox.textContent = msg;
    alertBox.className = 'alert-banner is-visible alert-banner--error';
  }

  function clearAlert() {
    alertBox.textContent = '';
    alertBox.className = 'alert-banner';
    imageError.textContent = '';
  }

  function showPreviewUrl(url) {
    previewImg.src = url;
    previewImg.hidden = false;
    placeholder.hidden = true;
    changeBadge.hidden = false;
  }

  function handleFile(file) {
    clearAlert();
    if (!file) return;
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      imageError.textContent = 'Please select a PNG, JPG, WEBP, or GIF image.';
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      imageError.textContent = 'Image must be 8 MB or smaller.';
      return;
    }
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => showPreviewUrl(ev.target.result);
    reader.readAsDataURL(file);
  }

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) handleFile(fileInput.files[0]);
  });

  ['dragenter', 'dragover'].forEach((evName) => {
    dropzone.addEventListener(evName, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evName) => {
    dropzone.addEventListener(evName, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    });
  });

  dropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  });

  if (editPinId) {
    heading.textContent = 'Edit Pin';
    submitBtn.textContent = 'Save Changes';
    document.title = 'Edit Pin — PINLOGIC';

    try {
      const data = await Pinlogic.api(`/api/pins/${editPinId}`);
      const pin = data.pin;
      if (!pin.isOwner) {
        showAlert('You can only edit your own pins.');
        submitBtn.disabled = true;
        return;
      }
      document.getElementById('pinTitle').value = pin.title;
      document.getElementById('pinDescription').value = pin.description || '';
      categorySelect.value = pin.category;
      document.getElementById('pinTags').value = pin.tags || '';
      showPreviewUrl(pin.image_url);
    } catch (err) {
      showAlert(err.message);
      submitBtn.disabled = true;
      return;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert();

    const title = document.getElementById('pinTitle').value.trim();
    const description = document.getElementById('pinDescription').value.trim();
    const category = categorySelect.value;
    const tags = document.getElementById('pinTags').value.trim();

    if (!editPinId && !selectedFile) {
      imageError.textContent = 'Please upload an image for your Pin.';
      return;
    }
    if (!title) {
      showAlert('Please enter a title for your Pin.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('tags', tags);
    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    submitBtn.disabled = true;
    submitBtn.textContent = editPinId ? 'Saving...' : 'Publishing...';

    try {
      const endpoint = editPinId ? `/api/pins/${editPinId}` : '/api/pins';
      const method = editPinId ? 'PUT' : 'POST';
      const result = await Pinlogic.api(endpoint, { method, body: formData });
      Pinlogic.toast(editPinId ? 'Pin updated!' : 'Pin published!');
      window.location.href = `/pin.html?id=${result.pin.id}`;
    } catch (err) {
      showAlert(err.message);
      submitBtn.disabled = false;
      submitBtn.textContent = editPinId ? 'Save Changes' : 'Publish Pin';
    }
  });
});
