document.querySelector('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const message = document.querySelector('#message');
  message.textContent = 'Signing in…';
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Login failed.');
    location.href = '/account.html';
  } catch (error) {
    message.textContent = error.message;
  }
});
