import { discordConnector } from './discord.connector.js';

const WEBHOOK_URL = 'https://discord.com/api/webhooks/123/abc';
const sendMessage = discordConnector.reactions.send_message;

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
});
