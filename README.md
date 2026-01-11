# Video Upload, Processing, and Streaming Platform

A comprehensive full-stack application that enables users to upload videos, processes them for content sensitivity analysis, and provides seamless video streaming capabilities with real-time progress tracking.
The system is designed as a production-style MVP with a modular architecture,
allowing easy integration of advanced ML-based content moderation in the future.

## 🎯 Project Overview

This application demonstrates a complete video management system with:

- **Video Upload**: Secure video upload with progress tracking
- **Content Analysis**: Automated sensitivity detection (safe/flagged classification)
- **Real-Time Updates**: Live processing progress via Socket.IO
- **Video Streaming**: HTTP range request support for efficient playback
- **Multi-Tenant Architecture**: Organization-based user isolation
- **Role-Based Access Control**: Viewer, Editor, and Admin roles

## 🏗️ Architecture

### Backend (Node.js + Express + MongoDB)

- RESTful API with Express.js
- MongoDB for data persistence
- Socket.IO for real-time communication
- JWT-based authentication
- Multer for video uploads
- FFmpeg for video processing

### Frontend (React + Vite)

- React 18 with functional components
- Vite for fast development and building
- Context API for state management
- Axios for HTTP requests
- Socket.IO client for real-time updates
- Responsive CSS with custom styling

## 📋 Features

### Core Functionality ✅

- [x] Full-stack architecture with Node.js and React
- [x] Complete video upload system with metadata handling
- [x] Sensitivity analysis with content classification
- [x] Real-time processing progress updates
- [x] Video streaming with HTTP range requests
- [x] Multi-tenant user isolation
- [x] Role-based access control (Viewer, Editor, Admin)

### User Roles

1. **Viewer**: Read-only access to assigned videos
2. **Editor**: Upload, edit, and manage video content
3. **Admin**: Full system access including user management

### Video Processing Pipeline

1. **Upload Validation**: File type, size, and format verification
2. **Storage Management**: Secure file storage with unique naming
3. **Metadata Extraction**: Duration, resolution, codec, bitrate, FPS
4. **Sensitivity Analysis**: Automated content screening (violence, adult, harmful)
5. **Real-Time Updates**: Live progress communication via Socket.IO
6. **Streaming Preparation**: Video optimization for efficient playback

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- FFmpeg (for video processing)
- npm or yarn

### Installation

#### 1. Clone the repository

```bash
cd "Video Upload"
```

#### 2. Install FFmpeg

**Windows:**

```powershell
# Download from https://ffmpeg.org/download.html
# Or use Chocolatey:
choco install ffmpeg
```

**macOS:**

```bash
brew install ffmpeg
```

**Linux:**

```bash
sudo apt-get install ffmpeg
```

#### 3. Install dependencies

```bash
# Install all dependencies (backend + frontend)
npm run install-all

# Or install separately:
npm install
cd backend && npm install
cd ../frontend && npm install
```

#### 4. Configure environment variables

Create a `.env` file in the `backend` directory:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/video-upload-db
# For MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/video-upload-db

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d

# Upload Configuration
MAX_FILE_SIZE=524288000
UPLOAD_PATH=./uploads

# Client Configuration
CLIENT_URL=http://localhost:5173
```

#### 5. Start MongoDB

Make sure MongoDB is running:

```bash
# If using local MongoDB
mongod

# If using MongoDB Atlas, ensure your connection string is correct in .env
```

#### 6. Run the application

**Development mode (both frontend and backend):**

```bash
npm run dev
```

**Or run separately:**

```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

The application will be available at:

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- API Health: http://localhost:5000/api/health

## 📱 Usage

### 1. User Registration

1. Navigate to http://localhost:5173/register
2. Create an account with:
   - Username (min 3 characters)
   - Email address
   - Password (min 6 characters)
   - Role (Viewer, Editor, or Admin)

### 2. Login

1. Navigate to http://localhost:5173/login
2. Enter your credentials
3. Access the dashboard

### 3. Upload Video (Editor/Admin only)

1. Click "Upload Video" button
2. Enter video title and description
3. Select a video file (MP4, MOV, WEBM, max 500MB)
4. Watch real-time upload progress
5. Video automatically processes after upload

### 4. View Videos

1. Dashboard displays all accessible videos
2. Filter by status (completed, processing, failed)
3. Filter by sensitivity status (safe, flagged, pending)
4. Search by title or description
5. Real-time progress updates for processing videos

### 5. Stream Video

1. Click on a completed video card
2. Video player loads with streaming support
3. View metadata, description, and statistics
4. Admins can see detailed sensitivity analysis

### 6. User Management (Admin only)

1. Navigate to "User Management"
2. View all users in the organization
3. Change user roles
4. Activate/deactivate accounts
5. Search and filter users

## 🔐 API Documentation

### Authentication Endpoints

#### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "editor"
}
```

#### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

#### Get Current User

```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Video Endpoints

#### Upload Video

```http
POST /api/videos/upload
Authorization: Bearer <token>
Content-Type: multipart/form-data

video: <file>
title: "My Video Title"
description: "Video description"
```

#### Get All Videos

```http
GET /api/videos?status=completed&sensitivityStatus=safe&search=keyword
Authorization: Bearer <token>
```

#### Get Single Video

```http
GET /api/videos/:id
Authorization: Bearer <token>
```

#### Stream Video

```http
GET /api/videos/:id/stream
Authorization: Bearer <token>
Range: bytes=0-1024
```

#### Update Video

```http
PUT /api/videos/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "Updated description"
}
```

#### Delete Video

```http
DELETE /api/videos/:id
Authorization: Bearer <token>
```

### User Endpoints (Admin only)

#### Get All Users

```http
GET /api/users?role=editor&search=john
Authorization: Bearer <token>
```

#### Update User

