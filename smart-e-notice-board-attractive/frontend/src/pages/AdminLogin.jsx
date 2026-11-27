import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/admin/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    
    if (!username.trim() || !password.trim()) {
      return setLoginError('Please enter both username and password.');
    }

    setSubmitting(true);
    const result = await login(username, password);
    setSubmitting(false);

    if (result.success) {
      navigate('/admin/dashboard');
    } else {
      setLoginError(result.message);
    }
  };

  return (
    <div className="container-fluid min-vh-100 d-flex align-items-center justify-content-center px-3">
      <div className="card border-0 rounded-4 shadow-lg overflow-hidden w-100 animate-fade-in" style={{ maxWidth: '450px', background: 'rgba(15,17,28,0.7)', backdropFilter: 'blur(20px)', border: '1px solid var(--border-color)' }}>
        
        {/* Banner header */}
        <div className="p-4 text-center border-bottom border-secondary border-opacity-10" style={{ background: 'rgba(255,255,255,0.02)' }}>
          <span className="display-4 d-block mb-2" style={{ filter: 'drop-shadow(0 0 12px var(--primary-glow))' }}>🔐</span>
          <h4 className="fw-bold m-0 text-white" style={{ fontFamily: 'var(--font-display)' }}>Admin Portal Access</h4>
          <small className="text-info fw-semibold" style={{ letterSpacing: '0.02em', fontSize: '0.75rem' }}>AI-Powered Smart E-Notice Board</small>
        </div>

        {/* Card Body */}
        <div className="card-body p-4">
          {loginError && (
            <div className="alert alert-danger border-0 rounded-3 py-2.5 px-3 small mb-3 shadow-sm" role="alert" style={{ backgroundColor: 'var(--priority-high-bg)', color: 'var(--priority-high)' }}>
              <i className="bi bi-exclamation-octagon-fill me-2"></i> {loginError}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Username */}
            <div className="form-group mb-3">
              <label className="form-label small fw-semibold text-secondary">Username</label>
              <div className="input-group">
                <span className="input-group-text border-end-0 text-secondary" style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', borderColor: 'rgba(255, 255, 255, 0.1)' }}><i className="bi bi-person text-info"></i></span>
                <input 
                  type="text" 
                  className="form-control border-start-0" 
                  placeholder="Enter username" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="form-group mb-4">
              <label className="form-label small fw-semibold text-secondary">Password</label>
              <div className="input-group">
                <span className="input-group-text border-end-0 text-secondary" style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', borderColor: 'rgba(255, 255, 255, 0.1)' }}><i className="bi bi-lock text-info"></i></span>
                <input 
                  type="password" 
                  className="form-control border-start-0" 
                  placeholder="Enter password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              className="btn btn-primary-gradient w-100 rounded-pill py-2.5 fw-bold mb-3"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                  Authenticating...
                </>
              ) : (
                'Sign In'
              )}
            </button>

            {/* Back Home Link */}
            <div className="text-center">
              <Link to="/" className="text-decoration-none small fw-semibold text-info">
                <i className="bi bi-arrow-left me-1"></i> Back to Public Bulletin Board
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
