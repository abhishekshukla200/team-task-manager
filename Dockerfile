# Stage 1: Build the React frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Set up the Express backend & bundle everything
FROM node:20-alpine
WORKDIR /app

# Copy backend dependencies and install them
COPY backend/package*.json ./backend/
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
