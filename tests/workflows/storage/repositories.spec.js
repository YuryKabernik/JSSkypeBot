const { test, expect } = require('../../fixtures/base.js');
const { createLogger } = require('../../mocks/common.js');
const { createDbClient } = require('../../mocks/database.js');
const { ReferenceRepository } = require('../../../src/storage/ReferenceRepository.js');
const { IterationRepository } = require('../../../src/storage/IterationRepository.js');
const { NotificationRepository } = require('../../../src/storage/NotificationRepository.js');

test('repositories map database records and preserve failure behavior', async ({ dependencies }) => {
    const logger = createLogger();
    const db = createDbClient();
    Object.assign(dependencies, {
        'Common.Logger': logger,
        'Services.DbClient': db
    });
    db.result = {
        recordset: [{ ConversationObject: '{"conversation":{"id":"c1"}}' }]
    };
    expect(await new ReferenceRepository().all()).toEqual([{ conversation: { id: 'c1' } }]);
    db.result = { recordset: [{ ID: 'i1', Date: 'date', Path: 'path' }] };
    expect(await new IterationRepository().all()).toEqual([{ id: 'i1', date: 'date', path: 'path' }]);
    db.result = {
        recordset: [
            {
                Id: 'w1',
                ExecutionDate: 'date',
                UserMessage: 'message',
                CreationDate: 'created'
            }
        ]
    };
    expect(await new NotificationRepository().all()).toEqual([
        { id: 'w1', date: 'date', message: 'message', creationDate: 'created' }
    ]);
    db.error = new Error('database unavailable');
    expect(await new IterationRepository().all()).toBeNull();
    await expect(new ReferenceRepository().all()).rejects.toThrow();
    expect(logger.errors).toHaveLength(2);
});
