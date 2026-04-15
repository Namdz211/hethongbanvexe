const express = require('express');
const router = express.Router();
const operatorController = require('../controllers/operatorController');
const { authenticateToken, requireRole } = require('../middlewares/authMiddleware');

router.use(authenticateToken);
router.use(requireRole(['BusOperator']));

router.get('/trips', operatorController.getOperatorTrips);

module.exports = router;
