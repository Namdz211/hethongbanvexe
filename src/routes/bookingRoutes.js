const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticateToken } = require('../middlewares/authMiddleware');

router.post('/book', authenticateToken, bookingController.bookTrip);
router.post('/cancel', authenticateToken, bookingController.cancelBooking);
router.get('/:userId', authenticateToken, bookingController.getUserBookings);

module.exports = router;
