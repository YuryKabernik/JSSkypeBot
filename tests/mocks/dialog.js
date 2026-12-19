const { MemoryStorage } = require('botbuilder');

function createDialogMocks() {
    const saved = [];
    const removed = [];
    return {
        saved,
        removed,
        dependencies: {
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
        }
    };
}

module.exports = { createDialogMocks };
