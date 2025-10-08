FROM node:18-alpine AS base
WORKDIR /app
COPY package*.json ./

FROM base AS development
RUN npm install
COPY . .
EXPOSE 8085
CMD ["npm", "run", "dev"]

FROM base AS build
RUN npm install --only=production
COPY . .

FROM node:18-alpine AS production
RUN addgroup -g 1001 -S nodejs && adduser -S nodeapp -u 1001
WORKDIR /app
RUN apk add --no-cache curl
COPY --from=build --chown=nodeapp:nodejs /app/node_modules ./node_modules
COPY --chown=nodeapp:nodejs . .
RUN mkdir -p logs && chown nodeapp:nodejs logs
USER nodeapp
EXPOSE 8085
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8085/health || exit 1
CMD ["node", "src/app.js"]