# Build stage for frontend
FROM node:18 AS frontend-builder
WORKDIR /frontend
COPY cortex-root/frontend/package*.json ./
# Set VITE_API_URL for the build
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm install --legacy-peer-deps
COPY cortex-root/frontend/ ./
RUN npm run build

# Final stage
FROM python:3.9
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y curl nginx

# Install backend dependencies
COPY cortex-root/backend/requirements.txt ./
RUN pip install -r requirements.txt

# Copy the built frontend files
COPY --from=frontend-builder /frontend/dist /app/frontend/dist

# Copy backend files
COPY cortex-root/backend/ ./backend/
COPY cortex-root/ ./cortex-root/

# Configure nginx
RUN echo '\
server { \n\
    listen 5173; \n\
    root /app/frontend/dist; \n\
    index index.html; \n\
    location / { \n\
        try_files $uri $uri/ /index.html; \n\
    } \n\
}' > /etc/nginx/conf.d/frontend.conf

# Expose ports
EXPOSE 8000 5173

# Start both backend and nginx
CMD ["sh", "-c", "nginx && uvicorn backend.main:app --host 0.0.0.0 --port 8000"] 