const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.login = async (req, res) => {
  const { username, password } = req.body;

  // Basic validation
  if (!username || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  try {
    // Check for existing admin
    const admins = await db.query('SELECT * FROM admins WHERE username = ?', [username]);
    
    if (admins.length === 0) {
      return res.status(400).json({ message: 'Admin user does not exist' });
    }

    const admin = admins[0];

    // Validate password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Sign JWT Token
    const payload = {
      id: admin.id,
      username: admin.username,
      email: admin.email
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'super_secret_notice_board_token_123',
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          admin: {
            id: admin.id,
            username: admin.username,
            email: admin.email
          }
        });
      }
    );
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error during login authentication' });
  }
};

exports.getAdminDetails = async (req, res) => {
  try {
    const admins = await db.query('SELECT id, username, email, created_at FROM admins WHERE id = ?', [req.admin.id]);
    if (admins.length === 0) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    res.json(admins[0]);
  } catch (err) {
    console.error('Error fetching admin details:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
};
