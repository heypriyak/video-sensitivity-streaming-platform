import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { videoAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './VideoPlayer.css';

const VideoPlayer = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    fetchVideo();
  }, [id]);

  const fetchVideo = async () => {
    try {
      setLoading(true);
      const response = await videoAPI.getById(id);
      setVideo(response.data.data.video);
    } catch (error) {
      console.error('Error fetching video:', error);
      setError('Error loading video');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await videoAPI.delete(id);
      navigate('/dashboard');
    } catch (error) {
      console.error('Error deleting video:', error);
      alert('Error deleting video');
    }
  };

  const canEdit = () => {
    return user?.role === 'admin' || video?.uploadedBy._id === user?.id;
  };

  const canDelete = () => {
    return user?.role === 'admin' || video?.uploadedBy._id === user?.id;
  };

  if (loading) {
    return <div className="loading">Loading video...</div>;
  }

  if (error || !video) {
    return (
      <div className="error-container">
        <h2>Video Not Found</h2>
        <p>{error || 'The video you are looking for does not exist'}</p>
        <button onClick={() => navigate('/dashboard')} className="btn btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const streamUrl = videoAPI.getStreamUrl(id);
  const token = localStorage.getItem('token');
  const streamUrlWithAuth = `${streamUrl}?token=${token}`;

  return (
    <div className="video-player-page">
      <div className="container">
        <div className="player-section">
          <div className="video-player-wrapper">
            {video.status === 'completed' ? (
              <video controls className="video-player" key={id}>
                <source src={streamUrlWithAuth} type={video.mimetype || 'video/mp4'} />
                Your browser does not support the video tag.
              </video>
            ) : (
              <div className="video-placeholder">
                <p>Video is still processing...</p>
                <p>Status: {video.status}</p>
              </div>
            )}
          </div>

          <div className="video-details card">
            <div className="video-header-section">
              <div>
                <h1>{video.title}</h1>
                <div className="video-meta-info">
                  <span>Uploaded by: {video.uploadedBy.username}</span>
                  <span>•</span>
                  <span>{new Date(video.createdAt).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{video.views || 0} views</span>
                </div>
              </div>

              {canDelete() && (
                <div className="video-actions">
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="btn btn-danger"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>

            <div className="video-badges-section">
              <span className={`badge ${video.status === 'completed' ? 'badge-success' : 'badge-warning'}`}>
                {video.status}
              </span>
              {video.sensitivityStatus && (
                <span className={`badge ${video.sensitivityStatus === 'safe' ? 'badge-success' : 'badge-danger'}`}>
                  {video.sensitivityStatus}
                </span>
              )}
            </div>

            {video.description && (
              <div className="video-description">
                <h3>Description</h3>
                <p>{video.description}</p>
              </div>
            )}

            <div className="video-info-grid">
              <div className="info-item">
                <span className="info-label">Duration</span>
                <span className="info-value">
                  {video.duration ? `${Math.floor(video.duration / 60)}:${(video.duration % 60).toString().padStart(2, '0')}` : 'N/A'}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Resolution</span>
                <span className="info-value">{video.metadata?.resolution || 'N/A'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">File Size</span>
                <span className="info-value">
                  {video.filesize ? `${(video.filesize / (1024 * 1024)).toFixed(2)} MB` : 'N/A'}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Codec</span>
                <span className="info-value">{video.metadata?.codec || 'N/A'}</span>
              </div>
            </div>

            {video.sensitivityDetails && user?.role === 'admin' && (
              <div className="sensitivity-section">
                <h3>Content Analysis</h3>
                <div className="sensitivity-scores">
                  <div className="score-item">
                    <span>Violence</span>
                    <div className="score-bar">
                      <div 
                        className="score-fill" 
                        style={{ width: `${video.sensitivityDetails.violence}%` }}
                      ></div>
                    </div>
                    <span>{video.sensitivityDetails.violence}%</span>
                  </div>
                  <div className="score-item">
                    <span>Adult Content</span>
                    <div className="score-bar">
                      <div 
                        className="score-fill" 
                        style={{ width: `${video.sensitivityDetails.adult}%` }}
                      ></div>
                    </div>
                    <span>{video.sensitivityDetails.adult}%</span>
                  </div>
                  <div className="score-item">
                    <span>Harmful Content</span>
                    <div className="score-bar">
                      <div 
                        className="score-fill" 
                        style={{ width: `${video.sensitivityDetails.harmful}%` }}
                      ></div>
                    </div>
                    <span>{video.sensitivityDetails.harmful}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {showDeleteModal && (
          <div className="modal-overlay" onClick={() => setShowDeleteModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h2>Confirm Delete</h2>
              <p>Are you sure you want to delete this video? This action cannot be undone.</p>
              <div className="modal-actions">
                <button onClick={() => setShowDeleteModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button onClick={handleDelete} className="btn btn-danger">
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoPlayer;
