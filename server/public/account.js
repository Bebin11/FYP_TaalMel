const message = document.querySelector('#message');
let csrfToken = '';

fetch('/api/auth/me', { credentials: 'same-origin' })
  .then(async (response) => {
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Please log in.');
    csrfToken = result.csrfToken;
    const roles = result.user.roles.map((role) => `${role.role} (${role.status})`).join(', ');
    message.textContent = `Signed in as ${result.user.displayName} (${result.user.email}). Roles: ${roles}.`;
    document.querySelector('#logout').hidden = false;
  })
  .catch((error) => {
    message.textContent = error.message;
    if (error.message === 'Authentication required') location.href = '/login.html';
  });

document.querySelector('#logout').addEventListener('click', async () => {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    headers: { 'X-CSRF-Token': csrfToken },
    credentials: 'same-origin',
  });
  if (response.ok) location.href = '/login.html';
  else message.textContent = 'Could not log out.';
});
