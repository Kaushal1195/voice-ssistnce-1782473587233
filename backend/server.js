const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes'); // Import new user routes
const interviewRoutes = require('./src/routes/interviewRoutes'); // Import new interview routes
const pool = require('./src/db'); // Import the database connection pool

// Load environment variables from .env file
dotenv.config();

const app = express();

// Middleware
app.use(cors()); // Enable CORS for all origins (consider restricting in production)
app.use(express.json()); // Body parser for JSON requests

// Database connection test (optional, but good for startup verification)
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Database connection test failed:', err.stack);
    process.exit(1); // Exit if database connection fails at startup
  }
  console.log('Database connection test successful:', res.rows[0].now);
});

// Mount authentication routes
app.use('/api/auth', authRoutes);

// Mount core application routes
app.use('/api/users', userRoutes); // User profile routes
app.use('/api', interviewRoutes); // Interview related routes (e.g., /api/interviews, /api/interview-types)

// Basic root route for API status check
app.get('/', (req, res) => {
  res.send('Voice Assistance Interview System Backend API is running!');
});

// Generic error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack); // Log the error stack for debugging
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Access API at http://localhost:${PORT}/api`);
});
