const db = require('../config/db');
const fs = require('fs');
const path = require('path');

// 1. Get All Notices (Public or Admin)
exports.getNotices = async (req, res) => {
  const { category_id, priority, search, status, include_expired } = req.query;
  const now = new Date().toISOString().slice(0, 19).replace('T', ' '); // YYYY-MM-DD HH:MM:SS format
  
  let sql = `
    SELECT n.*, c.name as category_name 
    FROM notices n
    LEFT JOIN categories c ON n.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  // Filter out drafts for public notice board
  if (status && status !== 'all') {
    sql += ` AND n.status = ?`;
    params.push(status);
  } else if (!status) {
    // If not specified, default to Published for safety
    sql += ` AND n.status = 'Published'`;
  }

  // Filter by category
  if (category_id) {
    sql += ` AND n.category_id = ?`;
    params.push(category_id);
  }

  // Filter by priority
  if (priority) {
    sql += ` AND n.priority = ?`;
    params.push(priority);
  }

  // Expiry handling: filter out expired for public board unless include_expired=true
  if (include_expired !== 'true') {
    sql += ` AND (n.expires_at IS NULL OR n.expires_at > ?)`;
    params.push(now);
  }

  // Search keyword (matches title, content, or tags)
  if (search) {
    sql += ` AND (n.title LIKE ? OR n.content LIKE ? OR n.tags LIKE ?)`;
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam);
  }

  // Sort pinned first, then by creation date
  sql += ` ORDER BY n.is_pinned DESC, n.created_at DESC`;

  try {
    const notices = await db.query(sql, params);
    
    // Fetch attachments for all returned notices
    for (let notice of notices) {
      const attachments = await db.query('SELECT * FROM attachments WHERE notice_id = ?', [notice.id]);
      notice.attachments = attachments || [];
      // Clean structure
      notice.is_pinned = !!notice.is_pinned; // Cast to boolean
    }
    
    res.json(notices);
  } catch (err) {
    console.error('Error fetching notices:', err.message);
    res.status(500).json({ message: 'Server error fetching notices' });
  }
};

// 2. Get Single Notice & Track View
exports.getNoticeById = async (req, res) => {
  const { id } = req.params;
  const ipAddress = req.ip || req.connection.remoteAddress;

  try {
    const notices = await db.query(
      'SELECT n.*, c.name as category_name FROM notices n LEFT JOIN categories c ON n.category_id = c.id WHERE n.id = ?', 
      [id]
    );

    if (notices.length === 0) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    const notice = notices[0];
    notice.is_pinned = !!notice.is_pinned;

    // Attachments
    const attachments = await db.query('SELECT * FROM attachments WHERE notice_id = ?', [id]);
    notice.attachments = attachments || [];

    // View tracking analytics: prevent duplicate view counts from the same IP within 1 hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    const recentViews = await db.query(
      'SELECT id FROM notice_views WHERE notice_id = ? AND ip_address = ? AND viewed_at > ?',
      [id, ipAddress, oneHourAgo]
    );

    if (recentViews.length === 0) {
      // Increment view counter in notices table
      await db.query('UPDATE notices SET views_count = views_count + 1 WHERE id = ?', [id]);
      // Insert tracking log
      await db.query('INSERT INTO notice_views (notice_id, ip_address) VALUES (?, ?)', [id, ipAddress]);
      notice.views_count += 1;
    }

    res.json(notice);
  } catch (err) {
    console.error('Error fetching notice details:', err.message);
    res.status(500).json({ message: 'Server error fetching notice' });
  }
};

// 3. Create Notice (Admin only)
exports.createNotice = async (req, res) => {
  const { title, content, summary, category_id, priority, is_pinned, expires_at, status, tags } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and Content are required fields' });
  }

  // Convert types
  const categoryId = category_id ? parseInt(category_id) : null;
  const pin = is_pinned === 'true' || is_pinned === true || is_pinned === 1 ? 1 : 0;
  const expiry = expires_at && expires_at !== 'null' && expires_at !== '' ? expires_at : null;

  try {
    const result = await db.query(
      `INSERT INTO notices (title, content, summary, category_id, priority, is_pinned, expires_at, status, tags)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, content, summary || null, categoryId, priority || 'Medium', pin, expiry, status || 'Published', tags || '']
    );

    const noticeId = result.insertId;

    // Handle uploaded file if present
    if (req.file) {
      // Relative path for client serving
      const relativePath = `/uploads/${req.file.filename}`;
      await db.query(
        `INSERT INTO attachments (notice_id, file_path, file_name, file_type, file_size)
         VALUES (?, ?, ?, ?, ?)`,
        [noticeId, relativePath, req.file.originalname, req.file.mimetype, req.file.size]
      );
    }

    res.status(201).json({ 
      message: 'Notice created successfully', 
      noticeId 
    });
  } catch (err) {
    console.error('Error creating notice:', err.message);
    res.status(500).json({ message: 'Server error creating notice' });
  }
};

