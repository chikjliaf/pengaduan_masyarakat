const db = require('../config/database');

const getNotifications = (req, res) => {
  const user_id = req.user.id;

  db.query(
    `SELECT n.*, c.title AS complaint_title
     FROM notifications n
     LEFT JOIN complaints c ON n.complaint_id = c.id
     WHERE n.user_id = ?
     ORDER BY n.created_at DESC
     LIMIT 20`,
    [user_id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      const unread = rows.filter(r => !r.is_read).length;
      res.json({ data: rows, unread });
    }
  );
};

const markAsRead = (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  db.query(
    'UPDATE notifications SET is_read = true WHERE id = ? AND user_id = ?',
    [id, user_id],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Notifikasi ditandai dibaca' });
    }
  );
};

const markAllAsRead = (req, res) => {
  const user_id = req.user.id;

  db.query(
    'UPDATE notifications SET is_read = true WHERE user_id = ?',
    [user_id],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      res.json({ message: 'Semua notifikasi ditandai dibaca' });
    }
  );
};

module.exports = { getNotifications, markAsRead, markAllAsRead };