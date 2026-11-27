import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';

// Page Imports
import UserNoticeBoard from './pages/UserNoticeBoard';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import AdminNoticesList from './pages/AdminNoticesList';
import AdminNoticeForm from './pages/AdminNoticeForm';

// Protected Route Guard Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="mt-2 text-secondary small">Authenticating session...</p>
        </div>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const AppContent = () => {
  const { isAuthenticated } = useAuth();
  
  return (
    <div className="d-flex flex-column min-vh-100">
      {/* Navbar is visible globally, except on login screen */}
      <Navbar />
      
      <div className="flex-grow-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<UserNoticeBoard />} />
          <Route path="/login" element={<AdminLogin />} />
          
          {/* Protected Admin Routes */}
          <Route 
            path="/admin/dashboard" 
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/notices" 
            element={
              <ProtectedRoute>
                <AdminNoticesList />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/notices/new" 
            element={
              <ProtectedRoute>
                <AdminNoticeForm />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/notices/:id/edit" 
            element={
              <ProtectedRoute>
                <AdminNoticeForm />
              </ProtectedRoute>
            } 
          />

          {/* Catch-all redirect to public board */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
