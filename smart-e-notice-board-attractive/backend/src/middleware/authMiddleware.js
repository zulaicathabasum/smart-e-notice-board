const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Get token from header
  const authHeader = req.header('Authorization');
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No authorization token, access denied' });
  }

  // Token is usually sent as 'Bearer <token>'
  const token = authHeader.startsWith('Bearer ') 
    ? authHeader.slice(7, authHeader.length).trimLeft() 
    : authHeader;

  if (!token) {
    return res.status(401).json({ message: 'Token format is invalid, access denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_notice_board_token_123');
    req.admin = decoded;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid, authorization failed' });
  }
};
