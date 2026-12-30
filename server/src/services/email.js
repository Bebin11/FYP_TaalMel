const config = require('../config');

function sendVerificationEmail(_to, token) {
  const link = `${config.clientUrl}/verify-email?token=${token}`;
  if (config.nodeEnv === 'development') {
    console.log(`[email] Verification link: ${link}`);
  }
  return link;
}

module.exports = { sendVerificationEmail };
