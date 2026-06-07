const db = require('../config/database');

const createComment = (req, res) => {
  const { complaint_id, comment, parent_id } = req.body;
  const user_id = req.user.id;

  if (!complaint_id || !comment) {
    return res.status(400).json({ message: 'complaint_id dan comment wajib diisi' });
  }

  db.query(
    `INSERT INTO complaint_comments (complaint_id, user_id, comment, parent_id)
     VALUES (?, ?, ?, ?)`,
    [complaint_id, user_id, comment, parent_id || null],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });

      res.status(201).json({
        message: 'Komentar berhasil ditambahkan',
        comment_id: result.insertId
      });
    }
  );
};

const getCommentsByComplaint = (req, res) => {
  const { id } = req.params;

  db.query(
    `SELECT cc.*, u.name
     FROM complaint_comments cc
     JOIN users u ON cc.user_id = u.id
     WHERE cc.complaint_id = ?
     ORDER BY cc.created_at ASC`,
    [id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });

      res.json({ data: rows });
    }
  );
};

module.exports = {
  createComment,
  getCommentsByComplaint
};