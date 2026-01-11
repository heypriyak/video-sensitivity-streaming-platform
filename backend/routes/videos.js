const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { protect, authorize } = require('../middleware/auth');
const { upload, handleMulterError } = require('../middleware/upload');
const Video = require('../models/Video');
const videoProcessingService = require('../services/videoProcessing');

// @route   POST /api/videos/upload
// @desc    Upload a new video
// @access  Private (Editor, Admin)
router.post('/upload', 
  protect, 
  authorize('editor', 'admin'),
  upload.single('video'),
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No video file provided'
        });
      }

      const { title, description } = req.body;

      if (!title) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          success: false,
          message: 'Video title is required'
        });
      }

      // Create video document
      const video = await Video.create({
        title,
        description: description || '',
        filename: req.file.filename,
        originalName: req.file.originalname,
        filepath: req.file.path,
        filesize: req.file.size,
        mimetype: req.file.mimetype,
        uploadedBy: req.user._id,
        organization: req.user.organization,
        status: 'processing'
      });

      // Start processing in background
      const io = req.app.get('io');
      videoProcessingService.processVideo(video._id, req.file.path, io);

      res.status(201).json({
        success: true,
        message: 'Video uploaded successfully and processing started',
        data: { video }
      });
    } catch (error) {
      console.error('Upload error:', error);
      
      // Clean up file if it exists
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      res.status(500).json({
        success: false,
        message: 'Error uploading video',
        error: error.message
      });
    }
  }
);

// @route   GET /api/videos
// @desc    Get all videos for the user
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const { status, sensitivityStatus, search, sortBy = 'createdAt', order = 'desc' } = req.query;

    // Build query based on user role and organization
    let query = {};

    if (req.user.role === 'admin') {
      // Admin can see all videos in their organization
      query.organization = req.user.organization;
    } else if (req.user.role === 'editor') {
      // Editor can see their own videos and videos they have access to
      query = {
        organization: req.user.organization,
        $or: [
          { uploadedBy: req.user._id },
          { 'accessControl.editors': req.user._id },
          { 'accessControl.viewers': req.user._id }
        ]
      };
    } else {
      // Viewer can only see videos they have access to
      query = {
        organization: req.user.organization,
        $or: [
          { 'accessControl.viewers': req.user._id },
          { uploadedBy: req.user._id }
        ]
      };
    }

    // Apply filters
    if (status) {
      query.status = status;
    }
    if (sensitivityStatus) {
      query.sensitivityStatus = sensitivityStatus;
    }
    if (search) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      });
    }

    // Execute query
    const videos = await Video.find(query)
      .populate('uploadedBy', 'username email')
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .lean();

    res.json({
      success: true,
      count: videos.length,
      data: { videos }
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching videos',
      error: error.message
    });
  }
});

// @route   GET /api/videos/:id
// @desc    Get single video by ID
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('uploadedBy', 'username email role');

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'admin' ||
      video.uploadedBy._id.toString() === req.user._id.toString() ||
      video.accessControl.viewers.includes(req.user._id) ||
      video.accessControl.editors.includes(req.user._id) ||
      (video.organization === req.user.organization && req.user.role === 'editor');

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this video'
      });
    }

    res.json({
      success: true,
      data: { video }
    });
  } catch (error) {
    console.error('Get video error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching video',
      error: error.message
    });
  }
});

// @route   GET /api/videos/:id/stream
// @desc    Stream video with range support
// @access  Private
router.get('/:id/stream', protect, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check if video is ready for streaming
    if (video.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Video is not ready for streaming'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'admin' ||
      video.uploadedBy.toString() === req.user._id.toString() ||
      video.accessControl.viewers.includes(req.user._id) ||
      video.accessControl.editors.includes(req.user._id);

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to stream this video'
      });
    }

    const videoPath = video.filepath;
    
    if (!fs.existsSync(videoPath)) {
      return res.status(404).json({
        success: false,
        message: 'Video file not found'
      });
    }

    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Parse range request
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = (end - start) + 1;

      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': video.mimetype || 'video/mp4',
      };

      res.writeHead(206, head);
      file.pipe(res);

      // Increment view count
      video.views += 1;
      await video.save();
    } else {
      // No range request, send entire file
      const head = {
        'Content-Length': fileSize,
        'Content-Type': video.mimetype || 'video/mp4',
      };

      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);

      // Increment view count
      video.views += 1;
      await video.save();
    }
  } catch (error) {
    console.error('Stream error:', error);
    res.status(500).json({
      success: false,
      message: 'Error streaming video',
      error: error.message
    });
  }
});

// @route   PUT /api/videos/:id
// @desc    Update video metadata
// @access  Private (Editor, Admin, Owner)
router.put('/:id', protect, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check permissions
    const canEdit = 
      req.user.role === 'admin' ||
      video.uploadedBy.toString() === req.user._id.toString() ||
      video.accessControl.editors.includes(req.user._id);

    if (!canEdit) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this video'
      });
    }

    // Update allowed fields
    const { title, description, sensitivityStatus } = req.body;
    
    if (title) video.title = title;
    if (description !== undefined) video.description = description;
    if (sensitivityStatus && req.user.role === 'admin') {
      video.sensitivityStatus = sensitivityStatus;
    }

    await video.save();

    res.json({
      success: true,
      message: 'Video updated successfully',
      data: { video }
    });
  } catch (error) {
    console.error('Update video error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating video',
      error: error.message
    });
  }
});

// @route   DELETE /api/videos/:id
// @desc    Delete video
// @access  Private (Admin, Owner)
router.delete('/:id', protect, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check permissions
    const canDelete = 
      req.user.role === 'admin' ||
      video.uploadedBy.toString() === req.user._id.toString();

    if (!canDelete) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this video'
      });
    }

    // Delete file from filesystem
    if (fs.existsSync(video.filepath)) {
      fs.unlinkSync(video.filepath);
    }

    // Delete thumbnail if exists
    if (video.thumbnailPath && fs.existsSync(video.thumbnailPath)) {
      fs.unlinkSync(video.thumbnailPath);
    }

    // Delete from database
    await Video.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('Delete video error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting video',
      error: error.message
    });
  }
});

// @route   PUT /api/videos/:id/access
// @desc    Update video access control
// @access  Private (Admin, Owner)
router.put('/:id/access', protect, authorize('editor', 'admin'), async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({
        success: false,
        message: 'Video not found'
      });
    }

    // Check permissions
    const canEdit = 
      req.user.role === 'admin' ||
      video.uploadedBy.toString() === req.user._id.toString();

    if (!canEdit) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify access control'
      });
    }

    const { viewers, editors, isPublic } = req.body;

    if (viewers) video.accessControl.viewers = viewers;
    if (editors) video.accessControl.editors = editors;
    if (typeof isPublic === 'boolean') video.accessControl.isPublic = isPublic;

    await video.save();

    res.json({
      success: true,
      message: 'Access control updated successfully',
      data: { video }
    });
  } catch (error) {
    console.error('Update access error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating access control',
      error: error.message
    });
  }
});

module.exports = router;
