import { HttpMethods } from './commons/types/http-methods.type';
import { bootstrap } from './bootstrap';
import { Logger } from '@nestjs/common';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import { RawServerDefault } from 'fastify';

const logger = new Logger('server deno');

const app: NestFastifyApplication<RawServerDefault> = await bootstrap(logger, true);

const fastify = app.getHttpAdapter().getInstance();

export default {
  fetch: async (req: Request) => {
    // Converte Request (Web API) → Fastify inject
    const url = new URL(req.url);
    const body = req.body ? await req.text() : undefined;

    const response = await fastify.inject({
      method: req.method as HttpMethods,
      url: url.pathname + url.search,
      headers: Object.fromEntries(req.headers.entries()),
      payload: body,
    });

    // Status codes 204, 205 and 304 cannot have a body (Fetch spec / Deno enforcement)
    const responseBody: BodyInit | null = [101, 204, 205, 304].includes(response.statusCode)
      ? null
      : (response.rawPayload as BodyInit);

    return new Response(responseBody, {
      status: response.statusCode,
      headers: response.headers as HeadersInit,
    });
  },
} satisfies Deno.ServeDefaultExport;
