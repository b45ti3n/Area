import type { Connector } from './connector.types.js';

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

export const discordConnector: Connector = {
  serviceId: 'discord',
  reactions: {
    send_message: async (params) => {
      const url = toWebhookUrl(params.webhookUrl);
      if (typeof params.content !== 'string' || params.content === '') {
        throw new Error('content must be a non-empty string');
      }
      url.searchParams.set('wait', 'true');

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: params.content }),
      });
      if (!response.ok) {
        throw new Error(`Discord answered ${response.status}`);
      }

      const message = (await response.json()) as { id: string };
      return { messageId: message.id };
    },
  },
};
