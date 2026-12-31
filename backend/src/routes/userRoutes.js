const router = require('express').Router()
const{ registerUser, loginUser } = require('../controllers/authController')
const signinLimiter = require('../middleware/signinLimiter')

router.post('/signup', registerUser);
router.post('/signin', signinLimiter, loginUser);

module.exports = router;
