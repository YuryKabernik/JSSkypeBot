const { TestAdapter } = require('botbuilder');
const { test: base, expect } = require('./base.js');
const { createDialogMocks } = require('../mocks/dialog.js');
const { StateManagement } = require('../../src/configuration/dialogStateManagement.js');
const { SkypeBot } = require('../../src/presentation/bot/bot.js');
const { promptParser } = require('../../src/middleware/prompt.js');

const test = base.extend({
    dialog: async ({ dependencies }, use) => {
        const mocks = createDialogMocks();
        Object.assign(dependencies, mocks.dependencies);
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
        await use({ send, saved: mocks.saved, removed: mocks.removed });
    }
});

module.exports = { test, expect };
