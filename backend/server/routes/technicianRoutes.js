const express = require('express');
const {
  getTechnicians, getTechnicianById, getMyProfile, createProfile, updateMyProfile,
} = require('../controllers/technicianController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// "/me" must come BEFORE "/:id", otherwise Express treats "me" as an id
router.get('/me', authenticateToken, authorizeRole('technician'), getMyProfile);
router.put('/me', authenticateToken, authorizeRole('technician'), updateMyProfile);

router.get('/', getTechnicians); // public
router.post('/', authenticateToken, authorizeRole('technician'), createProfile);
router.get('/:id', getTechnicianById); // public

module.exports = router;
