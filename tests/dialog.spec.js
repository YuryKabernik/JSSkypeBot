const { test, expect } = require('@playwright/test');
const { MemoryStorage, TestAdapter } = require('botbuilder');
const Injection = require('../src/configuration/registerTypes.js');
const { StateManagement } = require('../src/configuration/dialogStateManagement.js');
const { SkypeBot } = require('../src/presentation/bot/bot.js');
const { promptParser } = require('../src/middleware/prompt.js');

let originalGet;
let adapter;
let saved;
let removed;

test.beforeEach(() => {
    originalGet = Injection.getInstance;
    saved = [];
    removed = [];
    const dependencies = {
        'DAL.InMemory': new MemoryStorage(),
        'DAL.IterationRepository': {
            all: async () => [{ id: 'iteration-1', path: '1.0', date: '2030-01-02T03:04:05Z' }],
            remove: async id => {
                removed.push(id);
            }
        },
        'SkypeBot.NewIteration': {
            addIterations: async iterations => {
                saved.push(...iterations);
            }
        }
    };
    Injection.getInstance = name => dependencies[name];
    dependencies['SkypeBot.State'] = new StateManagement();
    const bot = new SkypeBot('bot');
    adapter = new TestAdapter(async context => bot.run(context));
    adapter.use(promptParser);
});

test.afterEach(() => {
    Injection.getInstance = originalGet;
});

async function send(text) {
    await adapter.processActivity(text);
    const replies = adapter.activeQueue.splice(0);
    return replies
        .map(reply => reply.text)
        .filter(Boolean)
        .join('\n');
}

test('adding an iteration continues across turns and saves on confirmation', async () => {
    expect(await send('-iteration')).toContain('What iteration notification');
    expect(await send('not a choice')).toContain('not a valid choice');
    expect(await send('add')).toContain('new iteration path');
    expect(await send('2.5')).toContain('iteration notification date');
    expect(await send('tomorrow')).toContain('save & schedule');
    expect(await send('yes')).toContain('will be Added');
    expect(saved).toHaveLength(1);
    expect(saved[0].path).toBe('2.5');
    expect(new Date(saved[0].date).toString()).not.toBe('Invalid Date');
    expect(removed).toEqual([]);
});

test('cancelled add does not persist', async () => {
    await send('-iteration');
    await send('add');
    await send('2.5');
    await send('tomorrow');
    await send('no');
    expect(saved).toEqual([]);
    expect(removed).toEqual([]);
});

test('removing an iteration requires confirmation', async () => {
    await send('-iteration');
    expect(await send('remove')).toContain('iteration notification');
    expect(await send('1')).toContain('Should I remove');
    expect(await send('yes')).toContain('will be removed');
    expect(removed).toEqual(['iteration-1']);
    expect(saved).toEqual([]);
});

test('editing an iteration replaces it after confirmation', async () => {
    await send('-iteration');
    await send('edit');
    await send('1');
    await send('path');
    expect(await send('2.5')).toContain('Should I modify');
    expect(await send('yes')).toContain('will be modified');
    expect(removed).toEqual(['iteration-1']);
    expect(saved).toHaveLength(1);
    expect(saved[0].path).toBe(2.5);
});
