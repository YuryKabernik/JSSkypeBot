const { test, expect } = require('@playwright/test');
const Injection = require('../src/configuration/registerTypes.js');
const { AnswerDecision } = require('../src/features/messageAnswering/answerDecision.js');
const { IllnessAnswering } = require('../src/features/messageAnswering/illnessAnswering.js');
const { ReferenceRepository } = require('../src/storage/ReferenceRepository.js');
const { IterationRepository } = require('../src/storage/IterationRepository.js');
const { NotificationRepository } = require('../src/storage/NotificationRepository.js');
const { promptParser } = require('../src/middleware/prompt.js');
const remotePhrases = require('../src/features/messageAnswering/keyPhrases/remoteWorkPhrases.json');
const sickPhrases = require('../src/features/messageAnswering/keyPhrases/gotSickToday.json');

let originalGet;
let dbResult;
let dbError;
let errors;

test.beforeEach(() => {
    originalGet = Injection.getInstance;
    errors = [];
    dbError = null;
    const dependencies = {
        'Common.Logger': { logError: error => errors.push(error) },
        'Common.AnswersFormatter': {
            lookup: key => key,
            format: (key, values) => `${key}:${values.name}`
        },
        'Services.DbClient': {
            request: async () => {
                if (dbError) throw dbError;
                return dbResult;
            }
        }
    };
    Injection.getInstance = name => dependencies[name];
});

test.afterEach(() => {
    Injection.getInstance = originalGet;
});

test('group phrase and membership responses distinguish bot and users', () => {
    const decision = new AnswerDecision('bot');
    const illness = new IllnessAnswering();
    expect(decision.answerOnMembersRemoteWork(remotePhrases.startRemoteWork[0], 'Alice')).toBe(
        'doNotDenyYourselfAnything:Alice'
    );
    expect(decision.answerOnMembersRemoteWork('unmatched text', 'Alice')).toBeUndefined();
    expect(illness.isContainsIllnessPhrase(sickPhrases.sickToday[0])).toBe(true);
    expect(illness.getAnswerMessage(sickPhrases.sickToday[0])).toBe('getWellOnSickToday');
    expect(illness.isContainsIllnessPhrase('unmatched text')).toBe(false);
    expect(decision.answerToNewMember('bot')).toBe('botIntroductionSerious');
    expect(decision.answerToNewMember('user')).toBe('welcomToTheWLNTeam teamIntroduction');
    expect(decision.answerToRemovedMember('bot', 'Bot')).toBe('botRemoveLastWords');
    expect(decision.answerToRemovedMember('user', 'Alice')).toBe('goodbyeToTheUser:Alice');
});

test('private command middleware parses commands but ignores group messages', async () => {
    const privateContext = { activity: { conversation: { isGroup: false }, text: '-iteration' } };
    let called = 0;
    await promptParser(privateContext, async () => {
        called++;
    });
    expect(privateContext.commands).toEqual([{ name: 'iteration', value: null }]);
    const groupContext = { activity: { conversation: { isGroup: true }, text: '-iteration' } };
    await promptParser(groupContext, async () => {
        called++;
    });
    expect(groupContext.commands).toBeUndefined();
    expect(called).toBe(2);
});

test('repositories map database records and preserve failure behavior', async () => {
    dbResult = { recordset: [{ ConversationObject: '{"conversation":{"id":"c1"}}' }] };
    expect(await new ReferenceRepository().all()).toEqual([{ conversation: { id: 'c1' } }]);
    dbResult = { recordset: [{ ID: 'i1', Date: 'date', Path: 'path' }] };
    expect(await new IterationRepository().all()).toEqual([{ id: 'i1', date: 'date', path: 'path' }]);
    dbResult = { recordset: [{ Id: 'w1', ExecutionDate: 'date', UserMessage: 'message', CreationDate: 'created' }] };
    expect(await new NotificationRepository().all()).toEqual([
        { id: 'w1', date: 'date', message: 'message', creationDate: 'created' }
    ]);
    dbError = new Error('database unavailable');
    expect(await new IterationRepository().all()).toBeNull();
    await expect(new ReferenceRepository().all()).rejects.toThrow();
    expect(errors).toHaveLength(2);
});
