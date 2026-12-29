const express = require('express');
const router = express.Router();
const {
  createProfile,
  getMyProfile,
  getAllStudents,
  allocateRoom,
  getMyRoomDetails,
} = require('../controllers/studentController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/profile', protect, createProfile);
router.get('/profile', protect, getMyProfile);
router.get('/my-room', protect, getMyRoomDetails);
router.get('/', protect, adminOnly, getAllStudents);
router.put('/:id/allocate-room', protect, adminOnly, allocateRoom);

module.exports = router;