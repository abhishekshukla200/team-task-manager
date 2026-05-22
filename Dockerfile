# Stage 1: Build the React frontend
FROM node:20-bullseye-slim AS frontend-builder
WORKDIR /app

# Copy root package files so frontend's file:.. dependency can resolve
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN npm install --prefix frontend
RUN chmod +x /app/frontend/node_modules/.bin/vite

# Copy frontend source and build
COPY frontend/ ./frontend
RUN npm run build --prefix frontend

# Stage 2: Set up the Express backend & bundle everything
FROM node:20-bullseye-slim
WORKDIR /app

# Copy root package files so backend's file:.. dependency can resolve
COPY package.json package-lock.json ./
COPY backend/package.json backend/package-lock.json ./backend/
RUN npm install --prefix backend

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend assets to where the backend can serve them
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Generate Prisma client
WORKDIR /app/backend
RUN npx prisma generate

# Set environment variables
ENV NODE_ENV=production
ENV PORT=5000
EXPOSE 5000

# Start server (run prisma db push to ensure database schema is synced, then start)
CMD ["sh", "-c", "npx prisma db push --accept-data-loss && node src/index.js"]
