const restify = require('restify');
const { test: base, expect } = require('./base.js');
const { createApiMocks } = require('../mocks/api.js');
const { apiRoutes } = require('../../src/presentation/api/api.js');

const test = base.extend({
    api: async ({ dependencies }, use) => {
        const mocks = createApiMocks();
        Object.assign(dependencies, mocks.dependencies);
        const server = restify.createServer();
        server.use(restify.plugins.bodyParser({ mapParams: false }));
        apiRoutes(server.router);
        try {
            await new Promise((resolve, reject) => {
                server.once('error', reject);
                server.listen(0, '127.0.0.1', () => {
                    server.removeListener('error', reject);
                    resolve();
                });
            });
            await use({
                url: `http://127.0.0.1:${server.address().port}`,
                calls: mocks.calls
            });
        } finally {
            if (server.listening) {
                await new Promise((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
            }
        }
    }
});

module.exports = { test, expect };
