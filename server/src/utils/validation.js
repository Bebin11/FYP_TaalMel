const ALLOWED_SIGNUP_ROLES = new Set(['musician', 'venue_owner', 'organiser']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Strip ASCII control characters to prevent log/header injection
function sanitizeString(value) {
  if (typeof value !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return { error: 'Password must be at least 8 characters' };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return { error: 'Password must include uppercase, lowercase, and a number' };
  }
  return null;
}

function validateRegisterInput({ email, password, displayName, roles }) {
  const cleanEmail = sanitizeString(email).toLowerCase();
  const cleanName = sanitizeString(displayName);

  if (!EMAIL_RE.test(cleanEmail)) {
    return { error: 'Valid email is required' };
  }

  if (cleanName.length < 2 || cleanName.length > 80) {
    return { error: 'Display name must be between 2 and 80 characters' };
  }

  const invalid = validatePassword(password);
  if (invalid) return invalid;

  const requestedRoles = Array.isArray(roles) && roles.length > 0 ? roles : ['musician'];
  const uniqueRoles = [...new Set(requestedRoles)];

  for (const role of uniqueRoles) {
    if (!ALLOWED_SIGNUP_ROLES.has(role)) {
      return { error: `Invalid role: ${role}` };
    }
  }

  return {
    data: {
      email: cleanEmail,
      displayName: cleanName,
      password,
      roles: uniqueRoles,
    },
  };
}

module.exports = { validatePassword, validateRegisterInput, sanitizeString, ALLOWED_SIGNUP_ROLES };
