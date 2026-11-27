import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { logout, admin } = useAuth();

  return (
    <div className="sidebar-glass d-flex flex-column p-0 py-4 h-100">
      <div className="px-4 mb-4">
        <h5 className="fw-bold m-0 text-white" style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.02em' }}>ADMIN CONTROL</h5>
        <small className="text-secondary">Manage campus announcements</small>
      </div>

      <hr className="text-secondary mx-3 opacity-10" />

      <ul className="nav nav-pills flex-column mb-auto">
        <li className="nav-item">
          <NavLink to="/admin/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-grid-1x2-fill"></i>
            <span>Dashboard Stats</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/admin/notices" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            <i className="bi bi-megaphone-fill"></i>
            <span>All Notices</span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/admin/notices/new" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <i className="bi bi-plus-circle-fill"></i>
            <span>Publish Notice</span>
          </NavLink>
        </li>
      </ul>

      <hr className="text-secondary mx-3 opacity-10" />

      <div className="px-3">
        <div className="bg-surface-elevated p-3 rounded-4 mb-3 border border-secondary border-opacity-10 d-none d-lg-block">
          <div className="d-flex align-items-center gap-2.5">
            <div className="bg-primary-gradient text-white rounded-circle d-flex align-items-center justify-content-center fw-bold shadow-sm" style={{ width: '38px', height: '38px' }}>
              {admin?.username?.charAt(0).toUpperCase() || 'A'}
            </div>
            <div className="overflow-hidden">
              <span className="fw-bold d-block text-truncate text-white small">{admin?.username}</span>
              <small className="text-secondary d-block text-truncate" style={{ fontSize: '0.7rem' }}>Administrator</small>
            </div>
          </div>
        </div>

        <button onClick={logout} className="btn btn-outline-danger w-100 rounded-pill d-flex align-items-center justify-content-center gap-2 py-2.5 fw-semibold">
          <i className="bi bi-box-arrow-left"></i>
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
