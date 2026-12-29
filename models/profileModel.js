// Profile model: the only place with SQL queries.
// Values are never put into the SQL text. The text has placeholders ($1, $2 ...)
// and the values go to PostgreSQL separately in an array.
const { pool } = require('../config/db');

// In LIKE patterns % and _ are special characters. Escape them, so they are searched as normal text.
function escapeLike(text) {
    return text.replace(/[\\%_]/g, '\\$&');
}

async function findAll() {
    const result = await pool.query('SELECT * FROM profiles ORDER BY id');
    return result.rows;
}

// ILIKE is LIKE that ignores upper and lower case
async function findByTitle(title) {
    const result = await pool.query(
        'SELECT * FROM profiles WHERE professional_title ILIKE $1 ORDER BY id',
        [`%${escapeLike(title)}%`]
    );
    return result.rows;
}

// Returns undefined if there is no profile with this id
async function findById(id) {
    const result = await pool.query('SELECT * FROM profiles WHERE id = $1', [id]);
    return result.rows[0];
}

// RETURNING * gives back the saved row with the generated id and created_at
async function create({ name, email, professional_title, bio }) {
    const result = await pool.query(
        `INSERT INTO profiles (name, email, professional_title, bio)
        VALUES ($1, $2, $3, $4)
        RETURNING *`,
        [name, email, professional_title, bio]
    );
    return result.rows[0];
}

// id and created_at are not in SET, so they stay the same
async function update(id, { name, email, professional_title, bio }) {
    const result = await pool.query(
        `UPDATE profiles
        SET name = $1, email = $2, professional_title = $3, bio = $4
        WHERE id = $5
        RETURNING *`,
        [name, email, professional_title, bio, id]
    );
    return result.rows[0];
}

// Returns true if a row was deleted
async function remove(id) {
    const result = await pool.query('DELETE FROM profiles WHERE id = $1', [id]);
    return result.rowCount > 0;
}

module.exports = { findAll, findByTitle, findById, create, update, remove };
