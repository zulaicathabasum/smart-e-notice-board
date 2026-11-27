import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Navbar = () => {
  const { isAuthenticated, logout, admin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isAdminPath = location.pathname.startsWith('/admin');

  return (
    <nav className="navbar navbar-expand-lg navbar-dark navbar-custom px-4 py-3 shadow-sm">
      <div className="container-fluid">
        <Link className="navbar-brand d-flex align-items-center gap-2.5" to="/">
          <span className="fs-3">📢</span>
          <div>
            <span className="fw-bold text-white d-block m-0 lh-1" style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.03em' }}>CAMPUS BOARD</span>
            <small className="text-secondary" style={{ fontSize: '0.75rem' }}>AI-Powered Smart E-Notice board</small>
          </div>
        </Link>

        <button className="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navbarContent">
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarContent">
          <ul className="navbar-nav ms-auto align-items-center gap-3 mt-3 mt-lg-0">
            <li className="nav-item">
              <Link className={`nav-link fw-medium ${location.pathname === '/' ? 'active text-info' : 'text-light'}`} to="/">
                <i className="bi bi-card-text me-1.5"></i> Notice Board
              </Link>
            </li>

            <li className="nav-item">
              <button
                type="button"
                className="theme-toggle-btn"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                <i className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`}></i>
              </button>
            </li>
            
            {isAuthenticated ? (
              <>
                <li className="nav-item">
                  <Link className={`nav-link fw-medium ${location.pathname === '/admin/dashboard' ? 'active text-info' : 'text-light'}`} to="/admin/dashboard">
                    <i className="bi bi-speedometer2 me-1.5"></i> Admin Panel
                  </Link>
                </li>
                <li className="nav-item dropdown">
                  <a className="nav-link dropdown-toggle text-light d-flex align-items-center gap-2 fw-medium" href="#" role="button" data-bs-toggle="dropdown">
                    <i className="bi bi-person-circle fs-5"></i> {admin?.username || 'Admin'}
                  </a>
                  <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2 bg-dark border-secondary border-opacity-25">
                    <li><span className="dropdown-item-text text-secondary small">{admin?.email}</span></li>
                    <li><hr className="dropdown-divider border-secondary border-opacity-10" /></li>
                    <li>
                      <button className="dropdown-item text-danger fw-semibold d-flex align-items-center gap-2" onClick={logout}>
                        <i className="bi bi-box-arrow-right"></i> Logout
                      </button>
                    </li>
                  </ul>
                </li>
              </>
            ) : (
              <li className="nav-item">
                <Link className="btn btn-outline-info btn-sm px-4 rounded-pill fw-semibold shadow-sm" to="/login">
                  <i className="bi bi-shield-lock me-1.5"></i> Admin Login
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
