const express = require('express');
const router = express.Router();
const { authenticate, isSuperAdmin } = require('../middleware/authMiddleware');
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/categoryController');

router.get('/', getCategories);
router.post('/', authenticate, isSuperAdmin, createCategory);
router.put('/:id', authenticate, isSuperAdmin, updateCategory);
router.delete('/:id', authenticate, isSuperAdmin, deleteCategory);

module.exports = router;