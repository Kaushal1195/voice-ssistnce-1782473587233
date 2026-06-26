# Use a lightweight Node.js image
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json (if available)
# to leverage Docker cache for dependencies
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code
COPY . .

# Ensure the database schema.sql is available for migration
# Assuming schema.sql is in a 'database' folder one level up from backend
COPY ../database/schema.sql ./database/schema.sql

# Expose the port the app runs on
EXPOSE 3000

# Command to run the application
# Run migrations before starting the server
CMD ["sh", "-c", "node migrate.js && npm start"]
