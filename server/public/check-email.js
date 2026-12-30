const emailInput = document.querySelector('#resend-form [name="email"]');
const email = new URLSearchParams(location.search).get('email') || '';
emailInput.value = email;
document.querySelector('#email').textContent = email ? `A verification email was requested for ${email}.` : '';
const demoToken = new URLSearchParams(location.search).get('token');
if (demoToken) {
  const link = document.createElement('a');
  link.href = `/verify.html?token=${encodeURIComponent(demoToken)}`;
  link.textContent = 'Open the demo verification link';
  document.querySelector('#email').append(' ', link);
}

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
    if (result.demoVerificationUrl) {
      const link = document.createElement('a');
      link.href = `/verify.html?token=${encodeURIComponent(new URL(result.demoVerificationUrl).searchParams.get('token'))}`;
      link.textContent = 'Open the demo verification link';
      message.append(' ', link);
    }
  } catch (error) {
    message.textContent = error.message;
  }
});
