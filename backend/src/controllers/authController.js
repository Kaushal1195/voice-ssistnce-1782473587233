const pool = require('../db');
const bcrypt = require('bcryptjs'); // Using bcryptjs as per instructions
const jwt = require('jsonwebtoken');

// Ensure JWT_SECRET and JWT_EXPIRES_IN are loaded from environment variables
if (!process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET is not defined in environment variables. Please check your .env file.');
  process.exit(1);
}
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h'; // Default to 1 hour if not set

/**
 * @desc Helper function to generate a JWT token
 * @param {string} id - User ID to be included in the token payload
 * @returns {string} - Signed JWT token
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

/**
 * @desc Register a new user
 * @route POST /api/auth/register
 * @access Public
 */
const registerUser = async (req, res) => {
  const { username, email, password } = req.body;

  // Basic validation
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Please enter all required fields: username, email, and password.' });
  }

  try {
    // Check if a user with the given email or username already exists
    const userExists = await pool.query(
      'SELECT user_id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (userExists.rows.length > 0) {
      return res.status(400).json({ message: 'A user with that email or username already exists.' });
    }

    // Hash password using bcryptjs
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert new user into the database
    const newUserResult = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id, username, email, created_at',
      [username, email, hashedPassword]
    );

    const user = newUserResult.rows[0];

    // Respond with user data and a JWT token
    res.status(201).json({
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      token: generateToken(user.user_id),
    });
  } catch (error) {
    console.error('Error during user registration:', error.message);
    res.status(500).json({ message: 'Server error during registration. Please try again later.' });
  }
};

/**
 * @desc Authenticate a user and get a token
 * @route POST /api/auth/login
 * @access Public
 */
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  // Basic validation
  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter both email and password.' });
  }

  try {
    // Retrieve user by email
    const userResult = await pool.query(
      'SELECT user_id, username, email, password_hash FROM users WHERE email = $1',
      [email]
    );

    const user = userResult.rows[0];

    // Check if user exists and password matches
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // Update last login timestamp
    await pool.query(
      'UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [user.user_id]
    );

    // Respond with user data and a JWT token
    res.status(200).json({
      user_id: user.user_id,
      username: user.username,
      email: user.email,
      token: generateToken(user.user_id),
    });
  } catch (error) {
    console.error('Error during user login:', error.message);
    res.status(500).json({ message: 'Server error during login. Please try again later.' });
  }
};

/**
 * @desc Get current authenticated user's profile
 * @route GET /api/auth/me
 * @access Private
 */
const getMe = async (req, res) => {
  // The `req.user` object is populated by the `protect` middleware
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized, user data not found in request.' });
  }

  // Destructure relevant user data from req.user
  const { user_id, username, email, profile_data } = req.user;

  res.status(200).json({
    user_id,
    username,
    email,
    profile_data, // Includes flexible profile data like target job roles/industries
  });
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
};
