const { test, expect } = require('@playwright/test');
const cron = require('node-cron');
const Injection = require('../src/configuration/registerTypes.js');
const { cronDateExpression } = require('../src/features/proactiveMessaging/utils/cronDateExpression.js');
const { cronWeekExpression } = require('../src/features/proactiveMessaging/utils/cronWeekExpression.js');
const { HolidaySheduler } = require('../src/features/proactiveMessaging/holidayReminder/holidayScheduler.js');
const { Сongratulator } = require('../src/features/proactiveMessaging/birthdayCongratulation/congratulator.js');
const { NewIteration } = require('../src/features/proactiveMessaging/iterationUpdate/newIteration.js');
const { WeeklyReminder } = require('../src/features/proactiveMessaging/weeklyReminder/weeklyReminder.js');
const { restoreScheduledEventsAsync } = require('../src/startup/restore.js');

let originalGet;
let originalSchedule;
let jobs;
let references;
let timezone;
let appId;

test.beforeEach(() => {
    originalGet = Injection.getInstance;
    originalSchedule = cron.schedule;
    timezone = process.env.Timezone;
    appId = process.env.MICROSOFT_APP_ID;
    process.env.Timezone = 'UTC';
    process.env.MICROSOFT_APP_ID = '12345678-1234-4234-8234-123456789abc';
    jobs = [];
    references = [
        { conversation: { id: 'group', isGroup: true } },
        { conversation: { id: 'private', isGroup: false } }
    ];
    const dependencies = {
        'Common.Logger': { logInfo: () => {}, logError: () => {} },
        'Common.AnswersFormatter': { lookup: () => 'default', format: () => 'iteration message' },
        'DAL.ReferenceRepository': { all: async () => references },
        'DAL.IterationRepository': { all: async () => [{ id: 'i1', date: '2030-01-02T03:04:05Z', path: '1' }] },
        'DAL.NotificationRepository': {
            all: async () => [{ id: 'w1', date: '2030-01-02T03:04:05Z', message: 'reminder' }]
        }
    };
    Injection.getInstance = name => dependencies[name];
    cron.schedule = (expression, callback, options) => {
        const job = {
            expression,
            callback,
            options,
            destroyed: false,
            destroy() {
                this.destroyed = true;
            }
        };
        jobs.push(job);
        return job;
    };
});

test.afterEach(() => {
    Injection.getInstance = originalGet;
    cron.schedule = originalSchedule;
    if (timezone === undefined) delete process.env.Timezone;
    else process.env.Timezone = timezone;
    if (appId === undefined) delete process.env.MICROSOFT_APP_ID;
    else process.env.MICROSOFT_APP_ID = appId;
});

test('date expressions use the local clock at the year boundary', () => {
    expect(cronDateExpression({ date: '2030-01-01T00:01:02Z' })).toBe('2 1 0 1 January *');
    expect(cronWeekExpression('2030-01-01T00:01:02Z')).toBe('1 0 * * 2');
});

test('restoration schedules jobs and preserves current duplicate behavior', async () => {
    const date = '2030-01-02T03:04:05Z';
    const bot = {
        holidays: new HolidaySheduler([{ date, name: 'Holiday', selebration: 'Celebrate' }]),
        congratulator: new Сongratulator([{ date, name: 'Alice' }]),
        weeklyReminder: new WeeklyReminder(),
        iterationsNotification: new NewIteration()
    };
    const sent = [];
    const deliver = (reference, callback) =>
        callback({ sendActivity: text => sent.push([reference.conversation.id, text]) });
    const errors = [];
    await restoreScheduledEventsAsync(bot, deliver, error => errors.push(error));
    expect(errors).toEqual([]);
    expect(jobs).toHaveLength(7);
    expect(jobs.every(job => job.options.timezone === 'UTC')).toBe(true);
    expect(jobs.filter(job => !job.destroyed)).toHaveLength(6);
    for (const job of jobs.filter(job => !job.destroyed)) await job.callback();
    expect(sent).toContainEqual(['group', 'Holiday']);
    expect(sent).toContainEqual(['private', 'Celebrate']);
    expect(sent).toContainEqual(['group', 'С днём рождения, *Alice*!']);
    expect(sent).toContainEqual(['group', 'reminder']);
    expect(sent).toContainEqual(['private', 'reminder']);
    expect(sent).toContainEqual(['group', 'iteration message']);
    expect(sent).not.toContainEqual(['private', 'iteration message']);
    await bot.holidays.schedule(deliver);
    expect(jobs.slice(-2).every(job => job.destroyed)).toBe(true);
});
