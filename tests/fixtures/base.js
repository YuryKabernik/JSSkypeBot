const { test: base, expect } = require('@playwright/test');
const Injection = require('../../src/configuration/registerTypes.js');

const test = base.extend({
    // Playwright requires destructuring the fixture dependencies.
    // eslint-disable-next-line no-empty-pattern
    dependencies: async ({}, use) => {
        const original = Injection.getInstance;
        const dependencies = {};
        Injection.getInstance = name => dependencies[name];
        try {
            await use(dependencies);
        } finally {
            Injection.getInstance = original;
        }
    }
});

module.exports = { test, expect };
