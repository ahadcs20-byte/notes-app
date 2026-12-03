FROM node:22-bookworm-slim

# Build tools in case the SQLite package has to compile
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Build the Vue frontend
COPY frontend/package*.json frontend/
RUN npm install --prefix frontend
COPY frontend frontend
RUN npm run build --prefix frontend

# Install backend dependencies
COPY backend/package*.json backend/
RUN npm install --omit=dev --prefix backend
COPY backend backend

# Database lives in /data so a volume can be mounted there
ENV DB_PATH=/data/notes.db
RUN mkdir -p /data

EXPOSE 3000
CMD ["node", "backend/server.js"]
