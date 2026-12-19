const { test, expect } = require('../../fixtures/api.js');
const { createMessageActivity } = require('../../mocks/api.js');

test('message route saves the conversation reference before invoking the bot', async ({ request, api }) => {
    const activity = createMessageActivity();
    const response = await request.post(`${api.url}/api/messages`, {
        data: activity
    });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ accepted: true });
    expect(api.calls.map(call => call[0])).toEqual(['reference', 'run']);
    expect(api.calls[0][1].conversation.id).toBe('conversation');
    expect(api.calls[1][1].activity).toEqual(activity);
});
