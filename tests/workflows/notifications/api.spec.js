const { test, expect } = require('../../fixtures/api.js');
const { createLogger } = require('../../mocks/common.js');
const { createResponse } = require('../../mocks/api.js');
const { Notifications } = require('../../../src/presentation/api/endpoint/notifications.js');

test('notification routes pass payloads to storage and schedule them', async ({ request, api }) => {
    for (const [route, field, add, schedule] of [
        ['iterations', 'iterations', 'iterations', 'scheduleIterations'],
        ['weekly', 'weekEvents', 'weekly', 'scheduleWeekly']
    ]) {
        const payload = [{ date: '2030-01-02T03:04:05Z' }];
        const response = await request.post(`${api.url}/api/notify/${route}`, {
            data: { [field]: payload }
        });
        expect(response.status()).toBe(200);
        expect(await response.text()).toContain('New Iterations have been sheduled!');
        expect(api.calls.shift()).toEqual([add, payload]);
        const scheduled = api.calls.shift();
        expect(scheduled[0]).toBe(schedule);
        expect(typeof scheduled[1]).toBe('function');
    }
});

test('notification controllers write a 500 and rethrow downstream errors', async ({ dependencies }) => {
    const error = new Error('downstream failure');
    const fail = async () => {
        throw error;
    };
    Object.assign(dependencies, {
        'Bot.Adapter': {},
        'Bot.SkypeBot': {
            iterationsNotification: { addIterations: fail },
            weeklyReminder: { add: fail }
        },
        'Common.Logger': createLogger()
    });
    const controller = new Notifications();
    for (const method of ['iterations', 'weekly']) {
        const response = createResponse();
        await expect(controller[method]({ body: {} }, response)).rejects.toThrow('downstream failure');
        expect(response.status).toBe(500);
        expect(response.body).toContain('Unable to handle your request');
    }
});
