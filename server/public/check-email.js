const emailInput = document.querySelector('#resend-form [name="email"]');
const email = new URLSearchParams(location.search).get('email') || '';
emailInput.value = email;
document.querySelector('#email').textContent = email ? `A verification email was requested for ${email}.` : '';

document.querySelector('#resend-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = document.querySelector('#message');
  message.textContent = 'Sending…';
  try {
    const response = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: emailInput.value }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not send verification email.');
    message.textContent = result.message;
  } catch (error) {
    message.textContent = error.message;
  }
});
