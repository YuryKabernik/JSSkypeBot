const { test, expect } = require('@playwright/test');
const cron = require('node-cron');
const { cronDateExpression } = require('../../../src/features/proactiveMessaging/utils/cronDateExpression.js');
const { cronWeekExpression } = require('../../../src/features/proactiveMessaging/utils/cronWeekExpression.js');

test('date expressions use the local clock at the year boundary', () => {
    expect(cronDateExpression({ date: '2030-01-01T00:01:02Z' })).toBe('2 1 0 1 January *');
    expect(cronWeekExpression('2030-01-01T00:01:02Z')).toBe('1 0 * * 2');
});

test('the installed cron runtime accepts application expressions and time zones', async () => {
    const expressions = [
        cronDateExpression({ date: '2030-01-02T03:04:05Z' }),
        cronWeekExpression('2030-01-02T03:04:05Z')
    ];
    for (const expression of expressions) {
        expect(cron.validate(expression)).toBe(true);
        const job = cron.schedule(expression, () => {}, {
            timezone: 'Europe/Minsk'
        });
        try {
            expect(job.getNextRun()).toBeInstanceOf(Date);
        } finally {
            await job.destroy();
        }
    }
});
