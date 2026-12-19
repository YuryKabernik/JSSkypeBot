function createDbClient() {
    const db = {
        result: undefined,
        error: undefined,
        async request() {
            if (db.error) throw db.error;
            return db.result;
        }
    };
    return db;
}

module.exports = { createDbClient };
