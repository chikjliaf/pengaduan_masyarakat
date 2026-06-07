const db = require('../config/database');

const sendNotification = (user_id, complaint_id, message) => {
  db.query(
    'INSERT INTO notifications (user_id, complaint_id, message, created_at) VALUES (?, ?, ?, NOW())',
    [user_id, complaint_id, message]
  );
};

const createComplaint = (req, res) => {
  const { title, description, category_id, latitude, longitude, address } = req.body;
  const user_id = req.user.id;

  if (!title || !description || !category_id || !address) {
    return res.status(400).json({ message: 'Field title, description, category_id, address wajib diisi' });
  }

  const sql = `
    INSERT INTO complaints (user_id, category_id, title, description, latitude, longitude, address, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', NOW())
  `;

  db.query(sql, [user_id, category_id, title, description, latitude || null, longitude || null, address], (err, result) => {
    if (err) return res.status(500).json({ message: 'Server error', error: err.message });

    const complaint_id = result.insertId;

    if (req.files && req.files.length > 0) {
      const promises = req.files.map(f =>
        new Promise((resolve, reject) => {
          db.query(
            'INSERT INTO complaint_images (complaint_id, image_url, type, created_at) VALUES (?, ?, "before", NOW())',
            [complaint_id, `/uploads/${f.filename}`],
            err => (err ? reject(err) : resolve())
          );
        })
      );
      Promise.all(promises)
        .then(() => res.status(201).json({ message: 'Laporan berhasil dibuat', complaint_id }))
        .catch(() => res.status(201).json({ message: 'Laporan dibuat, tapi gagal simpan foto', complaint_id }));
    } else {
      res.status(201).json({ message: 'Laporan berhasil dibuat', complaint_id });
    }
  });
};

const getMyComplaints = (req, res) => {
  const user_id = req.user.id;

  const sql = `
    SELECT c.*, cat.name AS category_name,
      (SELECT image_url FROM complaint_images ci WHERE ci.complaint_id = c.id LIMIT 1) AS thumbnail
    FROM complaints c
    LEFT JOIN categories cat ON c.category_id = cat.id
    WHERE c.user_id = ?
    ORDER BY c.created_at DESC
  `;

  db.query(sql, [user_id], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error', error: err.message });
    res.json({ data: rows });
  });
};

const getPublicComplaints = (req, res) => {
  const { category_id, status, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  let conditions = ["c.status IN ('approved', 'in_progress', 'selesai')"];
  let params = [];

  if (category_id) { conditions.push('c.category_id = ?'); params.push(category_id); }
  if (status) { conditions.push('c.status = ?'); params.push(status); }

  const sql = `
    SELECT c.id, c.title, c.status, c.address, c.created_at,
      cat.name AS category_name,
      (SELECT image_url FROM complaint_images ci WHERE ci.complaint_id = c.id LIMIT 1) AS thumbnail
    FROM complaints c
    LEFT JOIN categories cat ON c.category_id = cat.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY c.created_at DESC
    LIMIT ? OFFSET ?
  `;

  params.push(parseInt(limit), parseInt(offset));

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error', error: err.message });
    res.json({ data: rows, page: parseInt(page), limit: parseInt(limit) });
  });
};

const getComplaintById = (req, res) => {
  const { id } = req.params;
  const user = req.user;

  const sql = `
    SELECT c.*,
      cat.name AS category_name,
      u.name AS reporter_name, u.email AS reporter_email
    FROM complaints c
    LEFT JOIN categories cat ON c.category_id = cat.id
    LEFT JOIN users u ON c.user_id = u.id
    WHERE c.id = ?
  `;

  db.query(sql, [id], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (!rows.length) return res.status(404).json({ message: 'Laporan tidak ditemukan' });

    const complaint = rows[0];
    if (
      user.role === 'user' &&
      complaint.user_id !== user.id &&
      !['approved', 'in_progress', 'selesai'].includes(complaint.status)
    ) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }

    db.query('SELECT * FROM complaint_images WHERE complaint_id = ?', [id], (err2, images) => {
      if (err2) return res.status(500).json({ message: 'Server error' });

      db.query(
        `SELECT csl.*, u.name AS changed_by_name
         FROM complaint_status_logs csl
         LEFT JOIN users u ON csl.changed_by = u.id
         WHERE csl.complaint_id = ?
         ORDER BY csl.created_at ASC`,
        [id],
        (err3, logs) => {
          if (err3) return res.status(500).json({ message: 'Server error' });

          db.query(
            `SELECT cc.*, u.name 
             FROM complaint_comments cc
             JOIN users u ON cc.user_id = u.id
             WHERE cc.complaint_id = ?
             ORDER BY cc.created_at ASC`,
            [id],
            (err4, comments) => {
              if (err4) return res.status(500).json({ message: 'Server error' });
              res.json({ data: { ...complaint, images, status_logs: logs, comments } });
            }
          );
        }
      );
    });
  });
};

