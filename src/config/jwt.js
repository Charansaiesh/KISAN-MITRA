const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret?.trim()) {
  throw new Error('JWT_SECRET is required. Set it in the server environment before starting.');
}

module.exports = jwtSecret;
