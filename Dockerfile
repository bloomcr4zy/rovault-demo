FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src src
COPY build.mjs .
RUN npm run build && npm prune --omit=dev
ENV HOST=0.0.0.0
USER node
CMD ["node","src/server.ts"]
