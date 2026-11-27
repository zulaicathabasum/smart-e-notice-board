import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Sidebar from '../components/Sidebar';
import DashboardCharts from '../components/DashboardCharts';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('/api/notices/dashboard/stats');
      setStats(res.data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case 'High': return 'bg-danger-subtle text-danger border border-danger-subtle';
      case 'Medium': return 'bg-warning-subtle text-warning border border-warning-subtle';
      case 'Low': return 'bg-success-subtle text-success border border-success-subtle';
      default: return 'bg-light text-dark';
    }
  };

  return (
    <div className="container-fluid p-0 min-vh-100">
      <div className="row g-0">
        {/* Sidebar Column */}
        <div className="col-12 col-md-3 col-xl-2 min-vh-md-100">
          <Sidebar />
        </div>

        {/* Content Column */}
        <div className="col-12 col-md-9 col-xl-10 p-4 p-lg-5">
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-5 flex-wrap gap-3">
            <div>
              <h2 className="fw-bold text-white m-0" style={{ fontFamily: 'var(--font-display)' }}>Analytics Overview</h2>
              <small className="text-secondary">E-Notice Board operations metrics and charts</small>
            </div>
            <button className="btn btn-outline-info btn-sm rounded-pill px-3.5 fw-semibold" onClick={fetchStats}>
              <i className="bi bi-arrow-clockwise me-1.5"></i> Refresh Stats
            </button>
          </div>

          {error && <div className="alert alert-danger border-0 rounded-3 p-3 shadow" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high)' }}>{error}</div>}

          {loading ? (
            <div className="text-center py-5 mt-5">
              <div className="spinner-border text-info" role="status" style={{ width: '3rem', height: '3rem' }}></div>
              <p className="mt-3 text-secondary">Gathering statistics...</p>
            </div>
          ) : (
            stats && (
              <div className="animate-fade-in">
                {/* 1. Numerical Stat Widgets */}
                <div className="row g-4 mb-5">
                  {/* Total notices */}
                  <div className="col-6 col-lg-3">
                    <div className="stat-widget-premium">
                      <div className="stat-icon-premium bg-primary bg-opacity-10 text-primary">
                        <i className="bi bi-megaphone-fill"></i>
                      </div>
                      <span className="text-secondary d-block small text-uppercase fw-semibold" style={{ fontSize: '0.75rem', letterSpacing: '0.04em' }}>Total Notices</span>
                      <h3 className="fw-bold mt-1 text-white m-0" style={{ fontSize: '2rem' }}>{stats.summary.totalNotices}</h3>
                    </div>
                  </div>

                  {/* Active notices */}
                  <div className="col-6 col-lg-3">
                    <div className="stat-widget-premium">
                      <div className="stat-icon-premium bg-success bg-opacity-10 text-success">
                        <i className="bi bi-check-circle-fill"></i>
                      </div>
                      <span className="text-secondary d-block small text-uppercase fw-semibold" style={{ fontSize: '0.75rem', letterSpacing: '0.04em' }}>Active Circulars</span>
                      <h3 className="fw-bold mt-1 text-white m-0" style={{ fontSize: '2rem' }}>{stats.summary.activeNotices}</h3>
                    </div>
                  </div>

                  {/* Expired notices */}
                  <div className="col-6 col-lg-3">
                    <div className="stat-widget-premium">
                      <div className="stat-icon-premium bg-danger bg-opacity-10 text-danger">
                        <i className="bi bi-x-circle-fill"></i>
                      </div>
                      <span className="text-secondary d-block small text-uppercase fw-semibold" style={{ fontSize: '0.75rem', letterSpacing: '0.04em' }}>Expired Notices</span>
                      <h3 className="fw-bold mt-1 text-white m-0" style={{ fontSize: '2rem' }}>{stats.summary.expiredNotices}</h3>
                    </div>
                  </div>

                  {/* Total views */}
                  <div className="col-6 col-lg-3">
                    <div className="stat-widget-premium">
                      <div className="stat-icon-premium bg-info bg-opacity-10 text-info">
                        <i className="bi bi-eye-fill"></i>
                      </div>
                      <span className="text-secondary d-block small text-uppercase fw-semibold" style={{ fontSize: '0.75rem', letterSpacing: '0.04em' }}>Board Analytics</span>
                      <h3 className="fw-bold mt-1 text-white m-0" style={{ fontSize: '2rem' }}>{stats.summary.totalViews}</h3>
                    </div>
                  </div>
                </div>

                {/* 2. Visual Charts Container */}
                <DashboardCharts categoryStats={stats.categoryStats} summary={stats.summary} />

                {/* 3. Recent notice updates table */}
                <div className="glass-card p-4">
                  <h5 className="fw-bold mb-1 text-white" style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>Recent Board Announcements</h5>
                  <p className="text-secondary small mb-4">Latest published or drafted announcements</p>

                  <div className="glass-table-container">
                    <div className="table-responsive">
                      <table className="table table-hover align-middle glass-table">
                        <thead>
                          <tr>
                            <th className="border-0">Title</th>
                            <th className="border-0">Category</th>
                            <th className="border-0">Priority</th>
                            <th className="border-0 text-center">Views</th>
                            <th className="border-0">Published Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {stats.recentActivity.map((notice, idx) => (
                            <tr key={idx}>
                              <td className="fw-semibold text-truncate" style={{ maxWidth: '280px', color: 'var(--text-primary)' }}>{notice.title}</td>
                              <td><span className="category-badge" style={{ fontSize: '0.7rem' }}>{notice.category_name || 'General'}</span></td>
                              <td><span className={`badge rounded-pill ${getPriorityBadgeClass(notice.priority)}`} style={{ fontSize: '0.72rem', padding: '5px 12px' }}>{notice.priority}</span></td>
                              <td className="text-center fw-medium text-secondary">{notice.views_count}</td>
                              <td className="text-secondary small">{new Date(notice.created_at).toLocaleDateString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
