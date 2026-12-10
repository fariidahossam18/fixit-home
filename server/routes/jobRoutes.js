const express = require('express');
const {
  createJob, getMyJobs, getOpenJobs, getJobById, updateJob,
  cancelJob, completeJob, addReview, deleteJob, getJobQuotes,
} = require('../controllers/jobController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken); // every job route needs a logged-in user

router.post('/', authorizeRole('customer'), createJob);
router.get('/mine', authorizeRole('customer'), getMyJobs);
router.get('/open', authorizeRole('technician'), getOpenJobs);

router.get('/:id', getJobById);
router.put('/:id', authorizeRole('customer'), updateJob);
router.delete('/:id', authorizeRole('customer', 'admin'), deleteJob);

router.patch('/:id/cancel', authorizeRole('customer', 'admin'), cancelJob);
router.patch('/:id/complete', authorizeRole('customer', 'technician'), completeJob);
router.post('/:id/review', authorizeRole('customer'), addReview);
router.get('/:id/quotes', authorizeRole('customer', 'admin'), getJobQuotes);

module.exports = router;
