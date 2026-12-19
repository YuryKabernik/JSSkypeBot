const { test, expect } = require('@playwright/test');
const cron = require('node-cron');
const { cronDateExpression } = require('../src/features/proactiveMessaging/utils/cronDateExpression.js');
const { cronWeekExpression } = require('../src/features/proactiveMessaging/utils/cronWeekExpression.js');

test('the installed cron runtime accepts application expressions and time zones', async () => {
    const expressions = [
        cronDateExpression({ date: '2030-01-02T03:04:05Z' }),
        cronWeekExpression('2030-01-02T03:04:05Z')
    ];
    for (const expression of expressions) {
        expect(cron.validate(expression)).toBe(true);
        const job = cron.schedule(expression, () => {}, { timezone: 'Europe/Minsk' });
        try {
            expect(job.getNextRun()).toBeInstanceOf(Date);
        } finally {
            await job.destroy();
        }
    }
});
