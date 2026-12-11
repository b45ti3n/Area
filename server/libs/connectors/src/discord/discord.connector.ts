import type { Connector } from '../connector.types.js';

const DISCORD_HOSTS = ['discord.com', 'discordapp.com'];

function toWebhookUrl(value: unknown): URL {
  if (typeof value !== 'string') {
    throw new Error('webhookUrl must be a string');
  }
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    !DISCORD_HOSTS.includes(url.hostname) ||
    !url.pathname.startsWith('/api/webhooks/')
  ) {
    throw new Error('webhookUrl must be a Discord webhook URL');
  }
  return url;
}

function toContent(value: unknown): string {
  if (typeof value !== 'string' || value === '') {
    throw new Error('content must be a non-empty string');
  }
  return value;
}

/** A Discord id (a snowflake): digits only, so it can't change the path it goes into. */
function toMessageId(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{1,20}$/.test(value)) {
    throw new Error('messageId must be a Discord message id');
  }
  return value;
}

/** Sends `content` to `url` and returns the id of the message Discord answers with. */
async function sendContent(
  url: URL,
  method: 'POST' | 'PATCH',
  content: string,
  signal: AbortSignal,
): Promise<{ messageId: string }> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
    signal,
  });
  if (!response.ok) {
    throw new Error(`Discord answered ${response.status}`);
  }
  const message = (await response.json()) as { id: string };
  return { messageId: message.id };
}

export const discordConnector: Connector = {
  serviceId: 'discord',
  reactions: {
    send_message: async (params, context) => {
      const url = toWebhookUrl(params.webhookUrl);
      const content = toContent(params.content);
      // Without wait=true, Discord answers 204 with no message, so no id.
      url.searchParams.set('wait', 'true');
      return sendContent(url, 'POST', content, context.signal);
    },
    /** Replaces the text of a message the same webhook sent. */
    edit_message: async (params, context) => {
      const url = toWebhookUrl(params.webhookUrl);
      const messageId = toMessageId(params.messageId);
      const content = toContent(params.content);
      url.pathname = `${url.pathname.replace(/\/+$/, '')}/messages/${messageId}`;
      return sendContent(url, 'PATCH', content, context.signal);
    },
  },
};
