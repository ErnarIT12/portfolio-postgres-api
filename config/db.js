// Database connection: loads .env and creates one shared connection pool
require('dotenv').config({ quiet: true });
const { Pool, types } = require('pg');

const EXPECTED_DATABASE = 'portfolio_db';

// TIMESTAMP has no time zone, but pg turns it into a Date using the time zone of Node.js.
// If PostgreSQL has another time zone, created_at in the API is wrong by some hours.
// So the value is returned as text, exactly as it is saved in the table.
types.setTypeParser(types.builtins.TIMESTAMP, (value) => value);

// The pool keeps several open connections and gives a free one to every query.
// All files import this object, so there is only one pool in the whole app.
const pool = new Pool({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT),
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    // Do not wait forever if PostgreSQL does not answer
    connectionTimeoutMillis: 5000
});

// A connection that is not used right now can break too (for example, PostgreSQL was restarted).
// Without this listener the error would stop the whole Node.js process.
pool.on('error', (err) => {
    console.error('Idle database connection was lost:', err.code || 'unknown error');
});

// Runs before Express starts: checks that we are connected to the right database
async function checkConnection() {
    const result = await pool.query('SELECT current_database() AS db');
    const { db } = result.rows[0];

    if (db !== EXPECTED_DATABASE) {
        throw new Error(`Wrong database: expected ${EXPECTED_DATABASE}, got ${db}`);
    }
    return db;
}

module.exports = { pool, checkConnection };
