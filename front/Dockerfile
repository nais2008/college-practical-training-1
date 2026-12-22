FROM oven/bun:1.3.3-alpine AS dependencies

WORKDIR /app
RUN apk add --no-cache nodejs
COPY front/package.json front/bun.lock ./
RUN bun install --frozen-lockfile

FROM dependencies AS builder

WORKDIR /app
COPY front/ ./
ARG API_URL=http://api:8080
ENV API_URL=$API_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build

FROM oven/bun:1.3.3-alpine AS runner

WORKDIR /app
RUN apk add --no-cache nodejs
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=builder /app ./
EXPOSE 3000
CMD ["bun", "run", "start"]
