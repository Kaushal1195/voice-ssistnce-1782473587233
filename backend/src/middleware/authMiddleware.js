const jwt = require('jsonwebtoken');
const pool = require('../db');

// Ensure JWT_SECRET is loaded from environment variables
if (!process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in environment variables. Please check your .env file.');
  process.exit(1); // Exit the process if a critical environment variable is missing
}

/**
 * @desc Protects routes by verifying JWT token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */
const protect = async (req, res, next) => {
  let token;

  // Check if authorization header exists and starts with 'Bearer'
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from the database based on the token's payload (user_id)
      // Select only necessary fields, exclude password_hash
      const result = await pool.query(
        'SELECT user_id, username, email, profile_data FROM users WHERE user_id = $1',
        [decoded.id]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      // Attach the fetched user object to the request for subsequent middleware/controllers
      req.user = result.rows[0];
      next();
    } catch (error) {
      console.error('JWT verification error:', error.message);
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ message: 'Not authorized, token expired' });
      }
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

module.exports = { protect };
