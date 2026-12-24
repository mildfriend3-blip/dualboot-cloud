FROM node:24-alpine

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
RUN mkdir -p /app/data && chown -R node:node /app
USER node

ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/app/data/dualboot.db

EXPOSE 3001
CMD ["node", "src/server.js"]
