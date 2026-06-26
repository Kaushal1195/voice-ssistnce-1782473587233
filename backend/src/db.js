const { Pool } = require('pg');

// Use environment variable for connection string
// Default to Docker Compose DB if not set, for local development outside Docker
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/generated_db';

const pool = new Pool({
  connectionString: connectionString,
});

pool.on('connect', () => {
  console.log('Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  // Terminate the process if there's a critical database error
  process.exit(-1);
});

module.exports = pool;