const createComment = (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;
  const { comment } = req.body;

  if (!comment) return res.status(400).json({ message: 'Komentar tidak boleh kosong' });

  db.query(
    'INSERT INTO complaint_comments (complaint_id, user_id, comment, created_at) VALUES (?, ?, ?, NOW())',
    [id, user_id, comment],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error' });

      db.query('SELECT user_id, title FROM complaints WHERE id = ?', [id], (err2, rows) => {
        if (!err2 && rows.length && rows[0].user_id !== user_id) {
          sendNotification(
            rows[0].user_id,
            id,
            `Admin membalas laporan kamu "${rows[0].title}".`
          );
        }
      });

      res.status(201).json({ message: 'Komentar berhasil ditambahkan' });
    }
  );
};

const getAllComplaints = (req, res) => {
  const { status, category_id, search, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;

  let conditions = ['1=1'];
  let params = [];

  if (status) { conditions.push('c.status = ?'); params.push(status); }
  if (category_id) { conditions.push('c.category_id = ?'); params.push(category_id); }
  if (search) { conditions.push('(c.title LIKE ? OR u.name LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }

  const sql = `
    SELECT c.*, u.name AS reporter_name, cat.name AS category_name, c.assigned_to AS assigned_to_name
    FROM complaints c
    LEFT JOIN users u ON c.user_id = u.id
    LEFT JOIN categories cat ON c.category_id = cat.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY c.created_at DESC
    LIMIT ? OFFSET ?
  `;

  params.push(parseInt(limit), parseInt(offset));

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    res.json({ data: rows });
  });
};

const approveComplaint = (req, res) => {
  const { id } = req.params;
  const admin_id = req.user.id;

  db.query(
    "UPDATE complaints SET status = 'approved' WHERE id = ? AND status = 'pending'",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (result.affectedRows === 0) return res.status(400).json({ message: 'Gagal approve' });

      db.query(
        "INSERT INTO complaint_status_logs (complaint_id, status, note, changed_by, created_at) VALUES (?, 'approved', 'Disetujui admin', ?, NOW())",
        [id, admin_id]
      );

      db.query('SELECT user_id FROM complaints WHERE id = ?', [id], (err, rows) => {
        if (!err && rows.length) {
          sendNotification(rows[0].user_id, id, 'Laporan kamu telah disetujui dan akan segera diproses.');
        }
      });

      res.json({ message: 'Berhasil approve laporan' });
    }
  );
};

const rejectComplaint = (req, res) => {
  const { id } = req.params;
  const { reject_reason } = req.body;
  const admin_id = req.user.id;

  if (!reject_reason) return res.status(400).json({ message: 'Alasan wajib diisi' });

  db.query(
    "UPDATE complaints SET status = 'rejected', reject_reason = ? WHERE id = ? AND status = 'pending'",
    [reject_reason, id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (result.affectedRows === 0) return res.status(400).json({ message: 'Gagal reject' });

      db.query(
        "INSERT INTO complaint_status_logs (complaint_id, status, note, changed_by, created_at) VALUES (?, 'rejected', ?, ?, NOW())",
        [id, reject_reason, admin_id]
      );

      db.query('SELECT user_id FROM complaints WHERE id = ?', [id], (err, rows) => {
        if (!err && rows.length) {
          sendNotification(rows[0].user_id, id, `Laporan kamu ditolak. Alasan: ${reject_reason}`);
        }
      });

      res.json({ message: 'Berhasil reject laporan' });
    }
  );
};

