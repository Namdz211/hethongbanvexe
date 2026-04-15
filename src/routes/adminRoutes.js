const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middlewares/authMiddleware');

router.use(authenticateToken);
router.use(requireRole(['Admin'])); // Chặn toàn bộ route dưới bằng role Admin

router.get('/reports', adminController.getReports);
router.get('/reports/revenue', adminController.getRevenueReport);
router.get('/reports/trips', adminController.getTripsReport);
router.get('/reports/users', adminController.getUsersReport);

module.exports = router;
