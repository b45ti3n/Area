import type { ReactionContext } from '../connector.types.js';
import { discordConnector } from './discord.connector.js';

const WEBHOOK_URL = 'https://discord.com/api/webhooks/123/abc';
/** Discord webhooks need no connection. */
const context: ReactionContext = {
  accessToken: () => Promise.reject(new Error('No token for Discord')),
  signal: new AbortController().signal,
};
const sendMessage = (params: Record<string, unknown>) =>
  discordConnector.reactions.send_message(params, context);
const editMessage = (params: Record<string, unknown>) =>
  discordConnector.reactions.edit_message(params, context);

describe('discordConnector', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('posts the message to the webhook and returns the message id', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: '999' }));

    const outputs = await sendMessage({
      webhookUrl: WEBHOOK_URL,
      content: 'New issue',
    });

    expect(outputs).toEqual({ messageId: '999' });
    const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).toBe(`${WEBHOOK_URL}?wait=true`);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ content: 'New issue' }));
    // The engine aborts it on timeout: the request must not outlive its node.
    expect(init.signal).toBe(context.signal);
  });

  it('fails when Discord answers with an error', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

    await expect(
      sendMessage({ webhookUrl: WEBHOOK_URL, content: 'Hi' }),
    ).rejects.toThrow('Discord answered 404');
  });

  it('refuses a URL that is not a Discord webhook, without calling it', async () => {
    await expect(
      sendMessage({
        webhookUrl: 'http://localhost:5432/api/webhooks/1',
        content: 'Hi',
      }),
    ).rejects.toThrow('webhookUrl must be a Discord webhook URL');
    await expect(
      sendMessage({
        webhookUrl: 'https://evil.example/api/webhooks/1',
        content: 'Hi',
      }),
    ).rejects.toThrow('webhookUrl must be a Discord webhook URL');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses an empty message', async () => {
    await expect(
      sendMessage({ webhookUrl: WEBHOOK_URL, content: '' }),
    ).rejects.toThrow('content must be a non-empty string');
  });

  describe('edit_message', () => {
    it('patches the message of the webhook and returns its id', async () => {
      fetchMock.mockResolvedValue(Response.json({ id: '999' }));

      const outputs = await editMessage({
        webhookUrl: WEBHOOK_URL,
        messageId: '999',
        content: 'Edited',
      });

      expect(outputs).toEqual({ messageId: '999' });
      const [url, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
      expect(url.toString()).toBe(`${WEBHOOK_URL}/messages/999`);
      expect(init.method).toBe('PATCH');
      expect(init.body).toBe(JSON.stringify({ content: 'Edited' }));
      expect(init.signal).toBe(context.signal);
    });

    it('keeps the query of the webhook URL, such as a thread', async () => {
      fetchMock.mockResolvedValue(Response.json({ id: '1' }));
      await editMessage({
        webhookUrl: `${WEBHOOK_URL}/?thread_id=5`,
        messageId: '1',
        content: 'x',
      });
      const [url] = fetchMock.mock.calls[0] as [URL];
      expect(url.toString()).toBe(`${WEBHOOK_URL}/messages/1?thread_id=5`);
    });

    it('refuses a message id that is not a Discord id, without calling Discord', async () => {
      for (const messageId of ['../../users/@me', '', 12, '1/2']) {
        await expect(
          editMessage({ webhookUrl: WEBHOOK_URL, messageId, content: 'x' }),
        ).rejects.toThrow('messageId must be a Discord message id');
      }
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('fails when Discord answers with an error', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
      await expect(
        editMessage({ webhookUrl: WEBHOOK_URL, messageId: '1', content: 'x' }),
      ).rejects.toThrow('Discord answered 404');
    });

    it('refuses a URL that is not a Discord webhook, and an empty message', async () => {
      await expect(
        editMessage({
          webhookUrl: 'https://evil.example/api/webhooks/1',
          messageId: '1',
          content: 'x',
        }),
      ).rejects.toThrow('webhookUrl must be a Discord webhook URL');
      await expect(
        editMessage({ webhookUrl: WEBHOOK_URL, messageId: '1', content: '' }),
      ).rejects.toThrow('content must be a non-empty string');
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });
});
