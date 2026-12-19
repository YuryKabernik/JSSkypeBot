const cron = require('node-cron');
const { test: base, expect } = require('./base.js');
const { createSchedulingMocks } = require('../mocks/scheduling.js');

const test = base.extend({
    scheduling: async ({ dependencies }, use) => {
        const originalSchedule = cron.schedule;
        const timezone = process.env.Timezone;
        const appId = process.env.MICROSOFT_APP_ID;
        const mocks = createSchedulingMocks();
        Object.assign(dependencies, mocks.dependencies);
        try {
            process.env.Timezone = 'UTC';
            process.env.MICROSOFT_APP_ID = '12345678-1234-4234-8234-123456789abc';
            cron.schedule = mocks.schedule;
            await use(mocks);
        } finally {
            cron.schedule = originalSchedule;
            if (timezone === undefined) delete process.env.Timezone;
            else process.env.Timezone = timezone;
            if (appId === undefined) delete process.env.MICROSOFT_APP_ID;
            else process.env.MICROSOFT_APP_ID = appId;
        }
    }
});

module.exports = { test, expect };
