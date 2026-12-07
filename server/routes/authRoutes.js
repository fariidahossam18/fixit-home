const express = require('express');
const { register, login, logout, getMe, updateMe } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', authenticateToken, logout);
router.get('/me', authenticateToken, getMe);
router.put('/me', authenticateToken, updateMe);

module.exports = router;
