const ffmpeg = require('fluent-ffmpeg');
const Video = require('../models/Video');

// Simulated sensitivity analysis
// In production, you would use ML models or external APIs
const analyzeSensitivity = async (videoPath) => {
  return new Promise((resolve) => {
    // Simulate analysis delay
    setTimeout(() => {
      // Generate random scores for demo purposes
      // In production, use actual ML models or APIs
      const violence = Math.random() * 100;
      const adult = Math.random() * 100;
      const harmful = Math.random() * 100;

      const averageScore = (violence + adult + harmful) / 3;

      const result = {
        violence: Math.round(violence),
        adult: Math.round(adult),
        harmful: Math.round(harmful),
        overall: Math.round(averageScore),
        status: averageScore > 70 ? 'flagged' : 'safe'
      };

      resolve(result);
    }, 3000); // 3 second delay to simulate processing
  });
};

// Extract video metadata using FFmpeg
const extractMetadata = (videoPath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) {
        console.error('FFprobe error:', err);
        resolve({
          duration: 0,
          resolution: 'Unknown',
          codec: 'Unknown',
          bitrate: 0,
          fps: 0
        });
        return;
      }

      try {
        const videoStream = metadata.streams.find(s => s.codec_type === 'video');
        const duration = metadata.format.duration || 0;

        resolve({
          duration: Math.round(duration),
          resolution: videoStream ? `${videoStream.width}x${videoStream.height}` : 'Unknown',
          codec: videoStream ? videoStream.codec_name : 'Unknown',
          bitrate: metadata.format.bit_rate ? Math.round(metadata.format.bit_rate / 1000) : 0,
          fps: videoStream && videoStream.r_frame_rate ? 
            eval(videoStream.r_frame_rate) : 0
        });
      } catch (error) {
        console.error('Metadata extraction error:', error);
        resolve({
          duration: 0,
          resolution: 'Unknown',
          codec: 'Unknown',
          bitrate: 0,
          fps: 0
        });
      }
    });
  });
};

// Main video processing function
const processVideo = async (videoId, videoPath, io) => {
  try {
    console.log(`Starting processing for video ${videoId}`);

    const video = await Video.findById(videoId);
    if (!video) {
      console.error('Video not found:', videoId);
      return;
    }

    // Emit initial processing status
    io.emit('video-processing', {
      videoId: video._id,
      status: 'processing',
      progress: 0,
      message: 'Starting video processing...'
    });

    // Step 1: Extract metadata (20%)
    io.emit('video-processing', {
      videoId: video._id,
      status: 'processing',
      progress: 10,
      message: 'Extracting video metadata...'
    });

    const metadata = await extractMetadata(videoPath);
    video.duration = metadata.duration;
    video.metadata = {
      resolution: metadata.resolution,
      codec: metadata.codec,
      bitrate: metadata.bitrate,
      fps: metadata.fps
    };
    video.processingProgress = 20;
    await video.save();

    io.emit('video-processing', {
      videoId: video._id,
      status: 'processing',
      progress: 20,
      message: 'Metadata extracted successfully'
    });

    // Step 2: Analyze sensitivity (40%)
    io.emit('video-processing', {
      videoId: video._id,
      status: 'processing',
      progress: 30,
      message: 'Analyzing content sensitivity...'
    });

    // Simulate progressive analysis
    for (let i = 30; i <= 60; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      video.processingProgress = i;
      await video.save();
      
      io.emit('video-processing', {
        videoId: video._id,
        status: 'processing',
        progress: i,
        message: 'Analyzing content sensitivity...'
      });
    }

    const sensitivityResults = await analyzeSensitivity(videoPath);
    video.sensitivityDetails = {
      violence: sensitivityResults.violence,
      adult: sensitivityResults.adult,
      harmful: sensitivityResults.harmful
    };
    video.sensitivityScore = sensitivityResults.overall;
    video.sensitivityStatus = sensitivityResults.status;
    video.processingProgress = 70;
    await video.save();

    io.emit('video-processing', {
      videoId: video._id,
      status: 'processing',
      progress: 70,
      message: 'Sensitivity analysis completed',
      sensitivityStatus: sensitivityResults.status
    });

    // Step 3: Finalize (30%)
    io.emit('video-processing', {
      videoId: video._id,
      status: 'processing',
      progress: 80,
      message: 'Finalizing video processing...'
    });

    await new Promise(resolve => setTimeout(resolve, 1000));

    video.status = 'completed';
    video.processingProgress = 100;
    await video.save();

    // Emit completion
    io.emit('video-processing', {
      videoId: video._id,
      status: 'completed',
      progress: 100,
      message: 'Video processing completed successfully',
      sensitivityStatus: video.sensitivityStatus,
      video: {
        id: video._id,
        title: video.title,
        duration: video.duration,
        status: video.status,
        sensitivityStatus: video.sensitivityStatus,
        sensitivityScore: video.sensitivityScore
      }
    });

    console.log(`Video ${videoId} processed successfully`);

  } catch (error) {
    console.error('Video processing error:', error);

    try {
      const video = await Video.findById(videoId);
      if (video) {
        video.status = 'failed';
        video.processingProgress = 0;
        await video.save();

        io.emit('video-processing', {
          videoId: videoId,
          status: 'failed',
          progress: 0,
          message: 'Video processing failed',
          error: error.message
        });
      }
    } catch (saveError) {
      console.error('Error updating video status:', saveError);
    }
  }
};

module.exports = {
  processVideo,
  analyzeSensitivity,
  extractMetadata
};
