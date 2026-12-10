const express = require('express');
const {
  createQuote, getMyQuotes, updateQuote, acceptQuote, rejectQuote, withdrawQuote, deleteQuote,
} = require('../controllers/quoteController');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.post('/', authorizeRole('technician'), createQuote);
router.get('/mine', authorizeRole('technician'), getMyQuotes);
router.put('/:id', authorizeRole('technician'), updateQuote);
router.delete('/:id', authorizeRole('technician'), deleteQuote);
router.patch('/:id/withdraw', authorizeRole('technician'), withdrawQuote);
router.patch('/:id/accept', authorizeRole('customer'), acceptQuote);
router.patch('/:id/reject', authorizeRole('customer'), rejectQuote);

module.exports = router;
