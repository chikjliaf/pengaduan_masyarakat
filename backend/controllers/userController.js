const db = require('../config/database');
const bcrypt = require('bcryptjs');

const getProfile = (req, res) => {
  db.query(
    'SELECT id, name, email, role, is_active, created_at, profile_photo FROM users WHERE id = ?',
    [req.user.id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (!rows.length) return res.status(404).json({ message: 'User tidak ditemukan' });
      res.json({ data: rows[0] });
    }
  );
};

const updateProfile = (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) {
    return res.status(400).json({ message: 'Name dan email wajib diisi' });
  }

  db.query(
    'UPDATE users SET name = ?, email = ? WHERE id = ?',
    [name, email, req.user.id],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Profile berhasil diupdate' });
    }
  );
};

const changePassword = async (req, res) => {
  const { old_password, new_password } = req.body;

  if (!old_password || !new_password) {
    return res.status(400).json({ message: 'Password lama dan baru wajib diisi' });
  }

  db.query('SELECT * FROM users WHERE id = ?', [req.user.id], async (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!rows.length) return res.status(404).json({ message: 'User tidak ditemukan' });

    const valid = await bcrypt.compare(old_password, rows[0].password);
    if (!valid) return res.status(401).json({ message: 'Password lama salah' });

    const hashed = await bcrypt.hash(new_password, 10);

    db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id], (err2) => {
      if (err2) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Password berhasil diubah' });
    });
  });
};

const getAllUsers = (req, res) => {
  const { role, is_active, search, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  let conditions = ['1=1'];
  let params = [];

  if (role) {
    conditions.push('role = ?');
    params.push(role);
  }

  if (is_active !== undefined && is_active !== '') {
    conditions.push('is_active = ?');
    params.push(is_active);
  }

  if (search) {
    conditions.push('(name LIKE ? OR email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  params.push(parseInt(limit), parseInt(offset));

  db.query(
    `SELECT id, name, email, role, is_active, created_at FROM users
     WHERE ${conditions.join(' AND ')}
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    params,
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ data: rows, page: parseInt(page), limit: parseInt(limit) });
    }
  );
};

const createUser = async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email, password wajib diisi' });
  }

  const validRoles = ['user', 'admin', 'super_admin'];
  const userRole = validRoles.includes(role) ? role : 'user';

  db.query('SELECT id FROM users WHERE email = ?', [email], async (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (rows.length) return res.status(409).json({ message: 'Email sudah terdaftar' });

    const hashed = await bcrypt.hash(password, 10);

    db.query(
      'INSERT INTO users (name, email, password, role, is_active, created_at) VALUES (?, ?, ?, ?, true, NOW())',
      [name, email, hashed, userRole],
      (err2) => {
        if (err2) return res.status(500).json({ message: 'Server error' });
        res.status(201).json({ message: 'User berhasil dibuat' });
      }
    );
  });
};

const updateUser = (req, res) => {
  const { name, email, role, is_active } = req.body;
  const { id } = req.params;

  db.query(
    'UPDATE users SET name = ?, email = ?, role = ?, is_active = ? WHERE id = ?',
    [name, email, role, is_active, id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (!result.affectedRows) return res.status(404).json({ message: 'User tidak ditemukan' });
      res.json({ message: 'User berhasil diupdate' });
    }
  );
};

const toggleUserActive = (req, res) => {
  const { id } = req.params;

  db.query('SELECT is_active FROM users WHERE id = ?', [id], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!rows.length) return res.status(404).json({ message: 'User tidak ditemukan' });

    const newStatus = !rows[0].is_active;

    db.query('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, id], (err2) => {
      if (err2) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Status user berhasil diubah' });
    });
  });
};

const deleteUser = (req, res) => {
  const { id } = req.params;

  if (parseInt(id) === req.user.id) {
    return res.status(400).json({ message: 'Tidak bisa menghapus akun sendiri' });
  }

  db.query('DELETE FROM users WHERE id = ?', [id], (err, result) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!result.affectedRows) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json({ message: 'User berhasil dihapus' });
  });
};

const resetPassword = async (req, res) => {
  const { id } = req.params;
  const { new_password } = req.body;

  if (!new_password) {
    return res.status(400).json({ message: 'Password baru wajib diisi' });
  }

  const hashed = await bcrypt.hash(new_password, 10);

  db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, id], (err, result) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!result.affectedRows) return res.status(404).json({ message: 'User tidak ditemukan' });
    res.json({ message: 'Password berhasil direset' });
  });
};

const getSystemLogs = (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  db.query(
    `SELECT l.*, u.name AS admin_name, u.email AS admin_email
     FROM admin_system_logs l
     LEFT JOIN users u ON l.admin_id = u.id
     ORDER BY l.created_at DESC
     LIMIT ? OFFSET ?`,
    [parseInt(limit), parseInt(offset)],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ data: rows });
    }
  );
};

const getAdminList = (req, res) => {
  db.query(
    "SELECT id, name, email FROM users WHERE role = 'admin' AND is_active = 1 ORDER BY name ASC",
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ data: rows });
    }
  );
};

const uploadPhoto = (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'File foto wajib diupload' });
  const photo_url = `/uploads/${req.file.filename}`;
  db.query(
    'UPDATE users SET profile_photo = ? WHERE id = ?',
    [photo_url, req.user.id],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Foto profil berhasil diupdate', photo_url });
    }
  );
};

const getUserDetail = (req, res) => {
  const { id } = req.params;

  db.query(
    'SELECT id, name, email, role, is_active, created_at, last_login FROM users WHERE id = ?',
    [id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (!rows.length) return res.status(404).json({ message: 'User tidak ditemukan' });

      const user = rows[0];

      db.query(
        `SELECT id, title, status, created_at FROM complaints WHERE user_id = ? ORDER BY created_at DESC LIMIT 5`,
        [id],
        (err2, complaints) => {
          if (err2) return res.status(500).json({ message: 'Server error' });

          res.json({ data: { ...user, complaints } });
        }
      );
    }
  );
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
  getAllUsers,
  createUser,
  updateUser,
  toggleUserActive,
  deleteUser,
  resetPassword,
  getSystemLogs,
  getAdminList,
  uploadPhoto,
  getUserDetail,
};