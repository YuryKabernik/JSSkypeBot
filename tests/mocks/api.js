const { createLogger } = require('./common.js');

function createApiMocks() {
    const calls = [];
    const handler = name => async value => {
        calls.push([name, value]);
    };
    return {
        calls,
        dependencies: {
            'Bot.SkypeBot': {
                iterationsNotification: {
                    addIterations: handler('iterations'),
                    schedule: handler('scheduleIterations')
                },
                weeklyReminder: {
                    add: handler('weekly'),
                    schedule: handler('scheduleWeekly')
                },
                run: handler('run')
            },
            'Bot.Adapter': {
                processActivity: async (req, res, callback) => {
                    await callback({ activity: req.body });
                    res.send(200, { accepted: true });
                }
            },
            'DAL.ReferenceRepository': { save: handler('reference') },
            'Common.Logger': createLogger()
        }
    };
}

function createResponse() {
    return {
        setHeader: () => {},
        writeHead(status) {
            this.status = status;
        },
        write(body) {
            this.body = body;
        },
        end: () => {}
    };
}

function createMessageActivity() {
    return {
        type: 'message',
        id: 'activity-1',
        serviceUrl: 'https://example.test',
        channelId: 'test',
        from: { id: 'user' },
        recipient: { id: 'bot' },
        conversation: { id: 'conversation' },
        text: 'hello'
    };
}

module.exports = { createApiMocks, createResponse, createMessageActivity };
