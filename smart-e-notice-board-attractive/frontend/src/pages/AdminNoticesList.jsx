import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Sidebar from '../components/Sidebar';

const AdminNoticesList = () => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    setLoading(true);
    setError('');
    try {
      // Include drafts and expired notices for administrative management
      const res = await axios.get('/api/notices?status=all&include_expired=true');
      setNotices(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch announcements list.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (window.confirm(`Are you sure you want to permanently delete the notice: "${title}"?`)) {
      try {
        await axios.delete(`/api/notices/${id}`);
        setNotices(prev => prev.filter(n => n.id !== id));
      } catch (err) {
        console.error(err);
        alert('Failed to delete the notice.');
      }
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High': return 'priority-badge-high';
      case 'Medium': return 'priority-badge-medium';
      case 'Low': return 'priority-badge-low';
      default: return 'bg-secondary text-white';
    }
  };

  return (
    <div className="container-fluid p-0 min-vh-100">
      <div className="row g-0">
        {/* Sidebar */}
        <div className="col-12 col-md-3 col-xl-2 min-vh-md-100">
          <Sidebar />
        </div>

        {/* Content */}
        <div className="col-12 col-md-9 col-xl-10 p-4 p-lg-5">
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-5 flex-wrap gap-3">
            <div>
              <h2 className="fw-bold text-white m-0" style={{ fontFamily: 'var(--font-display)' }}>Bulletin Management</h2>
              <small className="text-secondary">Create, modify, draft, or delete announcements</small>
            </div>
            <Link className="btn btn-primary-gradient rounded-pill px-4 fw-semibold" to="/admin/notices/new">
              <i className="bi bi-plus-circle me-1.5"></i> Publish Announcement
            </Link>
          </div>

          {error && <div className="alert alert-danger border-0 rounded-3 p-3 shadow" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high)' }}>{error}</div>}

          {loading ? (
            <div className="text-center py-5 mt-5">
              <div className="spinner-border text-info" role="status"></div>
              <p className="mt-2 text-secondary">Loading announcements...</p>
            </div>
          ) : (
            <div className="glass-card p-4 animate-fade-in">
              {notices.length === 0 ? (
                <div className="text-center py-5 text-secondary">
                  <span className="display-3 d-block mb-3">📋</span>
                  <h5 className="fw-bold text-white">No announcements created yet</h5>
                  <p className="small text-secondary">Click "Publish Announcement" to create your first notice.</p>
                </div>
              ) : (
                <div className="glass-table-container">
                  <div className="table-responsive">
                    <table className="table table-hover align-middle glass-table">
                      <thead>
                        <tr>
                          <th className="border-0">Title</th>
                          <th className="border-0">Category</th>
                          <th className="border-0">Priority</th>
                          <th className="border-0">Status</th>
                          <th className="border-0 text-center">Pinned</th>
                          <th className="border-0 text-center">Views</th>
                          <th className="border-0">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {notices.map((notice) => (
                          <tr key={notice.id}>
                            {/* Title */}
                            <td className="fw-semibold text-truncate" style={{ maxWidth: '280px', color: 'var(--text-primary)' }}>
                              {notice.title}
                            </td>
                            
                            {/* Category */}
                            <td>
                              <span className="category-badge" style={{ fontSize: '0.7rem' }}>{notice.category_name || 'General'}</span>
                            </td>
                            
                            {/* Priority */}
                            <td>
                              <span className={`badge rounded-pill ${getPriorityBadgeClass(notice.priority)}`} style={{ fontSize: '0.72rem', padding: '5px 12px' }}>
                                {notice.priority}
                              </span>
                            </td>

                            {/* Status */}
                            <td>
                              <span className={`badge rounded-pill ${notice.status === 'Published' ? 'bg-success text-white' : 'bg-secondary text-white'}`} style={{ fontSize: '0.72rem', padding: '5px 12px' }}>
                                {notice.status}
                              </span>
                            </td>

                            {/* Pinned */}
                            <td className="text-center">
                              {notice.is_pinned ? (
                                <span className="text-info fs-5"><i className="bi bi-pin-fill" style={{ filter: 'drop-shadow(0 0 4px rgba(20, 184, 166, 0.4))' }}></i></span>
                              ) : (
                                <span className="text-secondary opacity-25 fs-6"><i className="bi bi-pin"></i></span>
                              )}
                            </td>

                            {/* Views */}
                            <td className="text-center fw-medium text-secondary">{notice.views_count}</td>

                            {/* Actions */}
                            <td>
                              <div className="d-flex gap-2">
                                <button 
                                  className="btn btn-outline-info btn-sm rounded-pill px-3.5 fw-semibold"
                                  onClick={() => navigate(`/admin/notices/${notice.id}/edit`)}
                                >
                                  <i className="bi bi-pencil me-1.5"></i> Edit
                                </button>
                                <button 
                                  className="btn btn-outline-danger btn-sm rounded-pill px-3.5 fw-semibold"
                                  onClick={() => handleDelete(notice.id, notice.title)}
                                >
                                  <i className="bi bi-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminNoticesList;
