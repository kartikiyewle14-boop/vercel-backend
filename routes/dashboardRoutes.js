const express = require('express');
const router = express.Router();
const { getStats, getComplaintAnalytics } = require('../controllers/dashboardController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/stats', protect, adminOnly, getStats);
router.get('/complaint-analytics', protect, adminOnly, getComplaintAnalytics);

module.exports = router;