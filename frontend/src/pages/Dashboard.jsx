import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { videoAPI } from '../utils/api';
import { getSocket } from '../utils/socket';
import VideoCard from '../components/VideoCard';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const Dashboard = () => {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    status: '',
    sensitivityStatus: '',
    search: ''
  });
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    fetchVideos();
    setupSocketListeners();
  }, [filter]);

  const setupSocketListeners = () => {
    const socket = getSocket();
    
    socket.on('video-processing', (data) => {
      console.log('Video processing update:', data);
      
      setVideos((prevVideos) =>
        prevVideos.map((video) =>
          video._id === data.videoId
            ? {
                ...video,
                status: data.status,
                processingProgress: data.progress,
                sensitivityStatus: data.sensitivityStatus || video.sensitivityStatus,
              }
            : video
        )
      );
    });

    return () => {
      socket.off('video-processing');
    };
  };

  const fetchVideos = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filter.status) params.status = filter.status;
      if (filter.sensitivityStatus) params.sensitivityStatus = filter.sensitivityStatus;
      if (filter.search) params.search = filter.search;

      const response = await videoAPI.getAll(params);
      setVideos(response.data.data.videos);
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVideoClick = (video) => {
    if (video.status === 'completed') {
      navigate(`/video/${video._id}`);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilter((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="dashboard">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1>Video Dashboard</h1>
            <p>Manage and view all your videos</p>
          </div>
          {user?.role !== 'viewer' && (
            <button onClick={() => navigate('/upload')} className="btn btn-primary">
              + Upload Video
            </button>
          )}
        </div>

        <div className="filters-section card">
          <div className="filters-grid">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search videos..."
                value={filter.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-select"
                value={filter.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Status</option>
                <option value="completed">Completed</option>
                <option value="processing">Processing</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Safety Status</label>
              <select
                className="form-select"
                value={filter.sensitivityStatus}
                onChange={(e) => handleFilterChange('sensitivityStatus', e.target.value)}
              >
                <option value="">All Safety</option>
                <option value="safe">Safe</option>
                <option value="flagged">Flagged</option>
                <option value="pending">Pending</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <p>Loading videos...</p>
          </div>
        ) : videos.length === 0 ? (
          <div className="empty-state">
            <h2>No Videos Found</h2>
            <p>
              {user?.role !== 'viewer'
                ? 'Upload your first video to get started'
                : 'No videos available yet'}
            </p>
            {user?.role !== 'viewer' && (
              <button onClick={() => navigate('/upload')} className="btn btn-primary mt-3">
                Upload Video
              </button>
            )}
          </div>
        ) : (
          <div className="videos-grid">
            {videos.map((video) => (
              <VideoCard key={video._id} video={video} onClick={handleVideoClick} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
