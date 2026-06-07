const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { authenticate, isSuperAdmin } = require('../middleware/authMiddleware');

const {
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
} = require('../controllers/userController');

const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) =>
    cb(null, 'photo-' + Date.now() + path.extname(file.originalname)),
});

const uploadMiddleware = multer({
  storage: photoStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase())
      ? cb(null, true)
      : cb(new Error('Hanya file gambar yang diizinkan'));
  },
});

router.get('/profile', authenticate, getProfile);
router.put('/profile', authenticate, updateProfile);
router.put('/profile/password', authenticate, changePassword);
router.put('/profile/photo', authenticate, uploadMiddleware.single('photo'), uploadPhoto);
router.get('/admin-list', authenticate, getAdminList);

router.get('/super-admin/users', authenticate, isSuperAdmin, getAllUsers);
router.get('/super-admin/users/:id', authenticate, isSuperAdmin, getUserDetail);
router.post('/super-admin/users', authenticate, isSuperAdmin, createUser);
router.put('/super-admin/users/:id', authenticate, isSuperAdmin, updateUser);
router.put('/super-admin/users/:id/toggle-active', authenticate, isSuperAdmin, toggleUserActive);
router.delete('/super-admin/users/:id', authenticate, isSuperAdmin, deleteUser);
router.put('/super-admin/users/:id/reset-password', authenticate, isSuperAdmin, resetPassword);

router.get('/super-admin/logs', authenticate, isSuperAdmin, getSystemLogs);

module.exports = router;