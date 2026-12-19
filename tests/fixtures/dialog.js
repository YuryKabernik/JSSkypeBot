const { TestAdapter, MemoryStorage } = require('botbuilder');
const { test: base, expect } = require('./sqlite.js');
const { createLogger, createFormatter } = require('../mocks/common.js');
const { StateManagement } = require('../../src/configuration/dialogStateManagement.js');
const { SkypeBot } = require('../../src/presentation/bot/bot.js');
const { promptParser } = require('../../src/middleware/prompt.js');
const { NewIteration } = require('../../src/features/proactiveMessaging/iterationUpdate/newIteration.js');

const test = base.extend({
    dialog: async ({ dependencies, sqlite }, use) => {
        const appId = process.env.MICROSOFT_APP_ID;
        try {
            process.env.MICROSOFT_APP_ID = '12345678-1234-4234-8234-123456789abc';
            Object.assign(dependencies, {
                'DAL.InMemory': new MemoryStorage(),
                'DAL.IterationRepository': sqlite.repository,
                'DAL.ReferenceRepository': { all: async () => [] },
                'Common.Logger': createLogger(),
                'Common.AnswersFormatter': createFormatter()
            });
            dependencies['SkypeBot.NewIteration'] = new NewIteration();
            dependencies['SkypeBot.State'] = new StateManagement();
            const bot = new SkypeBot('bot');
            const adapter = new TestAdapter(async context => bot.run(context));
            adapter.use(promptParser);
            const send = async text => {
                await adapter.processActivity(text);
                return adapter.activeQueue
                    .splice(0)
                    .map(reply => reply.text)
                    .filter(Boolean)
                    .join('\n');
            };
            await use({ send, iterations: sqlite.repository });
        } finally {
            if (appId === undefined) delete process.env.MICROSOFT_APP_ID;
            else process.env.MICROSOFT_APP_ID = appId;
        }
    }
});

module.exports = { test, expect };
