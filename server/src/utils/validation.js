const ALLOWED_SIGNUP_ROLES = new Set(['musician', 'venue_owner', 'organiser']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput({ email, password, displayName, roles }) {
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return { error: 'Valid email is required' };
  }

  if (typeof displayName !== 'string' || displayName.trim().length < 2 || displayName.trim().length > 80) {
    return { error: 'Display name must be between 2 and 80 characters' };
  }

  if (typeof password !== 'string' || password.length < 8) {
    return { error: 'Password must be at least 8 characters' };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return { error: 'Password must include uppercase, lowercase, and a number' };
  }

  const requestedRoles = Array.isArray(roles) && roles.length > 0 ? roles : ['musician'];
  const uniqueRoles = [...new Set(requestedRoles)];

  for (const role of uniqueRoles) {
    if (!ALLOWED_SIGNUP_ROLES.has(role)) {
      return { error: `Invalid role: ${role}` };
    }
  }

  return {
    data: {
      email: email.trim().toLowerCase(),
      displayName: displayName.trim(),
      password,
      roles: uniqueRoles,
    },
  };
}

module.exports = { validateRegisterInput, ALLOWED_SIGNUP_ROLES };
