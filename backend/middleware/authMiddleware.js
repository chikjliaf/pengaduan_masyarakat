const jwt = require('jsonwebtoken');
const db = require('../config/database');

const authenticate = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Token tidak ditemukan' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: 'Token tidak valid' });
    }

    db.query('SELECT id, name, email, role, is_active FROM users WHERE id = ?', [decoded.id], (err2, rows) => {
      if (err2) return res.status(500).json({ message: 'Server error' });
      if (!rows.length) return res.status(401).json({ message: 'User tidak ditemukan' });
      if (!rows[0].is_active) return res.status(403).json({ message: 'Akun dinonaktifkan' });

      req.user = rows[0];
      next();
    });
  });
};

const isAdmin = (req, res, next) => {
  if (!['admin', 'super_admin'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Akses ditolak' });
  }
  next();
};

const isSuperAdmin = (req, res, next) => {
  if (req.user.role !== 'super_admin') {
    return res.status(403).json({ message: 'Akses ditolak' });
  }
  next();
};

module.exports = { authenticate, isAdmin, isSuperAdmin };