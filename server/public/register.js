document.querySelector('#register-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const message = document.querySelector('#message');
  message.textContent = 'Creating account…';
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: form.get('displayName'),
        email: form.get('email'),
        password: form.get('password'),
        roles: ['musician'],
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Registration failed.');
    const target = new URL('/check-email.html', location.origin);
    target.searchParams.set('email', form.get('email'));
    if (result.demoVerificationUrl) {
      target.searchParams.set('token', new URL(result.demoVerificationUrl).searchParams.get('token'));
    }
    location.href = target;
  } catch (error) {
    message.textContent = error.message;
  }
});
