// In local development, Vite's dev server proxy (see vite.config.js) forwards
// relative "/api" and "/uploads" requests to the backend automatically, so
// VITE_API_URL can be left empty.
//
// In production, the frontend and backend are usually deployed to two
// different domains (e.g. a static site on Vercel/Netlify + an API on
// Render), so there is no proxy. Set VITE_API_URL to your deployed backend's
// full URL (e.g. https://your-backend.onrender.com) in a .env file or in
// your hosting provider's environment variable settings, and every request
// below will be pointed at it automatically.

export const API_BASE_URL = import.meta.env.VITE_API_URL || '';

// Prefixes a backend-relative path (e.g. "/uploads/notice-123.png") with the
// API base URL so uploaded images/attachments load correctly once frontend
// and backend are on separate domains. Safe to use even when API_BASE_URL is
// empty (local dev) or when the path is already an absolute URL.
export function getFileUrl(path) {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path}`;
}
