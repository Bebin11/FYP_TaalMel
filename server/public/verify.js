const token = new URLSearchParams(location.search).get('token');
const message = document.querySelector('#message');

if (!token) {
  message.textContent = 'The verification link is missing a token.';
} else {
  fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
    .then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Verification failed.');
      message.textContent = result.message;
    })
    .catch((error) => {
      message.textContent = error.message;
    });
}
