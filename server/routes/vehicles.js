const router = require('express').Router();
const { auth } = require('../middleware/auth');
const { listVehicles, createVehicle, updateVehicle, deleteVehicle, assignVehicle, listWithLast } = require('../controllers/vehicleController');

router.use(auth('admin'));

router.get('/', listVehicles);
router.get('/with-last', listWithLast);
router.post('/', createVehicle);
router.patch('/:id', updateVehicle);
router.delete('/:id', deleteVehicle);
router.post('/:id/assign', assignVehicle);

module.exports = router;
