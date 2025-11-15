const router = require('express').Router();
const { auth } = require('../middleware/auth');
const { createLocation, getHistory } = require('../controllers/locationController');

router.use(auth('admin'));

router.post('/', createLocation);
router.get('/:vehicleId', getHistory);

module.exports = router;