```http
PUT /api/users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "role": "admin",
  "isActive": true
}
```

## 🧪 Testing

### Test User Accounts

Create test accounts for different roles:

```bash
# Register an admin
POST /api/auth/register
{
  "username": "admin",
  "email": "admin@example.com",
  "password": "admin123",
  "role": "admin"
}

# Register an editor
POST /api/auth/register
{
  "username": "editor",
  "email": "editor@example.com",
  "password": "editor123",
  "role": "editor"
}

# Register a viewer
POST /api/auth/register
{
  "username": "viewer",
  "email": "viewer@example.com",
  "password": "viewer123",
  "role": "viewer"
}
```

## 📁 Project Structure

```
Video Upload/
├── backend/
│   ├── middleware/
│   │   ├── auth.js           # Authentication middleware
│   │   └── upload.js         # Multer upload configuration
│   ├── models/
│   │   ├── User.js           # User model
│   │   └── Video.js          # Video model
│   ├── routes/
│   │   ├── auth.js           # Authentication routes
│   │   ├── videos.js         # Video routes
│   │   └── users.js          # User management routes
│   ├── services/
│   │   └── videoProcessing.js # Video processing service
│   ├── uploads/              # Video storage directory
│   ├── .env.example          # Environment variables template
│   ├── package.json
│   └── server.js             # Express server
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Navbar.css
│   │   │   ├── VideoCard.jsx
│   │   │   └── VideoCard.css
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── UploadVideo.jsx
│   │   │   ├── VideoPlayer.jsx
│   │   │   ├── UserManagement.jsx
│   │   │   └── Auth.css
│   │   ├── utils/
│   │   │   ├── api.js        # API utilities
│   │   │   └── socket.js     # Socket.IO client
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
├── package.json
└── README.md
```

## 🔧 Configuration

### MongoDB Configuration

The application supports both local MongoDB and MongoDB Atlas:

**Local MongoDB:**

```env
MONGODB_URI=mongodb://localhost:27017/video-upload-db
```

**MongoDB Atlas:**

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/video-upload-db
```

### File Upload Limits

Default: 500MB per video file

To change:

```env
MAX_FILE_SIZE=524288000  # 500MB in bytes
```

### Supported Video Formats

- MP4 (video/mp4)
- MOV (video/quicktime)
- AVI (video/x-msvideo)
- MKV (video/x-matroska)
- WEBM (video/webm)
- MPEG (video/mpeg)

## 🎨 Key Features Explained

### 1. Real-Time Processing Updates

- Socket.IO connection established on page load
- Server emits `video-processing` events with progress
- Frontend updates video cards dynamically
- Progress bar shows current processing stage
- Processing progress is emitted from the backend at each pipeline stage and
- consumed by the frontend using Socket.IO.

### 2. Video Streaming with Range Requests

- HTTP 206 Partial Content support
- Efficient seeking and buffering
- Bandwidth optimization
- Supports all modern browsers

### 3. Sensitivity Analysis

- Simulated ML-based content analysis
- Scores for violence, adult content, and harmful content
- Overall score determines safe/flagged status
- Admin-only detailed view

### 4. Multi-Tenant Architecture

- Users belong to organizations
- Data isolation per organization
- Admin can manage their organization
- Scalable for multiple tenants

### 5. Role-Based Access Control

- **Viewer**: Can only view assigned videos
- **Editor**: Can upload and manage their videos
- **Admin**: Full access including user management

## 🚧 Troubleshooting

### FFmpeg not found

```bash
# Verify FFmpeg installation
ffmpeg -version

# If not installed, install it:
# Windows: choco install ffmpeg
# macOS: brew install ffmpeg
# Linux: sudo apt-get install ffmpeg
```

### MongoDB connection error

```bash
# Check if MongoDB is running
mongod --version

# Start MongoDB service
# Windows: net start MongoDB
# macOS: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

### Port already in use

```bash
# Change port in backend/.env
PORT=5001

# Or kill the process using the port
# Windows: netstat -ano | findstr :5000
# Linux/macOS: lsof -ti:5000 | xargs kill -9
```

### CORS errors

Ensure `CLIENT_URL` in backend/.env matches your frontend URL:

```env
CLIENT_URL=http://localhost:5173
```

## 📦 Deployment

### Backend Deployment (Heroku/Railway/Render)

1. Set environment variables
2. Ensure MongoDB Atlas connection string
3. Deploy backend

### Frontend Deployment (Vercel/Netlify)

1. Build frontend: `npm run build`
2. Configure environment variables
3. Deploy `frontend/dist` folder

### Environment Variables for Production

```env
NODE_ENV=production
MONGODB_URI=<your-mongodb-atlas-uri>
JWT_SECRET=<strong-secret-key>
CLIENT_URL=<your-frontend-url>
```

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## 📝 License

This project is licensed under the ISC License.

## 👨‍💻 Author

Built as a comprehensive full-stack video management platform demonstration.

## 🙏 Acknowledgments

- Express.js for backend framework
- React for frontend framework
- MongoDB for database
- Socket.IO for real-time communication
- FFmpeg for video processing
- Vite for fast development experience

## 📞 Support

For issues and questions:

1. Check the troubleshooting section
2. Review API documentation
3. Check MongoDB connection
4. Verify FFmpeg installation

---

**Note**: This is a demonstration project. For production use, consider:

- Implementing actual ML models for content analysis
- Using cloud storage (AWS S3, Google Cloud Storage)
- Adding video transcoding for multiple quality levels
- Implementing CDN for video delivery
- Adding comprehensive testing
- Implementing rate limiting
- Adding logging and monitoring
- Implementing backup strategies

Built by Priya Kumari as part of a technical assessment demonstrating
full-stack system design, real-time processing, and secure video streaming.