const assignComplaint = (req, res) => {
  const { id } = req.params;
  const { assigned_to, estimated_arrival } = req.body;
  const admin_id = req.user.id;

  if (!assigned_to) return res.status(400).json({ message: 'Nama petugas wajib diisi' });

  db.query(
    "UPDATE complaints SET assigned_to = ?, estimated_arrival = ?, status = 'in_progress' WHERE id = ? AND status = 'approved'",
    [assigned_to, estimated_arrival || null, id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (result.affectedRows === 0) return res.status(400).json({ message: 'Gagal assign' });

      db.query(
        "INSERT INTO complaint_status_logs (complaint_id, status, note, changed_by, created_at) VALUES (?, 'in_progress', ?, ?, NOW())",
        [id, `Diteruskan ke petugas: ${assigned_to}${estimated_arrival ? `, estimasi kedatangan: ${estimated_arrival}` : ''}`, admin_id]
      );

      db.query('SELECT user_id FROM complaints WHERE id = ?', [id], (err, rows) => {
        if (!err && rows.length) {
          const msg = estimated_arrival
            ? `Laporan kamu sedang dikerjakan oleh ${assigned_to}. Estimasi kedatangan: ${estimated_arrival}.`
            : `Laporan kamu sedang dikerjakan oleh ${assigned_to}.`;
          sendNotification(rows[0].user_id, id, msg);
        }
      });

      res.json({ message: 'Berhasil assign laporan' });
    }
  );
};

const updateProgress = (req, res) => {
  const { id } = req.params;
  const { note, mark_selesai } = req.body;
  const admin_id = req.user.id;

  const status = mark_selesai === '1' || mark_selesai === true ? 'selesai' : 'in_progress';

  db.query("UPDATE complaints SET status = ? WHERE id = ?", [status, id], (err, result) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (result.affectedRows === 0) return res.status(400).json({ message: 'Gagal update' });

    db.query(
      "INSERT INTO complaint_status_logs (complaint_id, status, note, changed_by, created_at) VALUES (?, ?, ?, ?, NOW())",
      [id, status, note || '', admin_id]
    );

    if (req.files && req.files.length > 0) {
      req.files.forEach(f => {
        db.query(
          'INSERT INTO complaint_images (complaint_id, image_url, type, created_at) VALUES (?, ?, "after", NOW())',
          [id, `/uploads/${f.filename}`]
        );
      });
    }

    db.query('SELECT user_id FROM complaints WHERE id = ?', [id], (err, rows) => {
      if (!err && rows.length) {
        const msg = status === 'selesai'
          ? 'Laporan kamu telah selesai ditangani! Berikan rating dan feedback kamu.'
          : 'Ada update progress pada laporan kamu.';
        sendNotification(rows[0].user_id, id, msg);
      }
    });

    res.json({ message: 'Progress berhasil diupdate' });
  });
};

const giveFeedback = (req, res) => {
  const { id } = req.params;
  const { rating, feedback } = req.body;
  const user_id = req.user.id;

  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating 1-5' });

  db.query(
    "SELECT * FROM complaints WHERE id = ? AND user_id = ? AND status = 'selesai'",
    [id, user_id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (!rows.length) return res.status(400).json({ message: 'Tidak bisa kasih feedback' });

      db.query(
        "UPDATE complaints SET rating = ?, feedback = ? WHERE id = ?",
        [rating, feedback || '', id],
        (err2) => {
          if (err2) return res.status(500).json({ message: 'Server error' });
          res.json({ message: 'Feedback berhasil' });
        }
      );
    }
  );
};

const deleteComplaint = (req, res) => {
  const { id } = req.params;
  const user_id = req.user.id;

  db.query(
    'SELECT * FROM complaints WHERE id = ? AND user_id = ? AND status = "pending"',
    [id, user_id],
    (err, rows) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (!rows.length) return res.status(403).json({ message: 'Laporan tidak ditemukan atau tidak bisa dihapus.' });

      db.query('DELETE FROM complaint_images WHERE complaint_id = ?', [id], () => {
        db.query('DELETE FROM complaints WHERE id = ?', [id], (err2) => {
          if (err2) return res.status(500).json({ message: 'Server error' });
          res.json({ message: 'Laporan berhasil dihapus' });
        });
      });
    }
  );
};

module.exports = {
  createComplaint,
  getMyComplaints,
  getPublicComplaints,
  getComplaintById,
  getAllComplaints,
  approveComplaint,
  rejectComplaint,
  assignComplaint,
  updateProgress,
  giveFeedback,
  createComment,
  deleteComplaint,
};