document.addEventListener('DOMContentLoaded', async () => {
  const user = await Pinlogic.loadCurrentUser();
  if (user) {
    window.location.href = '/';
    return;
  }

  const signupForm = document.getElementById('signupForm');
  const loginForm = document.getElementById('loginForm');
  const alertBox = document.getElementById('authAlert');

  function showAlert(message, type = 'error') {
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `alert-banner is-visible alert-banner--${type}`;
  }

  function clearAlert() {
    if (!alertBox) return;
    alertBox.textContent = '';
    alertBox.className = 'alert-banner';
  }

  function setFieldError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message || '';
  }

  const params = new URLSearchParams(window.location.search);
  const nextPath = params.get('next');
  const safeNext = nextPath && nextPath.startsWith('/') ? nextPath : '/';

  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlert();

      const username = document.getElementById('username').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      let valid = true;
      setFieldError('usernameError', '');
      setFieldError('emailError', '');
      setFieldError('passwordError', '');

      if (!/^[a-zA-Z0-9._]{3,30}$/.test(username)) {
        setFieldError('usernameError', 'Use 3-30 characters (letters, numbers, dots, underscores).');
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('emailError', 'Enter a valid email address.');
        valid = false;
      }
      if (password.length < 6) {
        setFieldError('passwordError', 'Password must be at least 6 characters.');
        valid = false;
      }
      if (!valid) return;

      const submitBtn = document.getElementById('signupSubmitBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating Account...';

      try {
        await Pinlogic.api('/api/auth/signup', {
          method: 'POST',
          body: { username, email, password },
        });
        window.location.href = safeNext;
      } catch (err) {
        showAlert(err.message, 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAlert();

      const identifier = document.getElementById('identifier').value.trim();
      const password = document.getElementById('password').value;

      setFieldError('identifierError', '');
      setFieldError('passwordError', '');

      let valid = true;
      if (!identifier) {
        setFieldError('identifierError', 'Enter your username or email.');
        valid = false;
      }
      if (!password) {
        setFieldError('passwordError', 'Enter your password.');
        valid = false;
      }
      if (!valid) return;

      const submitBtn = document.getElementById('loginSubmitBtn');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Logging In...';

      try {
        await Pinlogic.api('/api/auth/login', {
          method: 'POST',
          body: { identifier, password },
        });
        window.location.href = safeNext;
      } catch (err) {
        showAlert(err.message, 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Log In';
      }
    });
  }
});
