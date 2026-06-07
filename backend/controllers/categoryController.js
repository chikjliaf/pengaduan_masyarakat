const db = require('../config/database');

const getCategories = (req, res) => {
  db.query('SELECT * FROM categories ORDER BY name ASC', (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error', error: err.message });
    res.json({ data: rows });
  });
};

const createCategory = (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: 'Nama kategori wajib diisi' });

  db.query(
    'INSERT INTO categories (name, description) VALUES (?, ?)',
    [name, description || ''],
    (err) => {
      if (err) return res.status(500).json({ message: 'Server error', error: err.message });
      res.status(201).json({ message: 'Kategori berhasil dibuat' });
    }
  );
};

const updateCategory = (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;

  if (!name) return res.status(400).json({ message: 'Nama kategori wajib diisi' });

  db.query(
    'UPDATE categories SET name = ?, description = ? WHERE id = ?',
    [name, description || '', id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Server error' });
      if (result.affectedRows === 0) return res.status(404).json({ message: 'Kategori tidak ditemukan' });
      res.json({ message: 'Kategori berhasil diupdate' });
    }
  );
};

const deleteCategory = (req, res) => {
  const { id } = req.params;

  db.query('SELECT id FROM complaints WHERE category_id = ? LIMIT 1', [id], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Server error' });
    if (rows.length) {
      return res.status(400).json({ message: 'Kategori tidak bisa dihapus karena masih dipakai di laporan' });
    }

    db.query('DELETE FROM categories WHERE id = ?', [id], (err2, result) => {
      if (err2) return res.status(500).json({ message: 'Server error' });
      if (result.affectedRows === 0) return res.status(404).json({ message: 'Kategori tidak ditemukan' });
      res.json({ message: 'Kategori berhasil dihapus' });
    });
  });
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };