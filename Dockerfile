FROM node:24-alpine AS base

RUN corepack enable && corepack prepare pnpm@latest --activate



FROM base AS builder

WORKDIR /app

COPY . .

RUN pnpm approve-builds --all
RUN pnpm install

RUN pnpm generate:imports

RUN pnpm build



FROM denoland/deno:alpine AS runtime

ENV TZ=America/Sao_Paulo

WORKDIR /app

COPY --from=builder /app/dist /app/dist
COPY --from=builder /app/package.json /app/package.json
COPY --from=builder /app/deno.json /app/deno.json

RUN deno install --prod
RUN deno cache dist/server.deno.js

CMD ["sh", "-c", "deno serve --parallel -A --port ${PORT} --cached-only dist/server.deno.js"]
