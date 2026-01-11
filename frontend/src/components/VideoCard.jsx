import './VideoCard.css';

const VideoCard = ({ video, onClick }) => {
  const getStatusBadge = (status) => {
    const badges = {
      completed: 'badge-success',
      processing: 'badge-info',
      failed: 'badge-danger',
      uploading: 'badge-warning'
    };
    return badges[status] || 'badge-info';
  };

  const getSensitivityBadge = (status) => {
    const badges = {
      safe: 'badge-success',
      flagged: 'badge-danger',
      pending: 'badge-warning',
      reviewing: 'badge-info'
    };
    return badges[status] || 'badge-warning';
  };

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const mb = (bytes / (1024 * 1024)).toFixed(2);
    return `${mb} MB`;
  };

  return (
    <div className="video-card" onClick={() => onClick(video)}>
      <div className="video-card-header">
        <div className="video-icon">🎬</div>
        <div className="video-badges">
          <span className={`badge ${getStatusBadge(video.status)}`}>
            {video.status}
          </span>
          {video.sensitivityStatus && (
            <span className={`badge ${getSensitivityBadge(video.sensitivityStatus)}`}>
              {video.sensitivityStatus}
            </span>
          )}
        </div>
      </div>

      <div className="video-card-body">
        <h3 className="video-title">{video.title}</h3>
        {video.description && (
          <p className="video-description">{video.description}</p>
        )}

        <div className="video-meta">
          <div className="meta-item">
            <span className="meta-label">Duration:</span>
            <span className="meta-value">{formatDuration(video.duration)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Size:</span>
            <span className="meta-value">{formatFileSize(video.filesize)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Views:</span>
            <span className="meta-value">{video.views || 0}</span>
          </div>
        </div>

        {video.status === 'processing' && (
          <div className="processing-progress">
            <div className="progress-bar">
              <div 
                className="progress-bar-fill" 
                style={{ width: `${video.processingProgress || 0}%` }}
              ></div>
            </div>
            <span className="progress-text">{video.processingProgress || 0}%</span>
          </div>
        )}
      </div>

      <div className="video-card-footer">
        <span className="video-date">
          {new Date(video.createdAt).toLocaleDateString()}
        </span>
        <span className="video-uploader">
          By: {video.uploadedBy?.username || 'Unknown'}
        </span>
      </div>
    </div>
  );
};

export default VideoCard;
