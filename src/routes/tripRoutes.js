const express = require('express');
const router = express.Router();
const tripController = require('../controllers/tripController');

router.get('/', tripController.searchTrips);
router.get('/:id', tripController.getTripDetails);

module.exports = router;
