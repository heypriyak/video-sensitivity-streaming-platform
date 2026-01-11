# Deployment Guide - Video Upload Platform

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Backend Deployment](#backend-deployment)
3. [Frontend Deployment](#frontend-deployment)
4. [Database Setup](#database-setup)
5. [Environment Configuration](#environment-configuration)
6. [Post-Deployment Verification](#post-deployment-verification)

---

## Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account (or local MongoDB)
- Git installed
- SSH access to server (for VPS deployment)
- PM2 or similar process manager (recommended)

---

## Backend Deployment

### Option 1: Deploy to VPS (Recommended)

#### Step 1: Prepare Your VPS

```bash
# SSH into your VPS
ssh root@your_server_ip

# Update system
apt update && apt upgrade -y

# Install Node.js and npm
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
apt install -y nodejs

# Install PM2 globally
npm install -g pm2

# Install FFmpeg (required for video processing)
apt install -y ffmpeg
```

#### Step 2: Clone and Setup Backend

```bash
# Create app directory
mkdir -p /var/www/video-upload
cd /var/www/video-upload

# Clone repository (or upload files)
git clone <your-repo-url> .

# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file with production values
nano .env
```

#### Step 3: Configure Environment Variables

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=production

MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/video-upload-db

JWT_SECRET=your-super-secret-jwt-key-change-this-to-random-string
JWT_EXPIRE=7d

MAX_FILE_SIZE=524288000
UPLOAD_PATH=./uploads

CLIENT_URL=https://yourdomain.com
```

#### Step 4: Start Backend with PM2

```bash
# Start with PM2
pm2 start npm --name "video-backend" -- run start

# Save PM2 config to restart on reboot
pm2 startup
pm2 save

# View logs
pm2 logs video-backend
```

---

### Option 2: Deploy to Heroku

#### Step 1: Install Heroku CLI

```bash
npm install -g heroku
heroku login
```

#### Step 2: Create Heroku App

```bash
cd backend
heroku create your-app-name
```

#### Step 3: Set Environment Variables

```bash
heroku config:set NODE_ENV=production
heroku config:set MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/db
heroku config:set JWT_SECRET=your-secret-key
heroku config:set CLIENT_URL=https://your-app-name.herokuapp.com
```

#### Step 4: Deploy

```bash
git push heroku main
```

---

## Frontend Deployment

### Option 1: Deploy to Vercel (Recommended for React/Vite)

#### Step 1: Install Vercel CLI

```bash
npm i -g vercel
```

#### Step 2: Deploy

```bash
cd frontend
vercel
```

#### Step 3: Configure Environment Variables

In Vercel Dashboard:

- Set `VITE_API_URL=https://your-backend-api.com/api`

#### Step 4: Update CORS

In backend, update `.env`:

```env
CLIENT_URL=https://your-vercel-app.vercel.app
```

---

### Option 2: Deploy to Netlify

#### Step 1: Build Frontend

```bash
cd frontend
npm run build
```

#### Step 2: Deploy via Netlify CLI

```bash
npm i -g netlify-cli
netlify deploy --prod --dir=dist
```

#### Step 3: Configure Environment

- Create `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[dev]
  command = "npm run dev"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

### Option 3: Deploy to Traditional VPS

#### Step 1: Build Frontend

```bash
cd frontend
npm run build
```

#### Step 2: Upload to Server

```bash
scp -r dist/* root@your_server_ip:/var/www/video-upload-frontend/
```

#### Step 3: Setup Nginx

```bash
# Install Nginx
apt install -y nginx

# Create config
sudo nano /etc/nginx/sites-available/video-upload
```

Add this configuration:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    root /var/www/video-upload-frontend;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /uploads/ {
        proxy_pass http://localhost:5000;
    }
}
```

#### Step 4: Enable Site

```bash
sudo ln -s /etc/nginx/sites-available/video-upload /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Database Setup

### MongoDB Atlas (Cloud)

1. Visit [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create account and cluster
3. Create database user
4. Get connection string
5. Whitelist IP addresses
6. Update `MONGODB_URI` in `.env`

### Local MongoDB

```bash
# Install MongoDB
apt install -y mongodb

# Start service
systemctl start mongodb
systemctl enable mongodb

# Connection string
mongodb://localhost:27017/video-upload-db
```

---

## Environment Configuration

### Backend (.env)

```env
# Server
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database

# JWT
JWT_SECRET=generate-a-random-string-min-32-chars
JWT_EXPIRE=7d

# File Upload
MAX_FILE_SIZE=524288000
UPLOAD_PATH=./uploads

# Client
CLIENT_URL=https://yourdomain.com

# Email (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

### Frontend (.env.production)

```
VITE_API_URL=https://api.yourdomain.com/api
```

---

## SSL/HTTPS Setup

### Using Let's Encrypt (Free)

```bash
# Install Certbot
apt install -y certbot python3-certbot-nginx

# Get certificate
certbot certonly --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
certbot renew --dry-run
```

### Update Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # ... rest of config
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}
```

---

## Post-Deployment Verification

### Test Backend API

```bash
curl https://api.yourdomain.com/api/health
```

Expected response:

```json
{
  "status": "OK",
  "message": "Video Upload API is running",
  "timestamp": "2026-01-11T10:00:00.000Z"
}
```

### Test Registration

```bash
curl -X POST https://api.yourdomain.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@example.com","password":"pass123"}'
```

### Check Frontend

- Visit `https://yourdomain.com`
- Test registration
- Test login
- Test video upload
- Test video playback

### Monitor Services

```bash
# PM2 monitoring
pm2 monit

# View logs
pm2 logs video-backend

# Nginx logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

---

## Troubleshooting

### Port Already in Use

```bash
# Find process using port
lsof -i :5000

# Kill process
kill -9 <PID>
```

### MongoDB Connection Error

- Check connection string
- Verify IP whitelist in MongoDB Atlas
- Check network connectivity

### File Upload Issues

- Ensure `/uploads` directory exists and has write permissions
- Check `MAX_FILE_SIZE` setting
- Verify disk space available

### CORS Errors

- Update `CLIENT_URL` in backend `.env`
- Verify frontend domain is whitelisted

---

## Backup & Maintenance

### Backup MongoDB

```bash
mongodump --uri="mongodb+srv://user:pass@cluster.mongodb.net/db" --out=backup/
```

### Backup User Uploads

```bash
tar -czf uploads_backup.tar.gz backend/uploads/
```

### Update Dependencies

```bash
npm update
npm audit fix
```

---

## Performance Tips

1. **Enable Gzip Compression** in Nginx
2. **Use CDN** for static assets (Cloudflare, CloudFront)
3. **Enable Video Streaming Caching**
4. **Use MongoDB Indexes** for frequently queried fields
5. **Monitor Server Resources** (CPU, RAM, Disk)

---

## Support

For issues, check:

- [README.md](./README.md)
- [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)
- Backend logs: `pm2 logs video-backend`
- Frontend console: Browser DevTools
