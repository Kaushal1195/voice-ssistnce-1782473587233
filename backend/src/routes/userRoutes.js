const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { updateUserProfile } = require('../controllers/userController');

const router = express.Router();

// Protected routes for user profile management
router.put('/profile', protect, updateUserProfile);

module.exports = router;
