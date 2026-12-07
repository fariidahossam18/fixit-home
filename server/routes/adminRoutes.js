const express = require('express');
const {
  getStats, getUsers, deleteUser, getAllTechnicians, setVerified, setActive, getAllJobs, deleteReview,
} = require('../controllers/adminController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken, authorizeRole('admin')); // admin only

router.get('/stats', getStats);
router.get('/users', getUsers);
router.delete('/users/:id', deleteUser);
router.get('/technicians', getAllTechnicians);
router.patch('/technicians/:id/verify', setVerified);
router.patch('/technicians/:id/active', setActive);
router.get('/jobs', getAllJobs);
router.delete('/jobs/:id/review', deleteReview);

module.exports = router;
