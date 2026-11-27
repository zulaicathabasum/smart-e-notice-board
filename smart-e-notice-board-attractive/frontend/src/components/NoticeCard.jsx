import React from 'react';

const NoticeCard = ({ notice, onViewClick, onSpeakClick, isSpeaking }) => {
  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High': return 'priority-badge-high';
      case 'Medium': return 'priority-badge-medium';
      case 'Low': return 'priority-badge-low';
      default: return 'bg-light text-dark';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className={`card notice-card h-100 ${notice.is_pinned ? 'pinned-notice' : ''} animate-fade-in`}>
      <div className="card-body d-flex flex-column p-4">
        {/* Card Header Info */}
        <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
          <span className="category-badge">
            {notice.category_name || 'General'}
          </span>
          <div className="d-flex align-items-center gap-2">
            {notice.is_pinned && (
              <span className="badge d-flex align-items-center gap-1 rounded-pill" style={{ fontSize: '0.72rem', padding: '5px 12px', background: 'rgba(99, 102, 241, 0.15)', color: '#a5b4fc', border: '1px solid rgba(99, 102, 241, 0.3)', textShadow: '0 0 4px rgba(99, 102, 241, 0.4)' }}>
                <i className="bi bi-pin-fill"></i> Pinned
              </span>
            )}
            <span className={`badge rounded-pill ${getPriorityBadgeClass(notice.priority)}`} style={{ fontSize: '0.72rem', padding: '5px 12px' }}>
              {notice.priority}
            </span>
          </div>
        </div>

        {/* Title */}
        <h5 className="card-title fw-bold text-white mb-2 line-clamp-2" style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)', letterSpacing: '-0.01em', lineHeight: '1.4' }}>
          {notice.title}
        </h5>

        {/* Summary or Snippet */}
        <p className="card-text text-secondary mb-4 small flex-grow-1" style={{ display: '-webkit-box', WebkitLineClamp: '3', WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: '1.6' }}>
          {notice.summary || notice.content}
        </p>

        {/* Tags */}
        {notice.tags && (
          <div className="d-flex flex-wrap gap-1.5 mb-4">
            {notice.tags.split(',').map((tag, idx) => (
              <span key={idx} className="badge rounded-pill fw-normal" style={{ fontSize: '0.7rem', background: 'rgba(255, 255, 255, 0.04)', color: 'var(--text-secondary)', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                #{tag.trim()}
              </span>
            ))}
          </div>
        )}

        {/* Footer Metrics & Actions */}
        <div className="d-flex align-items-center justify-content-between border-top border-secondary border-opacity-10 pt-3 mt-auto">
          <div className="d-flex align-items-center gap-3 text-muted" style={{ fontSize: '0.8rem' }}>
            <span className="d-flex align-items-center gap-1.5 text-secondary">
              <i className="bi bi-calendar3 text-secondary"></i> {formatDate(notice.created_at)}
            </span>
            <span className="d-flex align-items-center gap-1.5 text-secondary">
              <i className="bi bi-eye text-secondary"></i> {notice.views_count} views
            </span>
          </div>
          
          <div className="d-flex gap-2 align-items-center">
            <button 
              className={`btn btn-sm rounded-circle ${isSpeaking ? 'btn-danger animate-pulse' : 'btn-outline-info'}`} 
              onClick={(e) => {
                e.stopPropagation();
                onSpeakClick(notice);
              }}
              title={isSpeaking ? "Stop listening" : "Listen to notice"}
              style={{ width: '34px', height: '34px', padding: '0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <i className={`bi ${isSpeaking ? 'bi-stop-fill' : 'bi-volume-up-fill'}`}></i>
            </button>
            <button 
              className="btn btn-primary-gradient btn-sm px-3 rounded-pill fw-semibold" 
              onClick={() => onViewClick(notice)}
            >
              View Notice
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoticeCard;
