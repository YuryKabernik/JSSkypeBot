const { DatabaseSync } = require('node:sqlite');
const { test: base, expect } = require('./base.js');

const test = base.extend({
    // eslint-disable-next-line no-empty-pattern
    sqlite: async ({}, use) => {
        const db = new DatabaseSync(':memory:');
        try {
            db.exec(`
                CREATE TABLE iterations (
                    id TEXT PRIMARY KEY,
                    path TEXT NOT NULL,
                    date TEXT NOT NULL
                )
            `);
            const repository = {
                async all() {
                    return db.prepare('SELECT id, path, date FROM iterations ORDER BY rowid').all();
                },
                async save({ id, data }) {
                    db.prepare('INSERT INTO iterations (id, path, date) VALUES (?, ?, ?)').run(
                        id,
                        String(data.path),
                        new Date(data.date).toISOString()
                    );
                },
                async remove(id) {
                    db.prepare('DELETE FROM iterations WHERE id = ?').run(id);
                }
            };
            await use({ db, repository });
        } finally {
            db.close();
        }
    }
});

module.exports = { test, expect };
