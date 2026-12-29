const express = require('express');
const router = express.Router();
const {
  createFee,
  getMyFees,
  getAllFees,
  markAsPaid,
  downloadReceipt,
} = require('../controllers/feeController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/', protect, adminOnly, createFee);
router.get('/my', protect, getMyFees);
router.get('/', protect, adminOnly, getAllFees);
router.put('/:id/pay', protect, adminOnly, markAsPaid);
router.get('/:id/receipt', protect, downloadReceipt);

module.exports = router;