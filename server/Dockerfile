FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json ./
RUN npm ci --only=production

# Copy application code
COPY server.js ./
COPY models ./models
COPY routes ./routes
COPY db.js ./

# Environment variables are injected at runtime (docker-compose / CI secrets)
ENV PORT=5000
EXPOSE 5000

CMD ["node", "server.js"]
