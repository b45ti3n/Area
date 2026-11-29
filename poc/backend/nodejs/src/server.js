'use strict';
const fastify = require('fastify')({ logger: false });
const swagger = require('@fastify/swagger');
const swaggerui = require('@fastify/swagger-ui');
const { version } = require('./package.json');

const started = Date.now();

async function main() {
  await fastify.register(swagger, {
    openapi: {
      info: { title: 'AREA Server', description: 'AREA backend spike', version },
    },
  });

  await fastify.register(swaggerui, { routePrefix: '/docs' });

  fastify.get('/status', {
    schema: {
      summary: 'Service health probe',
      description: 'Returns service status, uptime and version',
      tags: ['health'],
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string', enum: ['ok'] },
            version: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
            uptime: { type: 'number', description: 'seconds' },
          },
          required: ['status', 'version', 'timestamp', 'uptime'],
        },
      },
    },
  }, async () => ({
    status: 'ok',
    version,
    timestamp: new Date().toISOString(),
    uptime: (Date.now() - started) / 1000,
  }));

  fastify.route({
    method: ['POST', 'PUT', 'PATCH', 'DELETE'],
    url: '/status',
    schema: { hide: true },
    handler: async (req, reply) =>
      reply.code(405).header('Allow', 'GET, HEAD').send({ statusCode: 405, error: 'Method Not Allowed' }),
  });

  await fastify.listen({ port: 8080 });
}

main().catch((e) => { console.error(e); process.exit(1); });
