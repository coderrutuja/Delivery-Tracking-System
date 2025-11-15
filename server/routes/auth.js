const router = require('express').Router();
const { registerAdmin, loginAdmin, me, changePassword } = require('../controllers/authController');
const { auth } = require('../middleware/auth');

router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.get('/me', auth('admin'), me);
router.post('/change-password', auth('admin'), changePassword);

module.exports = router;