// 4. Update Notice (Admin only)
exports.updateNotice = async (req, res) => {
  const { id } = req.params;
  const { title, content, summary, category_id, priority, is_pinned, expires_at, status, tags, delete_attachment } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and Content are required' });
  }

  const categoryId = category_id ? parseInt(category_id) : null;
  const pin = is_pinned === 'true' || is_pinned === true || is_pinned === 1 ? 1 : 0;
  const expiry = expires_at && expires_at !== 'null' && expires_at !== '' ? expires_at : null;

  try {
    // Check if notice exists
    const existing = await db.query('SELECT id FROM notices WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    // Perform Notice details update
    await db.query(
      `UPDATE notices 
       SET title = ?, content = ?, summary = ?, category_id = ?, priority = ?, is_pinned = ?, expires_at = ?, status = ?, tags = ?
       WHERE id = ?`,
      [title, content, summary || null, categoryId, priority || 'Medium', pin, expiry, status || 'Published', tags || '', id]
    );

    // Delete old attachment if requested
    if (delete_attachment === 'true' || delete_attachment === true) {
      const attachments = await db.query('SELECT file_path FROM attachments WHERE notice_id = ?', [id]);
      if (attachments.length > 0) {
        const fullPath = path.join(__dirname, '..', '..', attachments[0].file_path);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
        await db.query('DELETE FROM attachments WHERE notice_id = ?', [id]);
      }
    }

    // Save new uploaded file if any
    if (req.file) {
      // First clear any old attachment to maintain 1 attachment per notice limit in form
      const oldAttachments = await db.query('SELECT file_path FROM attachments WHERE notice_id = ?', [id]);
      if (oldAttachments.length > 0) {
        const fullPath = path.join(__dirname, '..', '..', oldAttachments[0].file_path);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
        }
        await db.query('DELETE FROM attachments WHERE notice_id = ?', [id]);
      }

      const relativePath = `/uploads/${req.file.filename}`;
      await db.query(
        `INSERT INTO attachments (notice_id, file_path, file_name, file_type, file_size)
         VALUES (?, ?, ?, ?, ?)`,
        [id, relativePath, req.file.originalname, req.file.mimetype, req.file.size]
      );
    }

    res.json({ message: 'Notice updated successfully' });
  } catch (err) {
    console.error('Error updating notice:', err.message);
    res.status(500).json({ message: 'Server error updating notice' });
  }
};

// 5. Delete Notice (Admin only)
exports.deleteNotice = async (req, res) => {
  const { id } = req.params;

  try {
    // Delete files first
    const attachments = await db.query('SELECT file_path FROM attachments WHERE notice_id = ?', [id]);
    for (let file of attachments) {
      const fullPath = path.join(__dirname, '..', '..', file.file_path);
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }

    const result = await db.query('DELETE FROM notices WHERE id = ?', [id]);
    
    // Depending on backend fallback (MySQL affectedRows or SQLite affectedRows)
    // mysql returns affectedRows, sqlite mock queries return affectedRows
    const affected = result.affectedRows !== undefined ? result.affectedRows : 1;

    if (affected === 0) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    res.json({ message: 'Notice deleted successfully' });
  } catch (err) {
    console.error('Error deleting notice:', err.message);
    res.status(500).json({ message: 'Server error deleting notice' });
  }
};

// 6. Dashboard Analytics Endpoint
exports.getDashboardStats = async (req, res) => {
  const now = new Date().toISOString().slice(0, 19).replace('T', ' '); // ISO date in local format

  try {
    // A. Total notices
    const totalNoticesRes = await db.query('SELECT COUNT(*) as count FROM notices');
    const totalNotices = totalNoticesRes[0].count;

    // B. Active notices
    const activeNoticesRes = await db.query(
      "SELECT COUNT(*) as count FROM notices WHERE status = 'Published' AND (expires_at IS NULL OR expires_at > ?)", 
      [now]
    );
    const activeNotices = activeNoticesRes[0].count;

    // C. Expired notices
    const expiredNoticesRes = await db.query(
      "SELECT COUNT(*) as count FROM notices WHERE expires_at IS NOT NULL AND expires_at <= ?", 
      [now]
    );
    const expiredNotices = expiredNoticesRes[0].count;

    // D. Total views count
    const totalViewsRes = await db.query('SELECT SUM(views_count) as total_views FROM notices');
    const totalViews = totalViewsRes[0].total_views || 0;

    // E. High-priority notice count
    const highPriorityRes = await db.query("SELECT COUNT(*) as count FROM notices WHERE priority = 'High' AND (expires_at IS NULL OR expires_at > ?)", [now]);
    const highPriorityCount = highPriorityRes[0].count;

    // F. Notices by category
    const categoryStats = await db.query(`
      SELECT c.name as category, COUNT(n.id) as count 
      FROM categories c 
      LEFT JOIN notices n ON c.id = n.category_id AND (n.expires_at IS NULL OR n.expires_at > ?)
      GROUP BY c.id
    `, [now]);

    // G. Views over time / Recent views list
    const recentActivity = await db.query(`
      SELECT n.title, n.priority, c.name as category_name, n.views_count, n.created_at
      FROM notices n
      LEFT JOIN categories c ON n.category_id = c.id
      ORDER BY n.created_at DESC
      LIMIT 5
    `);

    res.json({
      summary: {
        totalNotices,
        activeNotices,
        expiredNotices,
        totalViews,
        highPriorityCount
      },
      categoryStats,
      recentActivity
    });
  } catch (err) {
    console.error('Error fetching dashboard analytics:', err.message);
    res.status(500).json({ message: 'Server error gathering stats' });
  }
};
