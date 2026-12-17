FROM node:22-bookworm-slim AS sdk
WORKDIR /src
COPY fido2bank-sdk/package.json fido2bank-sdk/package-lock.json ./
RUN npm ci
COPY fido2bank-sdk/ ./
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.mjs index.html ./
COPY --from=sdk /src/dist ./fido2bank-sdk/dist
EXPOSE 3443
CMD ["node", "server.mjs"]
