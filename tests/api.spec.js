const { test, expect } = require('@playwright/test');
const restify = require('restify');
const Injection = require('../src/configuration/registerTypes.js');
const { apiRoutes } = require('../src/presentation/api/api.js');
const { Notifications } = require('../src/presentation/api/endpoint/notifications.js');

let server;
let url;
let calls;
let fail;

test.beforeEach(async () => {
    calls = [];
    fail = false;
    const handler = name => async value => {
        calls.push([name, value]);
        if (fail) throw new Error('downstream failure');
    };
    const bot = {
        iterationsNotification: { addIterations: handler('iterations'), schedule: handler('scheduleIterations') },
        weeklyReminder: { add: handler('weekly'), schedule: handler('scheduleWeekly') },
        run: handler('run')
    };
    const dependencies = {
        'Bot.SkypeBot': bot,
        'Bot.Adapter': {
            processActivity: async (req, res, callback) => {
                await callback({ activity: req.body });
                res.send(200, { accepted: true });
            }
        },
        'DAL.ReferenceRepository': { save: handler('reference') },
        'Common.Logger': { logInfo: () => {} }
    };
    const original = Injection.getInstance;
    Injection.getInstance = name => dependencies[name];
    try {
        server = restify.createServer();
        server.use(restify.plugins.bodyParser({ mapParams: false }));
        apiRoutes(server.router);
    } finally {
        Injection.getInstance = original;
    }
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    url = `http://127.0.0.1:${server.address().port}`;
});

test.afterEach(async () => {
    await new Promise((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
});

test('notification routes pass payloads to storage and schedule them', async ({ request }) => {
    for (const [route, field, add, schedule] of [
        ['iterations', 'iterations', 'iterations', 'scheduleIterations'],
        ['weekly', 'weekEvents', 'weekly', 'scheduleWeekly']
    ]) {
        const payload = [{ date: '2030-01-02T03:04:05Z' }];
        const response = await request.post(`${url}/api/notify/${route}`, { data: { [field]: payload } });
        expect(response.status()).toBe(200);
        expect(await response.text()).toContain('New Iterations have been sheduled!');
        expect(calls.shift()).toEqual([add, payload]);
        const scheduled = calls.shift();
        expect(scheduled[0]).toBe(schedule);
        expect(typeof scheduled[1]).toBe('function');
    }
});

test('notification controllers write a 500 and rethrow downstream errors', async () => {
    const original = Injection.getInstance;
    const error = new Error('downstream failure');
    const dependencies = {
        'Bot.Adapter': {},
        'Bot.SkypeBot': {
            iterationsNotification: {
                addIterations: async () => {
                    throw error;
                }
            },
            weeklyReminder: {
                add: async () => {
                    throw error;
                }
            }
        },
        'Common.Logger': { logInfo: () => {} }
    };
    Injection.getInstance = name => dependencies[name];
    let controller;
    try {
        controller = new Notifications();
    } finally {
        Injection.getInstance = original;
    }
    for (const method of ['iterations', 'weekly']) {
        const response = {
            setHeader: () => {},
            writeHead(status) {
                this.status = status;
            },
            write(body) {
                this.body = body;
            },
            end: () => {}
        };
        await expect(controller[method]({ body: {} }, response)).rejects.toThrow('downstream failure');
        expect(response.status).toBe(500);
        expect(response.body).toContain('Unable to handle your request');
    }
});

test('message route saves the conversation reference before invoking the bot', async ({ request }) => {
    const activity = {
        type: 'message',
        id: 'activity-1',
        serviceUrl: 'https://example.test',
        channelId: 'test',
        from: { id: 'user' },
        recipient: { id: 'bot' },
        conversation: { id: 'conversation' },
        text: 'hello'
    };
    const response = await request.post(`${url}/api/messages`, { data: activity });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ accepted: true });
    expect(calls.map(call => call[0])).toEqual(['reference', 'run']);
    expect(calls[0][1].conversation.id).toBe('conversation');
    expect(calls[1][1].activity).toEqual(activity);
});
