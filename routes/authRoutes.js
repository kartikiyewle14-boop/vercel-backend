const express = require('express');
const router = express.Router();
const { registerUser, loginUser, makeAdmin } = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/register', registerUser);
router.post('/login', loginUser);

router.get('/profile', protect, (req, res) => {
  res.status(200).json({
    message: 'This is protected data!',
    user: req.user,
  });
});

router.put('/make-admin/:id', protect, adminOnly, makeAdmin);

module.exports = router;