const express = require('express');
const router = express.Router();
const seatController = require('../controllers/seatController');
const { authenticateToken } = require('../middlewares/authMiddleware');

router.get('/:tripId', seatController.getSeats);
router.post('/hold', authenticateToken, seatController.holdSeats);
router.post('/release', authenticateToken, seatController.releaseSeats);

module.exports = router;
