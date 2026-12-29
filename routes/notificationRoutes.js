const express = require('express');
const router = express.Router();
const { sendReminders } = require('../controllers/notificationController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/unpaid-reminders', protect, adminOnly, sendReminders);

module.exports = router;