const crypto = require('crypto');
require('dotenv').config();

const ADMIN_ID = parseInt(process.env.ADMIN_ID);
const BOT_TOKEN = process.env.BOT_TOKEN;

function validateInitData(initData) {
  if (!initData) {
    console.log('🔒 Security: No initialization data provided');
    return null;
  }

  const params = Object.fromEntries(new URLSearchParams(initData));
  const hash = params.hash;
  delete params.hash;

  const keys = Object.keys(params).sort();
  const dataCheckString = keys
    .map(key => `${key}=${params[key]}`)
    .join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const hmac = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  if (hmac !== hash) {
    console.log('🔒 Security: Hash mismatch');
    return null;
  }

  const user = JSON.parse(params.user);
  
  if (user.id !== ADMIN_ID) {
    console.warn(`🔒 Security: ID mismatch (Expected ${ADMIN_ID}, got ${user.id})`);
    return null;
  }

  return user;
}

const authMiddleware = (req, res, next) => {
  const initData = req.headers['x-telegram-init-data'];
  const user = validateInitData(initData);

  if (!user) {
    return res.status(403).json({ error: 'Access denied' });
  }

  req.user = user;
  next();
};

module.exports = { validateInitData, authMiddleware };
