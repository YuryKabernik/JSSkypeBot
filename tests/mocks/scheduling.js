const { createLogger } = require('./common.js');

function createSchedulingMocks() {
    const jobs = [];
    const sent = [];
    const references = [
        { conversation: { id: 'group', isGroup: true } },
        { conversation: { id: 'private', isGroup: false } }
    ];
    return {
        jobs,
        sent,
        references,
        schedule(expression, callback, options) {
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
        },
        deliver: (reference, callback) =>
            callback({
                sendActivity: text => sent.push([reference.conversation.id, text])
            }),
        dependencies: {
            'Common.Logger': createLogger(),
            'Common.AnswersFormatter': {
                lookup: () => 'default',
                format: () => 'iteration message'
            },
            'DAL.ReferenceRepository': { all: async () => references },
            'DAL.IterationRepository': {
                all: async () => [{ id: 'i1', date: '2030-01-02T03:04:05Z', path: '1' }]
            },
            'DAL.NotificationRepository': {
                all: async () => [{ id: 'w1', date: '2030-01-02T03:04:05Z', message: 'reminder' }]
            }
        }
    };
}

module.exports = { createSchedulingMocks };
