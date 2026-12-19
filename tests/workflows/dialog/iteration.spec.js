const { test, expect } = require('../../fixtures/dialog.js');

test('adding an iteration continues across turns and saves on confirmation', async ({ dialog }) => {
    expect(await dialog.send('-iteration')).toContain('What iteration notification');
    expect(await dialog.send('not a choice')).toContain('not a valid choice');
    expect(await dialog.send('add')).toContain('new iteration path');
    expect(await dialog.send('2.5')).toContain('iteration notification date');
    expect(await dialog.send('tomorrow')).toContain('save & schedule');
    expect(await dialog.send('yes')).toContain('will be Added');
    expect(dialog.saved).toHaveLength(1);
    expect(dialog.saved[0].path).toBe('2.5');
    expect(new Date(dialog.saved[0].date).toString()).not.toBe('Invalid Date');
    expect(dialog.removed).toEqual([]);
});

test('cancelled add does not persist', async ({ dialog }) => {
    await dialog.send('-iteration');
    await dialog.send('add');
    await dialog.send('2.5');
    await dialog.send('tomorrow');
    await dialog.send('no');
    expect(dialog.saved).toEqual([]);
    expect(dialog.removed).toEqual([]);
});

test('removing an iteration requires confirmation', async ({ dialog }) => {
    await dialog.send('-iteration');
    expect(await dialog.send('remove')).toContain('iteration notification');
    expect(await dialog.send('1')).toContain('Should I remove');
    expect(await dialog.send('yes')).toContain('will be removed');
    expect(dialog.removed).toEqual(['iteration-1']);
    expect(dialog.saved).toEqual([]);
});

test('editing an iteration replaces it after confirmation', async ({ dialog }) => {
    await dialog.send('-iteration');
    await dialog.send('edit');
    await dialog.send('1');
    await dialog.send('path');
    expect(await dialog.send('2.5')).toContain('Should I modify');
    expect(await dialog.send('yes')).toContain('will be modified');
    expect(dialog.removed).toEqual(['iteration-1']);
    expect(dialog.saved).toHaveLength(1);
    expect(dialog.saved[0].path).toBe(2.5);
});
