const express = require('express');
const { pool, checkConnection } = require('./config/db');
const logger = require('./middleware/logger');
const profileRoutes = require('./routes/profileRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = 3000;

// Custom logger goes first, so every request is logged (even one with broken JSON)
app.use(logger);
// Parse JSON bodies (Content-Type: application/json) into req.body
app.use(express.json());

app.use('/api/profiles', profileRoutes);

// These two go last: 404 for unknown routes, then the error handler
app.use(notFound);
app.use(errorHandler);

// Closes the pool and stops the program with an error code.
// process.exit() is needed because a failed login can leave an open connection for a minute.
async function stop() {
    await pool.end();
    process.exit(1);
}

// Express starts only after the database check
async function startServer() {
    try {
        const db = await checkConnection();
        console.log(`Connected to database: ${db}`);
    } catch (err) {
        // PostgreSQL messages can contain the user name, so if there is an error code, only the code is printed
        console.error(`Database connection failed (${err.code || err.message}). Check PostgreSQL and the .env file.`);
        return stop();
    }

    app.listen(PORT, (err) => {
        // Express 5 calls this function even if the server could not start
        if (err) {
            console.error(`Server did not start (${err.code}). Is port ${PORT} already in use?`);
            return stop();
        }
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}

startServer();
