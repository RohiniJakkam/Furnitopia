// Guards for routes. "protect" = must be logged in. "adminOnly" = must be an admin.
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Please log in first.' });

    const payload = jwt.verify(token, process.env.JWT_SECRET); // throws if fake or expired
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: 'User no longer exists.' });

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Your login has expired. Please log in again.' });
  }
}

function adminOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Admins only.' });
}

module.exports = { protect, adminOnly };
