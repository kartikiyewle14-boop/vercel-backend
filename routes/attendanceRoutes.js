const express = require('express');
const router = express.Router();
const {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  getQrCode,
  qrScan,
} = require('../controllers/attendanceController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/checkin', protect, checkIn);
router.post('/checkout', protect, checkOut);
router.post('/qr-scan', protect, qrScan);
router.get('/my', protect, getMyAttendance);
router.get('/qr-code', protect, adminOnly, getQrCode);
router.get('/', protect, adminOnly, getAllAttendance);

module.exports = router;