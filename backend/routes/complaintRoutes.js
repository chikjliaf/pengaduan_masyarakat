const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticate, isAdmin } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/complaintController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) =>
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname)),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(new Error('Hanya file gambar yang diizinkan'));
  },
});

router.get('/public', getPublicComplaints);
router.get('/my', authenticate, getMyComplaints);
router.get('/admin/all', authenticate, isAdmin, getAllComplaints);

router.post('/', authenticate, upload.array('images', 5), createComplaint);
router.post('/:id/feedback', authenticate, giveFeedback);
router.post('/:id/comment', authenticate, createComment);

router.get('/:id', authenticate, getComplaintById);
router.delete('/:id', authenticate, deleteComplaint);
router.put('/admin/:id/approve', authenticate, isAdmin, approveComplaint);
router.put('/admin/:id/reject', authenticate, isAdmin, rejectComplaint);
router.put('/admin/:id/assign', authenticate, isAdmin, assignComplaint);
router.put('/admin/:id/progress', authenticate, isAdmin, upload.array('images', 5), updateProgress);

module.exports = router;