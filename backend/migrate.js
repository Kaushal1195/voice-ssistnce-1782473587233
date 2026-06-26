const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Use environment variable for connection string
// Default to Docker Compose DB if not set, for local development outside Docker
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/generated_db';
const schemaFilePath = path.join(__dirname, 'database/schema.sql'); // Adjusted path for Dockerfile context

async function migrate() {
    const client = new Client({
        connectionString: connectionString,
    });

    try {
        await client.connect();
        console.log('Connected to PostgreSQL database.');

        // Check if schema.sql exists
        if (!fs.existsSync(schemaFilePath)) {
            console.error(`Error: schema.sql not found at ${schemaFilePath}`);
            process.exit(1);
        }

        const schemaSql = fs.readFileSync(schemaFilePath, 'utf8');
        console.log(`Executing schema from ${schemaFilePath}...`);

        // Execute the SQL schema
        await client.query(schemaSql);
        console.log('Database schema migration completed successfully.');

    } catch (err) {
        console.error('Error during database migration:', err);
        process.exit(1); // Exit with a non-zero code to indicate failure
    } finally {
        await client.end();
        console.log('Disconnected from PostgreSQL database.');
    }
}

// Execute the migration script
migrate();
